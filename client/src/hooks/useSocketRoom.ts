import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { Player } from '../types/player';
import type { RoomState } from '../types/room';
import { getStoredActiveRoom, setStoredActiveRoom } from '../utils/identity';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

export type ConnectionStatus = 'idle' | 'connecting' | 'waking' | 'connected' | 'reconnecting' | 'error';

interface AckResponse<T = RoomState> {
  ok: boolean;
  room?: T;
  error?: string;
}

export function useSocketRoom(player: Player, sessionId: string) {
  const socketRef = useRef<Socket | null>(null);
  const wakeTimerRef = useRef<number | null>(null);

  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [room, setRoom] = useState<RoomState | null>(null);
  const [error, setError] = useState<string | null>(null);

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
            { code: activeCode, sessionId, player },
            (res: AckResponse) => {
              if (res.ok && res.room) {
                setRoom(res.room);
              } else {
                setStoredActiveRoom(null);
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
  }, [clearWakeTimer, player, sessionId]);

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
      const res = await emitAck('room:create', { gameId, player, sessionId });
      if (res.ok && res.room) {
        setRoom(res.room);
        setStoredActiveRoom(res.room.code);
      }
      return res;
    },
    [emitAck, player, sessionId]
  );

  const joinRoom = useCallback(
    async (code: string) => {
      const res = await emitAck('room:join', { code, player, sessionId });
      if (res.ok && res.room) {
        setRoom(res.room);
        setStoredActiveRoom(res.room.code);
      }
      return res;
    },
    [emitAck, player, sessionId]
  );

  const reconnectRoom = useCallback(
    async (code: string) => {
      const res = await emitAck('room:reconnect', { code, sessionId, player });
      if (res.ok && res.room) {
        setRoom(res.room);
        setStoredActiveRoom(res.room.code);
      }
      return res;
    },
    [emitAck, player, sessionId]
  );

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

  const leaveRoom = useCallback(async () => {
    if (room) {
      await emitAck('room:leave', { code: room.code, sessionId });
    }
    setStoredActiveRoom(null);
    setRoom(null);
    setError(null);
  }, [emitAck, room, sessionId]);

  const clearError = useCallback(() => setError(null), []);

  return {
    status,
    room,
    error,
    clearError,
    createRoom,
    joinRoom,
    reconnectRoom,
    switchGame,
    startGame,
    sendMove,
    playAgain,
    backToLobby,
    leaveRoom,
  };
}
