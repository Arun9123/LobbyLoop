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
    onProfileUpdated?: () => void;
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
  const [pendingInvite, setPendingInvite] = useState<{ toUserId: string; gameId: string } | null>(null);
  const [directNotice, setDirectNotice] = useState<string | null>(null);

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

        const activeCode = getStoredActiveRoom();
        if (activeCode) {
          socket.emit(
            'room:reconnect',
            { code: activeCode, sessionId, player: playerRef.current },
            (res: AckResponse) => {
              if (res.ok && res.room) {
                setRoom(res.room);
              } else {
                setStoredActiveRoom(null);
                setRoom(null);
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
        setRoom(nextRoom);
        setStoredActiveRoom(nextRoom.code);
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
        setRoom(payload.room);
        setStoredActiveRoom(payload.room.code);
        onDirectMatchedRef.current?.(payload.room);
      });

      socket.on('friends:updated', () => {
        onFriendsUpdatedRef.current?.();
      });

      socket.on('notifications:updated', () => {
        onNotificationsUpdatedRef.current?.();
      });

      socket.on('profile:updated', () => {
        onProfileUpdatedRef.current?.();
      });

      socket.on('direct:ended', (payload: { byDisplayName?: string }) => {
        setRoom(null);
        setStoredActiveRoom(null);
        setDirectNotice(`${payload.byDisplayName || 'Your friend'} left the match.`);
        onRoomEndedRef.current?.();
      });

      socket.on('room:kicked', (payload: { code?: string; byName?: string }) => {
        setRoom(null);
        setStoredActiveRoom(null);
        setDirectNotice(
          `You were removed from the room${payload.byName ? ` by ${payload.byName}` : ''}.`
        );
        onRoomEndedRef.current?.();
      });

      socket.on('room:closed', (payload: { code?: string; byName?: string }) => {
        setRoom(null);
        setStoredActiveRoom(null);
        setDirectNotice(`${payload.byName || 'Host'} closed the room.`);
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
          socket.emit(event, payload, (res: AckResponse<T>) => {
            if (!res.ok && res.error) {
              setError(res.error);
            }
            resolve(res);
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
      const res = await emitAck('room:create', { gameId, player: playerRef.current, sessionId });
      if (res.ok && res.room) {
        setRoom(res.room);
        setStoredActiveRoom(res.room.code);
      }
      return res;
    },
    [emitAck, sessionId]
  );

  const joinRoom = useCallback(
    async (code: string) => {
      const res = await emitAck('room:join', { code, player: playerRef.current, sessionId });
      if (res.ok && res.room) {
        setRoom(res.room);
        setStoredActiveRoom(res.room.code);
      }
      return res;
    },
    [emitAck, sessionId]
  );

  const reconnectRoom = useCallback(
    async (code: string) => {
      const res = await emitAck('room:reconnect', { code, sessionId, player: playerRef.current });
      if (res.ok && res.room) {
        setRoom(res.room);
        setStoredActiveRoom(res.room.code);
      } else {
        setStoredActiveRoom(null);
      }
      return res;
    },
    [emitAck, sessionId]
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
        setRoom(null);
        setError(null);
        if (!opts?.skipOnEnded) {
          onRoomEndedRef.current?.();
        }
      }
      return res;
    },
    [emitAck, room, sessionId]
  );

  const leaveRoom = useCallback(
    async (opts?: { skipOnEnded?: boolean }) => {
      if (room) {
        await emitAck('room:leave', { code: room.code, sessionId });
      }
      setStoredActiveRoom(null);
      setRoom(null);
      setError(null);
      if (!opts?.skipOnEnded) {
        onRoomEndedRef.current?.();
      }
    },
    [emitAck, room, sessionId]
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

  const sendDirectInvite = useCallback(
    async (toUserId: string, gameId: string) => {
      const res = await emitAck('direct:invite', { toUserId, gameId, player: playerRef.current, sessionId });
      if (res.ok) {
        setPendingInvite({ toUserId, gameId });
      }
      return res;
    },
    [emitAck, sessionId]
  );

  const respondDirectInvite = useCallback(
    async (inviteId: string, accept: boolean) => {
      const res = await emitAck('direct:respond', { inviteId, accept, player: playerRef.current, sessionId });
      setIncomingInvite(null);
      if (accept && res.ok && res.room) {
        setRoom(res.room);
        setStoredActiveRoom(res.room.code);
      }
      return res;
    },
    [emitAck, sessionId]
  );

  const setActivity = useCallback((inGame: boolean, gameId?: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('presence:set-activity', { inGame, gameId });
    }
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
