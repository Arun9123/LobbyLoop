import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { Player } from '../types/player';
import type { RoomState } from '../types/room';
import { getStoredActiveRoom, setStoredActiveRoom } from '../utils/identity';

import { SERVER_URL } from '../utils/serverUrl';

export type ConnectionStatus = 'idle' | 'connecting' | 'waking' | 'connected' | 'reconnecting' | 'error';

export type PresenceStatus = 'online' | 'in_game' | 'offline';

export interface FriendPresence {
  status: PresenceStatus;
  gameId?: string;
}

export interface IncomingDirectInvite {
  inviteId: string;
  fromUser: {
    id: string;
    username: string;
    displayName: string;
    avatarId?: string;
  };
  gameId: string;
}

interface AckResponse<T = RoomState> {
  ok: boolean;
  room?: T;
  started?: boolean;
  error?: string;
  presence?: Record<string, FriendPresence>;
  inviteId?: string;
}

export function useSocketRoom(
  player: Player,
  sessionId: string,
  options?: {
    isSignedIn?: boolean;
    onDirectMatched?: (room: RoomState) => void;
    onRoomEnded?: () => void;
    onFriendsUpdated?: () => void;
    onNotificationsUpdated?: () => void;
    onProfileUpdated?: (payload?: { dailyStreakAwarded?: { current: number; reward: number } | null }) => void;
  }
) {
  const socketRef = useRef<Socket | null>(null);
  const wakeTimerRef = useRef<number | null>(null);
  const playerRef = useRef<Player>(player);
  playerRef.current = player;

  const onDirectMatchedRef = useRef(options?.onDirectMatched);
  onDirectMatchedRef.current = options?.onDirectMatched;
  const onRoomEndedRef = useRef(options?.onRoomEnded);
  onRoomEndedRef.current = options?.onRoomEnded;
  const onFriendsUpdatedRef = useRef(options?.onFriendsUpdated);
  onFriendsUpdatedRef.current = options?.onFriendsUpdated;
  const onNotificationsUpdatedRef = useRef(options?.onNotificationsUpdated);
  onNotificationsUpdatedRef.current = options?.onNotificationsUpdated;
  const onProfileUpdatedRef = useRef(options?.onProfileUpdated);
  onProfileUpdatedRef.current = options?.onProfileUpdated;

  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [room, setRoom] = useState<RoomState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [presenceMap, setPresenceMap] = useState<Record<string, FriendPresence>>({});
  const [incomingInvite, setIncomingInvite] = useState<IncomingDirectInvite | null>(null);
  const [pendingInvite, setPendingInvite] = useState<{ inviteId?: string; toUserId: string; gameId: string } | null>(null);
  const [directNotice, setDirectNotice] = useState<string | null>(null);
  const activeRoomCodeRef = useRef<string | null>(null);
  const lastStateVersionRef = useRef<number>(0);
  const pendingActionRef = useRef<boolean>(false);

  const applyRoomState = useCallback((nextRoom: RoomState | null, opts?: { acceptAnyCode?: boolean }) => {
    if (!nextRoom) {
      activeRoomCodeRef.current = null;
      lastStateVersionRef.current = 0;
      setRoom(null);
      return;
    }
    const code = nextRoom.code.toUpperCase();
    const expected = activeRoomCodeRef.current;
    if (!opts?.acceptAnyCode && expected && expected !== code) {
      return;
    }
    const version = nextRoom.stateVersion ?? 0;
    if (expected === code && version > 0 && version < lastStateVersionRef.current) {
      return;
    }
    activeRoomCodeRef.current = code;
    lastStateVersionRef.current = version;
    setRoom(nextRoom);
    setStoredActiveRoom(code);
    setError(null);
    setDirectNotice((prev) =>
      prev && /disconnect|could not reach|timed out/i.test(prev) ? null : prev
    );
  }, []);

  const clearWakeTimer = useCallback(() => {
    if (wakeTimerRef.current !== null) {
      window.clearTimeout(wakeTimerRef.current);
      wakeTimerRef.current = null;
    }
  }, []);

  const ensureSocket = useCallback((): Promise<Socket> => {
    if (socketRef.current?.connected) {
      return Promise.resolve(socketRef.current);
    }

    if (!socketRef.current) {
      setStatus('connecting');
      clearWakeTimer();
      wakeTimerRef.current = window.setTimeout(() => {
        setStatus((prev) => (prev === 'connecting' || prev === 'reconnecting' ? 'waking' : prev));
      }, 1500);

      const socket = io(SERVER_URL, {
        transports: ['polling', 'websocket'],
        auth: (cb) => {
          const token = localStorage.getItem('lobbyloop_auth_token');
          cb(token ? { token } : {});
        },
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 25000,
      });

      socket.on('connect', () => {
        clearWakeTimer();
        setStatus('connected');
        setError(null);
        setDirectNotice((prev) =>
          prev && /disconnect|could not reach|timed out/i.test(prev) ? null : prev
        );

        const activeCode = getStoredActiveRoom();
        if (activeCode) {
          activeRoomCodeRef.current = activeCode.toUpperCase();
          socket.timeout(8000).emit(
            'room:reconnect',
            { code: activeCode, sessionId, player: playerRef.current },
            (err: Error | null, res: AckResponse) => {
              if (!err && res?.ok && res.room) {
                applyRoomState(res.room, { acceptAnyCode: true });
              } else if (!err) {
                setStoredActiveRoom(null);
                applyRoomState(null);
                setDirectNotice('You were disconnected from the room.');
                onRoomEndedRef.current?.();
              }
            }
          );
        }
      });

      socket.on('disconnect', () => {
        setStatus('reconnecting');
        clearWakeTimer();
        wakeTimerRef.current = window.setTimeout(() => {
          setStatus((prev) => (prev === 'reconnecting' ? 'waking' : prev));
        }, 1800);
      });

      socket.on('connect_error', () => {
        setStatus((prev) => (prev === 'waking' ? 'waking' : 'connecting'));
      });

      socket.on('room:state', (nextRoom: RoomState) => {
        applyRoomState(nextRoom);
      });

      socket.on('presence:update', (payload: { userId: string; status: PresenceStatus; gameId?: string }) => {
        setPresenceMap((prev) => ({
          ...prev,
          [payload.userId]: { status: payload.status, gameId: payload.gameId },
        }));
      });

      socket.on('direct:invite-received', (invite: IncomingDirectInvite) => {
        setIncomingInvite(invite);
      });

      socket.on(
        'direct:invite-declined',
        (payload: { byDisplayName?: string; reason?: string }) => {
          setPendingInvite(null);
          const who = payload.byDisplayName || 'Your friend';
          setDirectNotice(
            payload.reason === 'in_game'
              ? `${who} started another game.`
              : payload.reason === 'offline'
              ? `${who} went offline.`
              : `${who} declined the game invite.`
          );
        }
      );

      socket.on('direct:invite-cancelled', (payload: { inviteIds?: string[] }) => {
        setIncomingInvite((prev) =>
          prev && payload.inviteIds?.includes(prev.inviteId) ? null : prev
        );
      });

      socket.on('direct:matched', (payload: { room: RoomState }) => {
        setIncomingInvite(null);
        setPendingInvite(null);
        applyRoomState(payload.room, { acceptAnyCode: true });
        onDirectMatchedRef.current?.(payload.room);
      });

      socket.on('friends:updated', () => {
        onFriendsUpdatedRef.current?.();
      });

      socket.on('notifications:updated', () => {
        onNotificationsUpdatedRef.current?.();
      });

      socket.on(
        'profile:updated',
        (payload?: { dailyStreakAwarded?: { current: number; reward: number } | null }) => {
          onProfileUpdatedRef.current?.(payload);
        }
      );

      socket.on('direct:ended', (payload: { byDisplayName?: string }) => {
        applyRoomState(null);
        setStoredActiveRoom(null);
        setDirectNotice(`${payload.byDisplayName || 'Your friend'} left the match.`);
        onRoomEndedRef.current?.();
      });

      socket.on('room:kicked', (payload: { code?: string; byName?: string }) => {
        applyRoomState(null);
        setStoredActiveRoom(null);
        setDirectNotice(
          `You were removed from the room${payload.byName ? ` by ${payload.byName}` : ''}.`
        );
        onRoomEndedRef.current?.();
      });

      socket.on('room:closed', (payload: { code?: string; byName?: string }) => {
        applyRoomState(null);
        setStoredActiveRoom(null);
        setDirectNotice(`${payload.byName || 'Host'} closed the room.`);
        onRoomEndedRef.current?.();
      });

      socket.on('room:moved', (payload: { message?: string }) => {
        applyRoomState(null);
        setStoredActiveRoom(null);
        setDirectNotice(payload?.message || 'Match moved to another tab or device.');
        onRoomEndedRef.current?.();
      });

      socket.on('room:notice', (payload: { message?: string }) => {
        if (payload.message) {
          setDirectNotice(payload.message);
        }
      });

      socketRef.current = socket;
    }

    return new Promise((resolve, reject) => {
      const socket = socketRef.current!;
      if (socket.connected) {
        resolve(socket);
        return;
      }

      const timeoutId = window.setTimeout(() => {
        reject(new Error('Could not reach the game server. Please try again.'));
      }, 30000);

      socket.once('connect', () => {
        window.clearTimeout(timeoutId);
        resolve(socket);
      });
    });
  }, [clearWakeTimer, sessionId]);

  useEffect(() => {
    const handleResume = () => {
      if (document.visibilityState !== 'visible') return;
      const socket = socketRef.current;
      const activeCode = getStoredActiveRoom();
      if (!socket) {
        if (activeCode) {
          void ensureSocket().catch(() => {});
        }
        return;
      }
      if (!socket.connected) {
        setStatus('reconnecting');
        socket.connect();
        return;
      }
      if (activeCode) {
        socket.timeout(8000).emit(
          'room:reconnect',
          { code: activeCode, sessionId, player: playerRef.current },
          (err: Error | null, res: AckResponse) => {
            if (!err && res?.ok && res.room) {
              applyRoomState(res.room, { acceptAnyCode: true });
            } else if (!err && res?.ok === false) {
              setStoredActiveRoom(null);
              applyRoomState(null);
              setDirectNotice('You were disconnected from the room.');
              onRoomEndedRef.current?.();
            }
          }
        );
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('online', handleResume);
    window.addEventListener('pageshow', handleResume);
    return () => {
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('online', handleResume);
      window.removeEventListener('pageshow', handleResume);
    };
  }, [ensureSocket, applyRoomState, sessionId]);

  useEffect(() => {
    return () => {
      clearWakeTimer();
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [clearWakeTimer]);

  const emitAck = useCallback(
    async <T = RoomState>(event: string, payload: unknown): Promise<AckResponse<T>> => {
      setError(null);
      try {
        const socket = await ensureSocket();
        return await new Promise<AckResponse<T>>((resolve) => {
          socket.timeout(8000).emit(event, payload, (err: Error | null, res: AckResponse<T>) => {
            if (err) {
              const message = 'Request timed out. Please try again.';
              setError(message);
              resolve({ ok: false, error: message });
              return;
            }
            if (!res?.ok && res?.error) {
              setError(res.error);
            }
            resolve(res ?? { ok: false, error: 'Empty server response.' });
          });
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Connection failed.';
        setError(message);
        setStatus('error');
        return { ok: false, error: message };
      }
    },
    [ensureSocket]
  );

  const createRoom = useCallback(
    async (gameId: string) => {
      if (pendingActionRef.current) return { ok: false, error: 'Request already in progress.' };
      pendingActionRef.current = true;
      try {
        const res = await emitAck('room:create', { gameId, player: playerRef.current, sessionId });
        if (res.ok && res.room) {
          applyRoomState(res.room, { acceptAnyCode: true });
        }
        return res;
      } finally {
        pendingActionRef.current = false;
      }
    },
    [emitAck, sessionId, applyRoomState]
  );

  const joinRoom = useCallback(
    async (code: string) => {
      if (pendingActionRef.current) return { ok: false, error: 'Request already in progress.' };
      pendingActionRef.current = true;
      try {
        const res = await emitAck('room:join', { code, player: playerRef.current, sessionId });
        if (res.ok && res.room) {
          applyRoomState(res.room, { acceptAnyCode: true });
        }
        return res;
      } finally {
        pendingActionRef.current = false;
      }
    },
    [emitAck, sessionId, applyRoomState]
  );

  const reconnectRoom = useCallback(
    async (code: string) => {
      const res = await emitAck('room:reconnect', { code, sessionId, player: playerRef.current });
      if (res.ok && res.room) {
        applyRoomState(res.room, { acceptAnyCode: true });
      } else {
        setStoredActiveRoom(null);
      }
      return res;
    },
    [emitAck, sessionId, applyRoomState]
  );

  const toggleReady = useCallback(async () => {
    if (!room) return { ok: false, error: 'No active room.' };
    return emitAck('room:ready', { code: room.code, sessionId });
  }, [emitAck, room, sessionId]);

  const switchGame = useCallback(
    async (gameId: string) => {
      if (!room) return { ok: false, error: 'No active room.' };
      return emitAck('room:switch-game', { code: room.code, sessionId, gameId });
    },
    [emitAck, room, sessionId]
  );

  const startGame = useCallback(async () => {
    if (!room) return { ok: false, error: 'No active room.' };
    return emitAck('room:start', { code: room.code, sessionId });
  }, [emitAck, room, sessionId]);

  const sendMove = useCallback(
    async (move: unknown) => {
      if (!room) return { ok: false, error: 'No active room.' };
      return emitAck('room:move', { code: room.code, sessionId, move });
    },
    [emitAck, room, sessionId]
  );

  const playAgain = useCallback(async () => {
    if (!room) return { ok: false, error: 'No active room.' };
    return emitAck('room:play-again', { code: room.code, sessionId });
  }, [emitAck, room, sessionId]);

  const backToLobby = useCallback(async () => {
    if (!room) return { ok: false, error: 'No active room.' };
    return emitAck('room:back-to-lobby', { code: room.code, sessionId });
  }, [emitAck, room, sessionId]);

  const kickPlayer = useCallback(
    async (targetPlayerId: string) => {
      if (!room) return { ok: false, error: 'No active room.' };
      return emitAck('room:kick', { code: room.code, sessionId, targetPlayerId });
    },
    [emitAck, room, sessionId]
  );

  const closeRoom = useCallback(
    async (opts?: { skipOnEnded?: boolean }) => {
      if (!room) return { ok: false, error: 'No active room.' };
      const res = await emitAck('room:close', { code: room.code, sessionId });
      if (res.ok) {
        setStoredActiveRoom(null);
        applyRoomState(null);
        setError(null);
        if (!opts?.skipOnEnded) {
          onRoomEndedRef.current?.();
        }
      }
      return res;
    },
    [emitAck, room, sessionId, applyRoomState]
  );

  const leaveRoom = useCallback(
    async (opts?: { skipOnEnded?: boolean }) => {
      if (room) {
        await emitAck('room:leave', { code: room.code, sessionId });
      }
      setStoredActiveRoom(null);
      applyRoomState(null);
      setError(null);
      if (!opts?.skipOnEnded) {
        onRoomEndedRef.current?.();
      }
    },
    [emitAck, room, sessionId, applyRoomState]
  );

  useEffect(() => {
    if (!options?.isSignedIn) {
      if (socketRef.current?.connected) {
        socketRef.current.emit('auth:identify', { token: null });
      }
      setPresenceMap({});
      setIncomingInvite(null);
      return;
    }

    const token = localStorage.getItem('lobbyloop_auth_token');
    if (socketRef.current?.connected) {
      socketRef.current.emit('auth:identify', { token });
    } else {
      void ensureSocket().catch(() => {});
    }
  }, [options?.isSignedIn, ensureSocket]);

  const fetchPresence = useCallback(
    async (friendIds: string[]) => {
      if (friendIds.length === 0) return;
      const res = await emitAck('presence:get', { friendIds });
      if (res.ok && res.presence) {
        setPresenceMap((prev) => ({ ...prev, ...res.presence }));
      }
    },
    [emitAck]
  );

  useEffect(() => {
    if (!directNotice) return;
    const t = window.setTimeout(() => setDirectNotice(null), 5000);
    return () => window.clearTimeout(t);
  }, [directNotice]);

  useEffect(() => {
    if (!pendingInvite) return;
    const t = window.setTimeout(() => setPendingInvite(null), 60000);
    return () => window.clearTimeout(t);
  }, [pendingInvite]);

  useEffect(() => {
    if (!incomingInvite) return;
    const t = window.setTimeout(() => setIncomingInvite(null), 60000);
    return () => window.clearTimeout(t);
  }, [incomingInvite]);

  const sendDirectInvite = useCallback(
    async (toUserId: string, gameId: string) => {
      const res = await emitAck('direct:invite', { toUserId, gameId, player: playerRef.current, sessionId });
      if (res.ok) {
        setPendingInvite({ inviteId: res.inviteId, toUserId, gameId });
      }
      return res;
    },
    [emitAck, sessionId]
  );

  const cancelDirectInvite = useCallback(
    async (inviteId?: string) => {
      const targetId = inviteId ?? pendingInvite?.inviteId;
      setPendingInvite(null);
      if (!targetId) return { ok: true };
      return emitAck('direct:cancel', { inviteId: targetId });
    },
    [emitAck, pendingInvite]
  );

  const respondDirectInvite = useCallback(
    async (inviteId: string, accept: boolean) => {
      if (pendingActionRef.current) return { ok: false, error: 'Request already in progress.' };
      pendingActionRef.current = true;
      try {
        const res = await emitAck('direct:respond', { inviteId, accept, player: playerRef.current, sessionId });
        setIncomingInvite(null);
        if (accept && res.ok && res.room) {
          applyRoomState(res.room, { acceptAnyCode: true });
        }
        return res;
      } finally {
        pendingActionRef.current = false;
      }
    },
    [emitAck, sessionId, applyRoomState]
  );

  const setActivity = useCallback(async (inGame: boolean, gameId?: string): Promise<AckResponse> => {
    if (!socketRef.current?.connected) {
      return { ok: true };
    }
    return new Promise<AckResponse>((resolve) => {
      socketRef.current!.timeout(5000).emit(
        'presence:set-activity',
        { inGame, gameId },
        (err: Error | null, res?: AckResponse) => {
          if (err) {
            resolve({ ok: true });
            return;
          }
          if (res && !res.ok && res.error) {
            setError(res.error);
          }
          resolve(res ?? { ok: true });
        }
      );
    });
  }, []);

  const dismissIncomingInvite = useCallback(() => setIncomingInvite(null), []);
  const clearDirectNotice = useCallback(() => setDirectNotice(null), []);
  const clearError = useCallback(() => setError(null), []);

  return {
    status,
    room,
    error,
    presenceMap,
    incomingInvite,
    pendingInvite,
    directNotice,
    clearError,
    clearDirectNotice,
    dismissIncomingInvite,
    fetchPresence,
    setActivity,
    sendDirectInvite,
    cancelDirectInvite,
    respondDirectInvite,
    createRoom,
    joinRoom,
    reconnectRoom,
    toggleReady,
    switchGame,
    startGame,
    sendMove,
    playAgain,
    backToLobby,
    kickPlayer,
    closeRoom,
    leaveRoom,
  };
}
