import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { connectDB } from './db.js';
import authRouter from './routes/auth.js';
import friendsRouter from './routes/friends.js';
import notificationsRouter from './routes/notifications.js';
import { RoomManager } from './roomManager.js';
import type { PlayerInfo } from './types.js';

const PORT = Number(process.env.PORT) || 3001;

function parseAllowedOrigins(raw?: string): string[] | '*' {
  if (!raw || raw.trim() === '' || raw.trim() === '*') {
    return '*';
  }
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const allowedOrigins = parseAllowedOrigins(process.env.CLIENT_URL);

const app = express();
app.set('trust proxy', 1);
app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  })
);
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/friends', friendsRouter);
app.use('/api/notifications', notificationsRouter);

const roomManager = new RoomManager();

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'lobbyloop-server',
    rooms: roomManager.size(),
    uptime: Math.round(process.uptime()),
  });
});

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['polling', 'websocket'],
});

type AckCallback<T = unknown> = (response: T) => void;

io.on('connection', (socket) => {
  socket.on(
    'room:create',
    (
      payload: { gameId: string; player: PlayerInfo; sessionId: string },
      ack?: AckCallback
    ) => {
      const result = roomManager.createRoom(
        payload.gameId,
        payload.player,
        payload.sessionId,
        socket.id
      );

      if (!result.ok) {
        ack?.(result);
        return;
      }

      socket.join(result.room.code);
      ack?.(result);
      io.to(result.room.code).emit('room:state', result.room);
    }
  );

  socket.on(
    'room:join',
    (
      payload: { code: string; player: PlayerInfo; sessionId: string },
      ack?: AckCallback
    ) => {
      const result = roomManager.joinRoom(
        payload.code,
        payload.player,
        payload.sessionId,
        socket.id
      );

      if (!result.ok) {
        ack?.(result);
        return;
      }

      socket.join(result.room.code);
      ack?.(result);
      io.to(result.room.code).emit('room:state', result.room);
    }
  );

  socket.on(
    'room:reconnect',
    (
      payload: { code: string; sessionId: string; player?: Partial<PlayerInfo> },
      ack?: AckCallback
    ) => {
      const result = roomManager.reconnectRoom(
        payload.code,
        payload.sessionId,
        socket.id,
        payload.player
      );

      if (!result.ok) {
        ack?.(result);
        return;
      }

      socket.join(result.room.code);
      ack?.(result);
      io.to(result.room.code).emit('room:state', result.room);
    }
  );

  socket.on(
    'room:switch-game',
    (payload: { code: string; sessionId: string; gameId: string }, ack?: AckCallback) => {
      const result = roomManager.switchGame(payload.code, payload.sessionId, payload.gameId);
      ack?.(result);
      if (result.ok) {
        io.to(result.room.code).emit('room:state', result.room);
      }
    }
  );

  socket.on(
    'room:start',
    (payload: { code: string; sessionId: string }, ack?: AckCallback) => {
      const result = roomManager.startGame(payload.code, payload.sessionId);
      ack?.(result);
      if (result.ok) {
        io.to(result.room.code).emit('room:state', result.room);
      }
    }
  );

  socket.on(
    'room:move',
    (payload: { code: string; sessionId: string; move: unknown }, ack?: AckCallback) => {
      const result = roomManager.makeMove(payload.code, payload.sessionId, payload.move);
      ack?.(result);
      if (result.ok) {
        io.to(result.room.code).emit('room:state', result.room);
      }
    }
  );

  socket.on(
    'room:play-again',
    (payload: { code: string; sessionId: string }, ack?: AckCallback) => {
      const result = roomManager.playAgain(payload.code, payload.sessionId);
      ack?.(result);
      if (result.ok) {
        io.to(result.room.code).emit('room:state', result.room);
      }
    }
  );

  socket.on(
    'room:back-to-lobby',
    (payload: { code: string; sessionId: string }, ack?: AckCallback) => {
      const result = roomManager.backToLobby(payload.code, payload.sessionId);
      ack?.(result);
      if (result.ok) {
        io.to(result.room.code).emit('room:state', result.room);
      }
    }
  );

  socket.on(
    'room:leave',
    (payload: { code: string; sessionId: string }, ack?: AckCallback) => {
      const code = payload.code.trim().toUpperCase();
      socket.leave(code);
      const outcome = roomManager.leaveRoom(code, payload.sessionId);
      ack?.({ ok: true });
      if (!outcome.roomDeleted && outcome.room) {
        io.to(code).emit('room:state', outcome.room);
      }
    }
  );

  socket.on('disconnect', () => {
    const affectedRooms = roomManager.handleDisconnect(socket.id);
    for (const room of affectedRooms) {
      io.to(room.code).emit('room:state', room);
    }
  });
});

// Auto-cleanup empty or stale rooms every 60 seconds
const cleanupTimer = setInterval(() => {
  roomManager.cleanupStaleRooms();
}, 60_000);
cleanupTimer.unref();

void connectDB();

httpServer.listen(PORT, () => {
  console.log(`LobbyLoop server listening on port ${PORT}`);
});
