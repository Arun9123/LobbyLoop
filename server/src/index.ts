import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import jwt from 'jsonwebtoken';
import { Server, type Socket } from 'socket.io';
import { connectDB, isDBConnected } from './db.js';
import { FriendshipModel } from './models/Friendship.js';
import { UserModel } from './models/User.js';
import { allowedOrigins, JWT_SECRET } from './config/env.js';
import authRouter from './routes/auth.js';
import friendsRouter from './routes/friends.js';
import notificationsRouter from './routes/notifications.js';
import { PresenceManager } from './presenceManager.js';
import {
  HOST_DISCONNECT_TRANSFER_MS,
  PLAYER_DISCONNECT_TIMEOUT_MS,
  RoomManager,
} from './roomManager.js';
import {
  ECONOMY_REWARDS,
  awardBadgesAndNotify,
  awardMatchXp,
  creditRubies,
  setEconomyIO,
} from './services/economy.js';
import {
  isNonEmptyString,
  isRecord,
  parsePartialPlayerInfo,
  parsePlayerInfo,
  safeAck,
  wrapSocketHandler,
  type AckCallback,
} from './utils/socketGuard.js';
import type { RoomState } from './types.js';

const PORT = Number(process.env.PORT) || 3001;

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

// Global Express error handler (catches invalid ObjectIds / async route errors)
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    const isCastError =
      typeof err === 'object' &&
      err !== null &&
      (err as { name?: string }).name === 'CastError';
    if (isCastError) {
      res.status(400).json({ ok: false, error: 'Invalid identifier.' });
      return;
    }
    console.error('Unhandled HTTP error:', err);
    if (!res.headersSent) {
      res.status(500).json({ ok: false, error: 'Internal server error.' });
    }
  }
);

const roomManager = new RoomManager();
const presenceManager = new PresenceManager();
const socketRoomMap = new Map<string, string>();
const hostTransferTimers = new Map<string, NodeJS.Timeout>();
const playerDisconnectTimers = new Map<string, NodeJS.Timeout>();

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
  const incomingCancelled = presenceManager.cancelInvitesForTarget(userId);
  const outgoingCancelled = presenceManager.cancelInvitesFromUser(userId);

  if (incomingCancelled.length > 0) {
    const busyUser = isDBConnected()
      ? await UserModel.findById(userId).select('displayName').lean()
      : null;
    const displayName = busyUser?.displayName || 'Your friend';

    io.to(`user:${userId}`).emit('direct:invite-cancelled', {
      inviteIds: incomingCancelled.map((c) => c.inviteId),
    });

    for (const inv of incomingCancelled) {
      io.to(`user:${inv.fromUserId}`).emit('direct:invite-declined', {
        inviteId: inv.inviteId,
        byDisplayName: displayName,
        reason: 'in_game',
      });
    }
  }

  for (const inv of outgoingCancelled) {
    io.to(`user:${inv.toUserId}`).emit('direct:invite-cancelled', {
      inviteIds: [inv.inviteId],
    });
  }
}

function clearHostTransferTimer(code: string): void {
  const existing = hostTransferTimers.get(code);
  if (existing) {
    clearTimeout(existing);
    hostTransferTimers.delete(code);
  }
}

function scheduleHostTransfer(code: string): void {
  clearHostTransferTimer(code);
  const timer = setTimeout(() => {
    hostTransferTimers.delete(code);
    if (roomManager.tryAutoTransferHost(code)) {
      emitRoomState(code);
    }
  }, HOST_DISCONNECT_TRANSFER_MS);
  timer.unref?.();
  hostTransferTimers.set(code, timer);
}

function clearPlayerDisconnectTimer(code: string, playerId: string): void {
  const key = `${code}:${playerId}`;
  const existing = playerDisconnectTimers.get(key);
  if (existing) {
    clearTimeout(existing);
    playerDisconnectTimers.delete(key);
  }
}

function clearRoomDisconnectTimers(code: string): void {
  const prefix = `${code}:`;
  for (const [key, timer] of playerDisconnectTimers.entries()) {
    if (key.startsWith(prefix)) {
      clearTimeout(timer);
      playerDisconnectTimers.delete(key);
    }
  }
}

function schedulePlayerDisconnectTimeout(code: string, playerId: string): void {
  clearPlayerDisconnectTimer(code, playerId);
  const key = `${code}:${playerId}`;
  const timer = setTimeout(() => {
    playerDisconnectTimers.delete(key);
    const outcome = roomManager.handlePlayerDisconnectTimeout(code, playerId);
    if (!outcome) return;

    if (outcome.roomDeleted) {
      clearHostTransferTimer(code);
      clearRoomDisconnectTimers(code);
    }

    if (outcome.directEndedByName !== undefined) {
      io.to(code).emit('direct:ended', {
        byDisplayName: `${outcome.directEndedByName} (disconnected)`,
      });
      io.in(code).socketsLeave(code);
      for (const remUid of outcome.remainingAuthUserIds ?? []) {
        presenceManager.clearUserRoomActivity(remUid, code);
        void broadcastPresenceToFriends(remUid);
      }
    } else if (!outcome.roomDeleted && outcome.room) {
      clearRoomDisconnectTimers(code);
      emitRoomState(code);
      if (outcome.leftPlayerName) {
        io.to(code).emit('room:notice', {
          message: outcome.hostTransferredToName
            ? `${outcome.leftPlayerName} disconnected and was removed. ${outcome.hostTransferredToName} is now host.`
            : `${outcome.leftPlayerName} disconnected and was removed.`,
        });
      }
    }
  }, PLAYER_DISCONNECT_TIMEOUT_MS);
  timer.unref?.();
  playerDisconnectTimers.set(key, timer);
}

function evictStaleSocket(evictedSocketId: string | undefined, activeSocketId: string): void {
  if (!evictedSocketId || evictedSocketId === activeSocketId) return;
  const oldSocket = io.sockets.sockets.get(evictedSocketId);
  if (oldSocket) {
    switchSocketToRoom(oldSocket, null);
  }
}

function emitRoomState(code: string): void {
  const recipients = roomManager.getRoomRecipients(code);
  for (const r of recipients) {
    io.to(r.socketId).emit('room:state', r.state);
  }
}

function switchSocketToRoom(socket: Socket, nextCode: string | null): void {
  const prevCode = socketRoomMap.get(socket.id);
  if (prevCode && prevCode !== nextCode) {
    socket.leave(prevCode);
    socketRoomMap.delete(socket.id);
  }
  if (nextCode) {
    socket.join(nextCode);
    socketRoomMap.set(socket.id, nextCode);
  }
}

async function syncRoomPresence(room: RoomState): Promise<void> {
  const inGame = room.phase === 'playing';
  const metas = roomManager.getPlayerMeta(room.code);
  for (const m of metas) {
    if (!m.isGuest && m.authUserId) {
      presenceManager.setSocketInGame(m.socketId, inGame, room.gameId, room.code);
      if (inGame) {
        await cancelPendingInvitesForBusyUser(m.authUserId);
      }
      await broadcastPresenceToFriends(m.authUserId);
    }
  }
}

async function recordMultiplayerMatchResults(
  room: RoomState,
  matchSeq: number,
  durationSeconds: number
): Promise<void> {
  if (!isDBConnected()) return;
  if (!room.outcome || room.outcome.status === 'ongoing') return;
  if (!roomManager.markMatchRecorded(room.code, matchSeq)) return;

  const metas = roomManager.getPlayerMeta(room.code);
  for (const m of metas) {
    if (m.isGuest || !m.authUserId) continue;
    try {
      const user = await UserModel.findById(m.authUserId);
      if (!user) continue;
      const won = room.outcome.status === 'won' && room.outcome.winnerId === m.playerId;

      user.stats.gamesPlayed += 1;
      user.stats.totalTimeSeconds += durationSeconds;
      if (won) {
        user.stats.gamesWon += 1;
        user.stats.currentStreak += 1;
        user.stats.bestStreak = Math.max(user.stats.bestStreak, user.stats.currentStreak);
      } else {
        user.stats.currentStreak = 0;
      }

      if (!user.stats.perGame) {
        user.stats.perGame = new Map();
      }
      const prev = user.stats.perGame.get(room.gameId) ?? { played: 0, won: 0 };
      user.stats.perGame.set(room.gameId, {
        played: prev.played + 1,
        won: prev.won + (won ? 1 : 0),
      });

      const matchRubies =
        ECONOMY_REWARDS.MATCH_PLAYED + (won ? ECONOMY_REWARDS.MATCH_WON_BONUS : 0);
      await creditRubies(user, matchRubies, 'match_reward', undefined, {
        gameId: room.gameId,
        won,
        mode: 'multiplayer',
      });
      awardMatchXp(user, won, 'multiplayer');
      await awardBadgesAndNotify(user);
      await user.save();

      io.to(m.socketId).emit('profile:updated');
    } catch {
      // Non-fatal stats recording failure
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
  maxHttpBufferSize: 64 * 1024,
});
app.set('io', io);
setEconomyIO(io);

io.on('connection', (socket) => {
  const initialUserId = verifySocketToken(socket.handshake.auth?.token);
  if (initialUserId) {
    socket.join(`user:${initialUserId}`);
    const becameOnline = presenceManager.registerSocket(initialUserId, socket.id);
    if (becameOnline) {
      void broadcastPresenceToFriends(initialUserId);
    }
  }

  socket.on(
    'auth:identify',
    wrapSocketHandler('auth:identify', (payload, ack) => {
      const prevUserId = presenceManager.getUserIdBySocket(socket.id);
      if (prevUserId) {
        socket.leave(`user:${prevUserId}`);
        const res = presenceManager.unregisterSocket(socket.id);
        if (res?.wentOffline) {
          void broadcastPresenceToFriends(res.userId);
        }
      }

      const token = isRecord(payload) ? payload.token : null;
      const nextUserId = verifySocketToken(token);
      if (nextUserId) {
        socket.join(`user:${nextUserId}`);
        const becameOnline = presenceManager.registerSocket(nextUserId, socket.id);
        if (becameOnline) {
          void broadcastPresenceToFriends(nextUserId);
        }
        safeAck(ack, { ok: true, userId: nextUserId });
      } else {
        safeAck(ack, { ok: true, userId: null });
      }
    })
  );

  socket.on(
    'presence:get',
    wrapSocketHandler('presence:get', async (payload, ack) => {
      const userId = presenceManager.getUserIdBySocket(socket.id);
      if (!userId) {
        safeAck(ack, { ok: false, error: 'Sign in required to view friend presence.' });
        return;
      }
      const rawIds =
        isRecord(payload) && Array.isArray(payload.friendIds)
          ? payload.friendIds.filter((id): id is string => isNonEmptyString(id, 100)).slice(0, 100)
          : [];
      if (rawIds.length === 0) {
        safeAck(ack, { ok: true, presence: {} });
        return;
      }
      const accepted = new Set(await getAcceptedFriendIds(userId));
      const allowedIds = rawIds.filter((id) => accepted.has(id));
      safeAck(ack, { ok: true, presence: presenceManager.getBulkStatus(allowedIds) });
    })
  );

  socket.on(
    'presence:set-activity',
    wrapSocketHandler('presence:set-activity', async (payload) => {
      const userId = presenceManager.getUserIdBySocket(socket.id);
      if (!userId || !isRecord(payload)) return;
      const gameId = isNonEmptyString(payload.gameId, 60) ? payload.gameId : undefined;
      const inGame = Boolean(payload.inGame && gameId);
      presenceManager.setSocketInGame(socket.id, inGame, gameId);
      if (inGame) {
        await cancelPendingInvitesForBusyUser(userId);
      }
      await broadcastPresenceToFriends(userId);
    })
  );

  socket.on(
    'direct:invite',
    wrapSocketHandler('direct:invite', async (payload, ack) => {
      const fromUserId = presenceManager.getUserIdBySocket(socket.id);
      if (!fromUserId) {
        safeAck(ack, { ok: false, error: 'Sign in required to invite friends.' });
        return;
      }
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid invite payload.' });
        return;
      }
      const toUserId = isNonEmptyString(payload.toUserId, 100) ? payload.toUserId : null;
      const gameId = isNonEmptyString(payload.gameId, 60) ? payload.gameId : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      const player = parsePlayerInfo(payload.player);
      if (!toUserId || !gameId || !sessionId || !player) {
        safeAck(ack, { ok: false, error: 'Invalid invite payload.' });
        return;
      }

      const targetStatus = presenceManager.getStatus(toUserId);
      if (targetStatus.status !== 'online') {
        safeAck(ack, {
          ok: false,
          error:
            targetStatus.status === 'in_game'
              ? 'Friend is currently in a game.'
              : 'Friend is offline.',
        });
        return;
      }

      const friendIds = await getAcceptedFriendIds(fromUserId);
      if (!friendIds.includes(toUserId)) {
        safeAck(ack, { ok: false, error: 'You can only invite accepted friends.' });
        return;
      }

      const fromUser = isDBConnected()
        ? await UserModel.findById(fromUserId).select('username displayName avatarId').lean()
        : null;

      const invite = presenceManager.createInvite({
        fromUserId,
        fromUsername: fromUser?.username ?? player.name,
        fromDisplayName: fromUser?.displayName ?? player.name,
        fromAvatarId: fromUser?.avatarId ?? player.avatarId,
        fromPlayer: {
          ...player,
          id: fromUserId,
          isGuest: false,
          avatarId: fromUser?.avatarId ?? player.avatarId,
        },
        fromSessionId: sessionId,
        fromSocketId: socket.id,
        toUserId,
        gameId,
      });

      io.to(`user:${toUserId}`).emit('direct:invite-received', {
        inviteId: invite.inviteId,
        fromUser: {
          id: invite.fromUserId,
          username: invite.fromUsername,
          displayName: invite.fromDisplayName,
          avatarId: invite.fromAvatarId,
        },
        gameId: invite.gameId,
      });

      safeAck(ack, { ok: true, inviteId: invite.inviteId });
    })
  );

  socket.on(
    'direct:respond',
    wrapSocketHandler('direct:respond', async (payload, ack) => {
      const toUserId = presenceManager.getUserIdBySocket(socket.id);
      if (!toUserId) {
        safeAck(ack, { ok: false, error: 'Sign in required to respond to invites.' });
        return;
      }
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid response payload.' });
        return;
      }
      const inviteId = isNonEmptyString(payload.inviteId, 100) ? payload.inviteId : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      const player = parsePlayerInfo(payload.player);
      const accept = Boolean(payload.accept);
      if (!inviteId || !sessionId || !player) {
        safeAck(ack, { ok: false, error: 'Invalid response payload.' });
        return;
      }

      const invite = presenceManager.consumeInvite(inviteId);
      if (!invite || invite.toUserId !== toUserId) {
        safeAck(ack, { ok: false, error: 'Invite expired or no longer valid.' });
        return;
      }

      if (!accept) {
        io.to(`user:${invite.fromUserId}`).emit('direct:invite-declined', {
          inviteId: invite.inviteId,
          byDisplayName: player.name,
        });
        safeAck(ack, { ok: true });
        return;
      }

      const fromSocket = io.sockets.sockets.get(invite.fromSocketId);
      if (!fromSocket || !fromSocket.connected) {
        safeAck(ack, { ok: false, error: `${invite.fromDisplayName} is no longer connected.` });
        return;
      }

      const fromStatus = presenceManager.getStatus(invite.fromUserId);
      if (fromStatus.status === 'in_game') {
        safeAck(ack, { ok: false, error: `${invite.fromDisplayName} is already in another game.` });
        return;
      }

      // Cleanly leave any previous room before starting the direct match
      const fromPrevRoom = socketRoomMap.get(fromSocket.id);
      if (fromPrevRoom) {
        roomManager.leaveRoom(fromPrevRoom, invite.fromSessionId);
        emitRoomState(fromPrevRoom);
      }
      const toPrevRoom = socketRoomMap.get(socket.id);
      if (toPrevRoom) {
        roomManager.leaveRoom(toPrevRoom, sessionId);
        emitRoomState(toPrevRoom);
      }

      const created = roomManager.createRoom(
        invite.gameId,
        invite.fromPlayer,
        invite.fromSessionId,
        invite.fromSocketId,
        { isDirect: true, authUserId: invite.fromUserId }
      );
      if (!created.ok) {
        safeAck(ack, created);
        return;
      }

      const joined = roomManager.joinRoom(
        created.room.code,
        { ...player, id: toUserId, isGuest: false },
        sessionId,
        socket.id,
        toUserId
      );
      if (!joined.ok) {
        safeAck(ack, joined);
        return;
      }

      switchSocketToRoom(fromSocket, created.room.code);
      switchSocketToRoom(socket, created.room.code);

      // Auto-start immediately if the game supports 2 players
      const started = roomManager.startGame(created.room.code, invite.fromSessionId, {
        skipReadyCheck: true,
      });
      const finalRoom = started.ok ? started.room : joined.room;

      const recipients = roomManager.getRoomRecipients(finalRoom.code);
      const fromRecipient = recipients.find((r) => r.socketId === invite.fromSocketId);
      const toRecipient = recipients.find((r) => r.socketId === socket.id);

      safeAck(ack, { ok: true, room: toRecipient?.state ?? finalRoom });
      emitRoomState(finalRoom.code);

      // Emit direct:matched ONLY to the two participating sockets (not idle tabs!)
      if (fromRecipient) {
        io.to(fromRecipient.socketId).emit('direct:matched', { room: fromRecipient.state });
      }
      if (toRecipient) {
        io.to(toRecipient.socketId).emit('direct:matched', { room: toRecipient.state });
      }
      void syncRoomPresence(finalRoom);
    })
  );

  socket.on(
    'room:create',
    wrapSocketHandler('room:create', (payload, ack) => {
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid room payload.' });
        return;
      }
      const gameId = isNonEmptyString(payload.gameId, 60) ? payload.gameId : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      const player = parsePlayerInfo(payload.player);
      if (!gameId || !sessionId || !player) {
        safeAck(ack, { ok: false, error: 'Invalid room payload.' });
        return;
      }
      const authUserId = presenceManager.getUserIdBySocket(socket.id) ?? null;
      const result = roomManager.createRoom(gameId, player, sessionId, socket.id, { authUserId });

      if (!result.ok) {
        safeAck(ack, result);
        return;
      }

      switchSocketToRoom(socket, result.room.code);
      safeAck(ack, result);
      emitRoomState(result.room.code);
    })
  );

  socket.on(
    'room:join',
    wrapSocketHandler('room:join', (payload, ack) => {
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid join payload.' });
        return;
      }
      const code = isNonEmptyString(payload.code, 16) ? payload.code : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      const player = parsePlayerInfo(payload.player);
      if (!code || !sessionId || !player) {
        safeAck(ack, { ok: false, error: 'Invalid join payload.' });
        return;
      }
      const authUserId = presenceManager.getUserIdBySocket(socket.id) ?? null;
      const result = roomManager.joinRoom(code, player, sessionId, socket.id, authUserId);

      if (!result.ok) {
        safeAck(ack, result);
        return;
      }

      if (!result.room.hostDisconnectDeadline) {
        clearHostTransferTimer(result.room.code);
      }
      if (result.reconnectedPlayerId) {
        clearPlayerDisconnectTimer(result.room.code, result.reconnectedPlayerId);
      }
      evictStaleSocket(result.evictedSocketId, socket.id);
      switchSocketToRoom(socket, result.room.code);
      safeAck(ack, result);
      emitRoomState(result.room.code);
      if (result.room.phase === 'playing') {
        void syncRoomPresence(result.room);
      }
    })
  );

  socket.on(
    'room:reconnect',
    wrapSocketHandler('room:reconnect', (payload, ack) => {
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid reconnect payload.' });
        return;
      }
      const code = isNonEmptyString(payload.code, 16) ? payload.code : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      if (!code || !sessionId) {
        safeAck(ack, { ok: false, error: 'Invalid reconnect payload.' });
        return;
      }
      const authUserId = presenceManager.getUserIdBySocket(socket.id) ?? null;
      const result = roomManager.reconnectRoom(
        code,
        sessionId,
        socket.id,
        parsePartialPlayerInfo(payload.player),
        authUserId
      );

      if (!result.ok) {
        safeAck(ack, result);
        return;
      }

      if (!result.room.hostDisconnectDeadline) {
        clearHostTransferTimer(result.room.code);
      }
      if (result.reconnectedPlayerId) {
        clearPlayerDisconnectTimer(result.room.code, result.reconnectedPlayerId);
      }
      evictStaleSocket(result.evictedSocketId, socket.id);
      switchSocketToRoom(socket, result.room.code);
      safeAck(ack, result);
      emitRoomState(result.room.code);
      if (result.room.phase === 'playing') {
        void syncRoomPresence(result.room);
      }
    })
  );

  socket.on(
    'room:ready',
    wrapSocketHandler('room:ready', (payload, ack) => {
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const code = isNonEmptyString(payload.code, 16) ? payload.code : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      if (!code || !sessionId) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const result = roomManager.toggleReady(code, sessionId);
      safeAck(ack, result);
      if (result.ok) {
        emitRoomState(result.room.code);
      }
    })
  );

  socket.on(
    'room:switch-game',
    wrapSocketHandler('room:switch-game', (payload, ack) => {
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const code = isNonEmptyString(payload.code, 16) ? payload.code : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      const gameId = isNonEmptyString(payload.gameId, 60) ? payload.gameId : null;
      if (!code || !sessionId || !gameId) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const result = roomManager.switchGame(code, sessionId, gameId);
      safeAck(ack, result);
      if (result.ok) {
        emitRoomState(result.room.code);
      }
    })
  );

  socket.on(
    'room:start',
    wrapSocketHandler('room:start', (payload, ack) => {
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const code = isNonEmptyString(payload.code, 16) ? payload.code : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      if (!code || !sessionId) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const result = roomManager.startGame(code, sessionId);
      safeAck(ack, result);
      if (result.ok) {
        clearHostTransferTimer(result.room.code);
        emitRoomState(result.room.code);
        void syncRoomPresence(result.room);
      }
    })
  );

  socket.on(
    'room:move',
    wrapSocketHandler('room:move', (payload, ack) => {
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid move payload.' });
        return;
      }
      const code = isNonEmptyString(payload.code, 16) ? payload.code : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      if (!code || !sessionId) {
        safeAck(ack, { ok: false, error: 'Invalid move payload.' });
        return;
      }
      const result = roomManager.makeMove(code, sessionId, payload.move);
      safeAck(ack, result);
      if (result.ok) {
        emitRoomState(result.room.code);
        if (result.room.phase !== 'playing') {
          void syncRoomPresence(result.room);
        }
        if (result.justFinished && result.matchSeq !== undefined) {
          void recordMultiplayerMatchResults(
            result.room,
            result.matchSeq,
            result.matchDurationSeconds ?? 60
          );
        }
      }
    })
  );

  socket.on(
    'room:play-again',
    wrapSocketHandler('room:play-again', (payload, ack) => {
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const code = isNonEmptyString(payload.code, 16) ? payload.code : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      if (!code || !sessionId) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const result = roomManager.playAgain(code, sessionId);
      safeAck(ack, result);
      if (result.ok) {
        emitRoomState(result.room.code);
        if (result.started) {
          void syncRoomPresence(result.room);
        }
      }
    })
  );

  socket.on(
    'room:back-to-lobby',
    wrapSocketHandler('room:back-to-lobby', (payload, ack) => {
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const code = isNonEmptyString(payload.code, 16) ? payload.code : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      if (!code || !sessionId) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const result = roomManager.backToLobby(code, sessionId);
      safeAck(ack, result);
      if (result.ok) {
        clearRoomDisconnectTimers(result.room.code);
        emitRoomState(result.room.code);
        void syncRoomPresence(result.room);
        if (result.wasPlaying && result.endedByName) {
          socket.to(result.room.code).emit('room:notice', {
            message: `${result.endedByName} ended the match.`,
          });
        }
      }
    })
  );

  socket.on(
    'room:close',
    wrapSocketHandler('room:close', (payload, ack) => {
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const rawCode = isNonEmptyString(payload.code, 16) ? payload.code : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      if (!rawCode || !sessionId) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const code = rawCode.trim().toUpperCase();
      const result = roomManager.closeRoom(code, sessionId);
      if (!result.ok) {
        safeAck(ack, { ok: false, error: result.error });
        return;
      }

      clearHostTransferTimer(code);
      clearRoomDisconnectTimers(code);
      safeAck(ack, { ok: true });

      socket.to(code).emit('room:closed', {
        code,
        byName: result.hostName,
      });
      io.in(code).socketsLeave(code);
      for (const uid of result.remainingAuthUserIds) {
        presenceManager.clearUserRoomActivity(uid, code);
        void broadcastPresenceToFriends(uid);
      }
    })
  );

  socket.on(
    'room:kick',
    wrapSocketHandler('room:kick', (payload, ack) => {
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const rawCode = isNonEmptyString(payload.code, 16) ? payload.code : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      const targetPlayerId = isNonEmptyString(payload.targetPlayerId, 100) ? payload.targetPlayerId : null;
      if (!rawCode || !sessionId || !targetPlayerId) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const code = rawCode.trim().toUpperCase();
      const result = roomManager.kickPlayer(code, sessionId, targetPlayerId);
      if (!result.ok) {
        safeAck(ack, { ok: false, error: result.error });
        return;
      }

      safeAck(ack, { ok: true });

      const kickedSocket = io.sockets.sockets.get(result.kickedSocketId);
      if (kickedSocket) {
        kickedSocket.emit('room:kicked', {
          code,
          byName: result.hostName,
        });
        switchSocketToRoom(kickedSocket, null);
        const kickedUid = presenceManager.getUserIdBySocket(kickedSocket.id);
        if (kickedUid) {
          presenceManager.setSocketInGame(kickedSocket.id, false);
          void broadcastPresenceToFriends(kickedUid);
        }
      } else if (result.kickedAuthUserId) {
        presenceManager.clearUserRoomActivity(result.kickedAuthUserId, code);
        void broadcastPresenceToFriends(result.kickedAuthUserId);
      }

      emitRoomState(code);
    })
  );

  socket.on(
    'room:leave',
    wrapSocketHandler('room:leave', (payload, ack) => {
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const rawCode = isNonEmptyString(payload.code, 16) ? payload.code : null;
      const sessionId = isNonEmptyString(payload.sessionId, 100) ? payload.sessionId : null;
      if (!rawCode || !sessionId) {
        safeAck(ack, { ok: false, error: 'Invalid payload.' });
        return;
      }
      const code = rawCode.trim().toUpperCase();
      switchSocketToRoom(socket, null);
      const outcome = roomManager.leaveRoom(code, sessionId);
      safeAck(ack, { ok: true });

      if (outcome.roomDeleted) {
        clearHostTransferTimer(code);
        clearRoomDisconnectTimers(code);
      } else if (outcome.matchEndedByLeave) {
        clearRoomDisconnectTimers(code);
      }

      if (outcome.directEndedByName !== undefined) {
        io.to(code).emit('direct:ended', { byDisplayName: outcome.directEndedByName });
        io.in(code).socketsLeave(code);
        for (const remUid of outcome.remainingAuthUserIds ?? []) {
          presenceManager.clearUserRoomActivity(remUid, code);
          void broadcastPresenceToFriends(remUid);
        }
      } else if (!outcome.roomDeleted && outcome.room) {
        emitRoomState(code);
        if (outcome.matchEndedByLeave && outcome.leftPlayerName) {
          io.to(code).emit('room:notice', {
            message: outcome.hostTransferredToName
              ? `${outcome.leftPlayerName} left the match. ${outcome.hostTransferredToName} is now host.`
              : `${outcome.leftPlayerName} left the match.`,
          });
        } else if (outcome.hostTransferredToName && outcome.leftPlayerName) {
          io.to(code).emit('room:notice', {
            message: `${outcome.leftPlayerName} left. ${outcome.hostTransferredToName} is now host.`,
          });
        }
      }

      const uid = presenceManager.getUserIdBySocket(socket.id);
      if (uid) {
        presenceManager.setSocketInGame(socket.id, false);
        void broadcastPresenceToFriends(uid);
      }
    })
  );

  socket.on('disconnect', () => {
    socketRoomMap.delete(socket.id);
    const affectedRooms = roomManager.handleDisconnect(socket.id);
    for (const info of affectedRooms) {
      if (info.hostDisconnected) {
        scheduleHostTransfer(info.code);
      }
      if (info.playerDisconnectedInMatch) {
        schedulePlayerDisconnectTimeout(info.code, info.disconnectedPlayerId);
      }
      emitRoomState(info.code);
    }

    const res = presenceManager.unregisterSocket(socket.id);
    if (res) {
      if (res.wentOffline) {
        void cancelPendingInvitesForBusyUser(res.userId);
        void broadcastPresenceToFriends(res.userId);
      } else if (res.wasInGame) {
        void broadcastPresenceToFriends(res.userId);
      }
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
