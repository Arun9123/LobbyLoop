import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { connectDB, isDBConnected } from './db.js';
import { FriendshipModel } from './models/Friendship.js';
import { UserModel } from './models/User.js';
import authRouter from './routes/auth.js';
import friendsRouter from './routes/friends.js';
import notificationsRouter from './routes/notifications.js';
import { PresenceManager } from './presenceManager.js';
import { RoomManager } from './roomManager.js';
import { setEconomyIO } from './services/economy.js';
import type { PlayerInfo, RoomState } from './types.js';

const PORT = Number(process.env.PORT) || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'lobbyloop-dev-secret-change-in-prod';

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
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  })
);
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/friends', friendsRouter);
app.use('/api/notifications', notificationsRouter);

const roomManager = new RoomManager();
const presenceManager = new PresenceManager();

function verifySocketToken(token: unknown): string | null {
  if (typeof token !== 'string' || !token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId?: string };
    return payload.userId ?? null;
  } catch {
    return null;
  }
}

async function getAcceptedFriendIds(userId: string): Promise<string[]> {
  if (!isDBConnected()) return [];
  try {
    const rows = await FriendshipModel.find({
      $or: [{ requesterId: userId }, { recipientId: userId }],
      status: 'accepted',
    })
      .select('requesterId recipientId')
      .lean();
    return rows.map((r) =>
      String(r.requesterId) === userId ? String(r.recipientId) : String(r.requesterId)
    );
  } catch {
    return [];
  }
}

async function broadcastPresenceToFriends(userId: string): Promise<void> {
  const friendIds = await getAcceptedFriendIds(userId);
  if (friendIds.length === 0) return;
  const presence = presenceManager.getStatus(userId);
  for (const fid of friendIds) {
    io.to(`user:${fid}`).emit('presence:update', { userId, ...presence });
  }
}

async function cancelPendingInvitesForBusyUser(userId: string): Promise<void> {
  const cancelled = presenceManager.cancelInvitesForTarget(userId);
  if (cancelled.length === 0) return;

  const busyUser = isDBConnected()
    ? await UserModel.findById(userId).select('displayName').lean()
    : null;
  const displayName = busyUser?.displayName || 'Your friend';

  io.to(`user:${userId}`).emit('direct:invite-cancelled', {
    inviteIds: cancelled.map((c) => c.inviteId),
  });

  for (const inv of cancelled) {
    io.to(`user:${inv.fromUserId}`).emit('direct:invite-declined', {
      inviteId: inv.inviteId,
      byDisplayName: displayName,
      reason: 'in_game',
    });
  }
}

async function syncRoomPresence(room: RoomState): Promise<void> {
  const inGame = room.phase === 'playing';
  for (const p of room.players) {
    if (!p.isGuest && p.id) {
      presenceManager.setUserInGame(p.id, inGame, room.gameId, room.code);
      if (inGame) {
        await cancelPendingInvitesForBusyUser(p.id);
      }
      await broadcastPresenceToFriends(p.id);
    }
  }
}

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
app.set('io', io);
setEconomyIO(io);

type AckCallback<T = unknown> = (response: T) => void;

io.on('connection', (socket) => {
  const initialUserId = verifySocketToken(socket.handshake.auth?.token);
  if (initialUserId) {
    socket.join(`user:${initialUserId}`);
    const becameOnline = presenceManager.registerSocket(initialUserId, socket.id);
    if (becameOnline) {
      void broadcastPresenceToFriends(initialUserId);
    }
  }

  socket.on('auth:identify', (payload: { token?: string | null }, ack?: AckCallback) => {
    const prevUserId = presenceManager.getUserIdBySocket(socket.id);
    if (prevUserId) {
      socket.leave(`user:${prevUserId}`);
      const res = presenceManager.unregisterSocket(socket.id);
      if (res?.wentOffline) {
        void broadcastPresenceToFriends(res.userId);
      }
    }

    const nextUserId = verifySocketToken(payload?.token);
    if (nextUserId) {
      socket.join(`user:${nextUserId}`);
      const becameOnline = presenceManager.registerSocket(nextUserId, socket.id);
      if (becameOnline) {
        void broadcastPresenceToFriends(nextUserId);
      }
      ack?.({ ok: true, userId: nextUserId });
    } else {
      ack?.({ ok: true, userId: null });
    }
  });

  socket.on('presence:get', (payload: { friendIds?: string[] }, ack?: AckCallback) => {
    const ids = Array.isArray(payload?.friendIds) ? payload.friendIds.slice(0, 100) : [];
    ack?.({ ok: true, presence: presenceManager.getBulkStatus(ids) });
  });

  socket.on(
    'presence:set-activity',
    async (payload: { inGame?: boolean; gameId?: string }) => {
      const userId = presenceManager.getUserIdBySocket(socket.id);
      if (!userId) return;
      const inGame = Boolean(payload?.inGame && payload?.gameId);
      presenceManager.setUserInGame(userId, inGame, payload?.gameId);
      if (inGame) {
        await cancelPendingInvitesForBusyUser(userId);
      }
      await broadcastPresenceToFriends(userId);
    }
  );

  socket.on(
    'direct:invite',
    async (
      payload: { toUserId: string; gameId: string; player: PlayerInfo; sessionId: string },
      ack?: AckCallback
    ) => {
      const fromUserId = presenceManager.getUserIdBySocket(socket.id);
      if (!fromUserId) {
        ack?.({ ok: false, error: 'Sign in required to invite friends.' });
        return;
      }

      const targetStatus = presenceManager.getStatus(payload.toUserId);
      if (targetStatus.status !== 'online') {
        ack?.({
          ok: false,
          error:
            targetStatus.status === 'in_game'
              ? 'Friend is currently in a game.'
              : 'Friend is offline.',
        });
        return;
      }

      const friendIds = await getAcceptedFriendIds(fromUserId);
      if (!friendIds.includes(payload.toUserId)) {
        ack?.({ ok: false, error: 'You can only invite accepted friends.' });
        return;
      }

      const fromUser = isDBConnected()
        ? await UserModel.findById(fromUserId).select('username displayName avatarId').lean()
        : null;

      const invite = presenceManager.createInvite({
        fromUserId,
        fromUsername: fromUser?.username ?? payload.player.name,
        fromDisplayName: fromUser?.displayName ?? payload.player.name,
        fromAvatarId: fromUser?.avatarId,
        fromPlayer: { ...payload.player, id: fromUserId, isGuest: false },
        fromSessionId: payload.sessionId,
        fromSocketId: socket.id,
        toUserId: payload.toUserId,
        gameId: payload.gameId,
      });

      io.to(`user:${payload.toUserId}`).emit('direct:invite-received', {
        inviteId: invite.inviteId,
        fromUser: {
          id: invite.fromUserId,
          username: invite.fromUsername,
          displayName: invite.fromDisplayName,
          avatarId: invite.fromAvatarId,
        },
        gameId: invite.gameId,
      });

      ack?.({ ok: true, inviteId: invite.inviteId });
    }
  );

  socket.on(
    'direct:respond',
    async (
      payload: { inviteId: string; accept: boolean; player: PlayerInfo; sessionId: string },
      ack?: AckCallback
    ) => {
      const toUserId = presenceManager.getUserIdBySocket(socket.id);
      const invite = presenceManager.consumeInvite(payload.inviteId);
      if (!invite || (toUserId && invite.toUserId !== toUserId)) {
        ack?.({ ok: false, error: 'Invite expired or no longer valid.' });
        return;
      }

      if (!payload.accept) {
        io.to(`user:${invite.fromUserId}`).emit('direct:invite-declined', {
          inviteId: invite.inviteId,
          byDisplayName: payload.player.name,
        });
        ack?.({ ok: true });
        return;
      }

      const created = roomManager.createRoom(
        invite.gameId,
        invite.fromPlayer,
        invite.fromSessionId,
        invite.fromSocketId,
        { isDirect: true }
      );
      if (!created.ok) {
        ack?.(created);
        return;
      }

      const joined = roomManager.joinRoom(
        created.room.code,
        { ...payload.player, id: toUserId || payload.player.id, isGuest: !toUserId },
        payload.sessionId,
        socket.id
      );
      if (!joined.ok) {
        ack?.(joined);
        return;
      }

      // Join both sockets to the internal room channel
      const fromSocket = io.sockets.sockets.get(invite.fromSocketId);
      fromSocket?.join(created.room.code);
      socket.join(created.room.code);

      // Auto-start immediately if the game supports 2 players
      const started = roomManager.startGame(created.room.code, invite.fromSessionId);
      const finalRoom = started.ok ? started.room : joined.room;

      ack?.({ ok: true, room: finalRoom });
      io.to(finalRoom.code).emit('room:state', finalRoom);
      io.to(`user:${invite.fromUserId}`).emit('direct:matched', { room: finalRoom });
      io.to(`user:${invite.toUserId}`).emit('direct:matched', { room: finalRoom });
      void syncRoomPresence(finalRoom);
    }
  );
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
        void syncRoomPresence(result.room);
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
        if (result.room.phase !== 'playing') {
          void syncRoomPresence(result.room);
        }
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
        void syncRoomPresence(result.room);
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
        void syncRoomPresence(result.room);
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

      if (outcome.directEndedByName !== undefined) {
        io.to(code).emit('direct:ended', { byDisplayName: outcome.directEndedByName });
        io.in(code).socketsLeave(code);
        for (const p of outcome.remainingPlayers ?? []) {
          if (!p.isGuest && p.id) {
            presenceManager.setUserInGame(p.id, false);
            void broadcastPresenceToFriends(p.id);
          }
        }
      } else if (!outcome.roomDeleted && outcome.room) {
        io.to(code).emit('room:state', outcome.room);
      }

      const uid = presenceManager.getUserIdBySocket(socket.id);
      if (uid) {
        presenceManager.setUserInGame(uid, false);
        void broadcastPresenceToFriends(uid);
      }
    }
  );

  socket.on('disconnect', () => {
    const affectedRooms = roomManager.handleDisconnect(socket.id);
    for (const room of affectedRooms) {
      io.to(room.code).emit('room:state', room);
    }
    const res = presenceManager.unregisterSocket(socket.id);
    if (res?.wentOffline) {
      void broadcastPresenceToFriends(res.userId);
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
