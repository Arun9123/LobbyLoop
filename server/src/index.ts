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
import { getServerGame } from './games/registry.js';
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
  claimDailyStreak,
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
const socketRateLimits = new Map<string, number[]>();

interface SocketSeat {
  code: string;
  playerId: string;
  sessionId: string;
}

function getSocketSeat(socket: Socket): SocketSeat | null {
  const seat = socket.data?.seat as SocketSeat | undefined;
  if (!seat || !seat.code || !seat.sessionId) return null;
  return seat;
}

function setSocketSeat(socket: Socket, seat: SocketSeat | null): void {
  if (!socket.data) socket.data = {};
  if (seat) {
    socket.data.seat = seat;
    switchSocketToRoom(socket, seat.code);
  } else {
    delete socket.data.seat;
    switchSocketToRoom(socket, null);
  }
}

function allowSocketAction(socketId: string, bucket: string, max: number, windowMs: number): boolean {
  const key = `${socketId}:${bucket}`;
  const now = Date.now();
  const prev = socketRateLimits.get(key) ?? [];
  const recent = prev.filter((ts) => now - ts < windowMs);
  if (recent.length >= max) {
    socketRateLimits.set(key, recent);
    return false;
  }
  recent.push(now);
  socketRateLimits.set(key, recent);
  return true;
}

function clearSocketRateLimits(socketId: string): void {
  const prefix = `${socketId}:`;
  for (const key of socketRateLimits.keys()) {
    if (key.startsWith(prefix)) {
      socketRateLimits.delete(key);
    }
  }
}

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

async function cancelPendingInvitesForBusyUser(
  userId: string,
  reason: 'in_game' | 'offline' = 'in_game'
): Promise<void> {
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
        reason,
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

function scheduleHostTransfer(code: string, delayMs = HOST_DISCONNECT_TRANSFER_MS): void {
  clearHostTransferTimer(code);
  const timer = setTimeout(() => {
    hostTransferTimers.delete(code);
    const res = roomManager.tryAutoTransferHost(code);
    if (res.transferred) {
      emitRoomState(code);
      if (res.newHostName) {
        io.to(code).emit('room:notice', {
          message: `${res.newHostName} is now host.`,
        });
      }
    }
    reconcileRoom(code);
  }, Math.max(0, delayMs));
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
  const key = `${code}:${playerId}`;
  if (playerDisconnectTimers.has(key)) return;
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
      const sockets = io.sockets.adapter.rooms.get(code);
      if (sockets) {
        for (const sid of sockets) {
          const s = io.sockets.sockets.get(sid);
          if (s) setSocketSeat(s, null);
        }
      }
      for (const remUid of outcome.remainingAuthUserIds ?? []) {
        presenceManager.clearUserRoomActivity(remUid, code);
        void broadcastPresenceToFriends(remUid);
      }
    } else if (!outcome.roomDeleted && outcome.room) {
      emitRoomState(code);
      if (outcome.matchFinishedByLeave && outcome.matchSeq !== undefined) {
        void recordMultiplayerMatchResults(
          outcome.room,
          outcome.matchSeq,
          outcome.matchDurationSeconds ?? 60,
          outcome.leftPlayerMeta
        );
      }
      if (outcome.room.technicalVictory) {
        // No notice popup and no stats/rewards on Technical Victory
      } else if (outcome.policyNote) {
        io.to(code).emit('room:notice', {
          message: outcome.hostTransferredToName
            ? `${outcome.policyNote} ${outcome.hostTransferredToName} is now host.`
            : outcome.policyNote,
        });
      } else if (outcome.leftPlayerName) {
        io.to(code).emit('room:notice', {
          message: outcome.hostTransferredToName
            ? `${outcome.leftPlayerName} disconnected and was removed. ${outcome.hostTransferredToName} is now host.`
            : `${outcome.leftPlayerName} disconnected and was removed.`,
        });
      }
      reconcileRoom(code);
    }
  }, PLAYER_DISCONNECT_TIMEOUT_MS);
  timer.unref?.();
  playerDisconnectTimers.set(key, timer);
}

// Single source of truth: derive all timers and synchronous presence from live room state
function reconcileRoom(code: string): void {
  const snap = roomManager.getRoomSnapshot(code);
  if (!snap) {
    clearHostTransferTimer(code);
    clearRoomDisconnectTimers(code);
    return;
  }

  // 1. Host disconnect transfer timer (applies across lobby, playing, and finished for non-direct rooms)
  if (!snap.isDirect && snap.hostDisconnectDeadline !== null) {
    const remaining = snap.hostDisconnectDeadline - Date.now();
    scheduleHostTransfer(snap.code, remaining);
  } else {
    clearHostTransferTimer(snap.code);
  }

  // 2. Per-player disconnect timers (only while playing; never wipe other disconnected players' timers)
  const shouldTime = new Set<string>();
  if (snap.phase === 'playing') {
    for (const p of snap.players) {
      if (!p.connected) {
        shouldTime.add(p.id);
        schedulePlayerDisconnectTimeout(snap.code, p.id);
      }
    }
  }
  const prefix = `${snap.code}:`;
  for (const [key, timer] of playerDisconnectTimers.entries()) {
    if (key.startsWith(prefix)) {
      const pid = key.slice(prefix.length);
      if (!shouldTime.has(pid)) {
        clearTimeout(timer);
        playerDisconnectTimers.delete(key);
      }
    }
  }

  // 3. Presence: set synchronously first (skipping dead socket IDs), then broadcast
  const inGame = snap.phase === 'playing';
  const authUserIds = new Set<string>();
  for (const p of snap.players) {
    if (!p.isGuest && p.authUserId) {
      authUserIds.add(p.authUserId);
      if (p.connected) {
        presenceManager.setSocketInGame(p.socketId, inGame, snap.gameId, snap.code);
      }
    }
  }
  for (const uid of authUserIds) {
    if (inGame) {
      void cancelPendingInvitesForBusyUser(uid);
    }
    void broadcastPresenceToFriends(uid);
  }
}

// Enforce at most 1 active game/room per signed-in account across all tabs & devices
function checkSingleAccountAllowed(
  socket: Socket,
  authUserId: string | null,
  targetRoomCode?: string
): { ok: true; lobbyToEvict?: Socket } | { ok: false; error: string } {
  if (!authUserId) return { ok: true };
  const normalizedTarget = targetRoomCode?.trim().toUpperCase();

  const busyInfo = presenceManager.getUserInGameInfo(authUserId, socket.id);
  if (busyInfo) {
    // Allow seamless Phone A -> Phone B takeover of the exact same room
    if (!normalizedTarget || busyInfo.roomCode !== normalizedTarget) {
      return { ok: false, error: 'You are already playing on another tab or device.' };
    }
  }

  const otherRoom = roomManager.findRoomByAuthUserId(authUserId);
  if (otherRoom && otherRoom.socketId !== socket.id && otherRoom.code !== normalizedTarget) {
    if (otherRoom.phase === 'playing') {
      return { ok: false, error: 'Finish or leave your current match on your other device first.' };
    }
    const oldSocket = io.sockets.sockets.get(otherRoom.socketId);
    return { ok: true, lobbyToEvict: oldSocket };
  }

  return { ok: true };
}

function evictLobbySocketForSwitch(oldSocket: Socket | undefined): void {
  if (!oldSocket) return;
  oldSocket.emit('room:moved', {
    message: 'Moved to another tab or device.',
  });
  departCurrentRoom(oldSocket, { reason: 'switched' });
}

// Single exit path for room:leave, room:create, room:join, and direct:respond
function departCurrentRoom(socket: Socket, options?: { reason?: 'left' | 'switched' }): void {
  const seat = getSocketSeat(socket);
  if (!seat) {
    switchSocketToRoom(socket, null);
    return;
  }

  const { code, sessionId } = seat;
  setSocketSeat(socket, null);
  const outcome = roomManager.leaveRoom(code, sessionId);

  if (outcome.roomDeleted) {
    clearHostTransferTimer(code);
    clearRoomDisconnectTimers(code);
  }

  if (outcome.directEndedByName !== undefined) {
    io.to(code).emit('direct:ended', { byDisplayName: outcome.directEndedByName });
    const sockets = io.sockets.adapter.rooms.get(code);
    if (sockets) {
      for (const sid of sockets) {
        const s = io.sockets.sockets.get(sid);
        if (s) setSocketSeat(s, null);
      }
    }
    for (const remUid of outcome.remainingAuthUserIds ?? []) {
      presenceManager.clearUserRoomActivity(remUid, code);
      void broadcastPresenceToFriends(remUid);
    }
  } else if (!outcome.roomDeleted && outcome.room) {
    emitRoomState(code);
    if (outcome.matchFinishedByLeave && outcome.matchSeq !== undefined) {
      void recordMultiplayerMatchResults(
        outcome.room,
        outcome.matchSeq,
        outcome.matchDurationSeconds ?? 60,
        outcome.leftPlayerMeta
      );
    }
    if (outcome.room.technicalVictory) {
      // No notice popup and no stats/rewards on Technical Victory
    } else if (outcome.policyNote) {
      io.to(code).emit('room:notice', {
        message: outcome.hostTransferredToName
          ? `${outcome.policyNote} ${outcome.hostTransferredToName} is now host.`
          : outcome.policyNote,
      });
    } else if (outcome.matchEndedByLeave && outcome.leftPlayerName) {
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
    reconcileRoom(code);
  }

  const uid = presenceManager.getUserIdBySocket(socket.id);
  if (uid && options?.reason !== 'switched') {
    presenceManager.setSocketInGame(socket.id, false);
    void broadcastPresenceToFriends(uid);
  }
}

function evictStaleSocket(evictedSocketId: string | undefined, activeSocketId: string): void {
  if (!evictedSocketId || evictedSocketId === activeSocketId) return;
  const oldSocket = io.sockets.sockets.get(evictedSocketId);
  if (oldSocket) {
    oldSocket.emit('room:moved', {
      message: 'Match moved to another tab or device.',
    });
    setSocketSeat(oldSocket, null);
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

async function recordMultiplayerMatchResults(
  room: RoomState,
  matchSeq: number,
  durationSeconds: number,
  forfeitLeaverMeta?: { playerId: string; authUserId?: string; socketId: string; isGuest: boolean }
): Promise<void> {
  if (!isDBConnected()) return;
  if (!room.outcome || room.outcome.status === 'ongoing') return;
  if (!roomManager.markMatchRecorded(room.code, matchSeq)) return;

  const metas = roomManager.getPlayerMeta(room.code).map((m) => ({ ...m, isForfeitLeaver: false }));
  if (forfeitLeaverMeta && !metas.some((m) => m.playerId === forfeitLeaverMeta.playerId)) {
    metas.push({ ...forfeitLeaverMeta, isForfeitLeaver: true });
  }
  for (const m of metas) {
    if (m.isGuest || !m.authUserId) continue;
    try {
      const user = await UserModel.findById(m.authUserId);
      if (!user) continue;
      const won =
        !m.isForfeitLeaver &&
        room.outcome.status === 'won' &&
        room.outcome.winnerId === m.playerId;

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

      if (m.isForfeitLeaver) {
        await user.save();
        io.to(m.socketId).emit('profile:updated', { dailyStreakAwarded: null });
        continue;
      }

      const matchRubies =
        ECONOMY_REWARDS.MATCH_PLAYED + (won ? ECONOMY_REWARDS.MATCH_WON_BONUS : 0);
      await creditRubies(user, matchRubies, 'match_reward', undefined, {
        gameId: room.gameId,
        won,
        mode: 'multiplayer',
      });
      awardMatchXp(user, won, 'multiplayer');
      const streakResult = await claimDailyStreak(user, user.timezone);
      await awardBadgesAndNotify(user);
      await user.save();

      io.to(m.socketId).emit('profile:updated', {
        dailyStreakAwarded: streakResult.alreadyClaimed
          ? null
          : { current: streakResult.current, reward: streakResult.reward },
      });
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
    wrapSocketHandler('presence:set-activity', async (payload, ack) => {
      const userId = presenceManager.getUserIdBySocket(socket.id);
      if (!userId || !isRecord(payload)) {
        safeAck(ack, { ok: true });
        return;
      }
      const gameId = isNonEmptyString(payload.gameId, 60) ? payload.gameId : undefined;
      const inGame = Boolean(payload.inGame && gameId);
      if (inGame) {
        const busyElsewhere = presenceManager.isUserInGameOnOtherSocket(userId, socket.id);
        const existingRoom = roomManager.findRoomByAuthUserId(userId);
        const playingInOtherRoom =
          existingRoom && existingRoom.phase === 'playing' && existingRoom.socketId !== socket.id;
        if (busyElsewhere || playingInOtherRoom) {
          safeAck(ack, { ok: false, error: 'You are already playing on another tab or device.' });
          return;
        }
        // Cleanly leave any lobby on another tab/device before starting solo/pass-and-play
        if (existingRoom && existingRoom.phase === 'lobby' && existingRoom.socketId !== socket.id) {
          evictLobbySocketForSwitch(io.sockets.sockets.get(existingRoom.socketId));
        }
      }
      presenceManager.setSocketInGame(socket.id, inGame, gameId);
      if (inGame) {
        await cancelPendingInvitesForBusyUser(userId);
      }
      await broadcastPresenceToFriends(userId);
      safeAck(ack, { ok: true });
    })
  );

  socket.on(
    'direct:invite',
    wrapSocketHandler('direct:invite', async (payload, ack) => {
      if (!allowSocketAction(socket.id, 'direct:invite', 5, 30_000)) {
        safeAck(ack, { ok: false, error: 'Too many invites sent. Please wait a moment.' });
        return;
      }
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
      if (!getServerGame(gameId)) {
        safeAck(ack, { ok: false, error: `Unknown game "${gameId}".` });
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

      const { invite, replacedIds } = presenceManager.createInvite({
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

      if (replacedIds.length > 0) {
        io.to(`user:${toUserId}`).emit('direct:invite-cancelled', { inviteIds: replacedIds });
      }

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
    'direct:cancel',
    wrapSocketHandler('direct:cancel', (payload, ack) => {
      const fromUserId = presenceManager.getUserIdBySocket(socket.id);
      if (!fromUserId) {
        safeAck(ack, { ok: false, error: 'Sign in required.' });
        return;
      }
      const inviteId =
        isRecord(payload) && isNonEmptyString(payload.inviteId, 100) ? payload.inviteId : null;
      if (!inviteId) {
        safeAck(ack, { ok: false, error: 'Invalid inviteId.' });
        return;
      }
      const cancelled = presenceManager.cancelInviteBySender(inviteId, fromUserId);
      if (cancelled) {
        io.to(`user:${cancelled.toUserId}`).emit('direct:invite-cancelled', {
          inviteIds: [cancelled.inviteId],
        });
      }
      safeAck(ack, { ok: true });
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

      // Dismiss this invite on any other open tabs of the recipient
      io.to(`user:${toUserId}`).emit('direct:invite-cancelled', { inviteIds: [invite.inviteId] });

      if (!accept) {
        io.to(`user:${invite.fromUserId}`).emit('direct:invite-declined', {
          inviteId: invite.inviteId,
          byDisplayName: player.name,
        });
        safeAck(ack, { ok: true });
        return;
      }

      let fromSocket = io.sockets.sockets.get(invite.fromSocketId);
      if (!fromSocket || !fromSocket.connected) {
        const candidateIds = presenceManager.getUserSocketIds(invite.fromUserId);
        for (const sid of candidateIds) {
          const s = io.sockets.sockets.get(sid);
          if (s && s.connected) {
            fromSocket = s;
            break;
          }
        }
      }
      if (!fromSocket || !fromSocket.connected) {
        safeAck(ack, { ok: false, error: `${invite.fromDisplayName} is no longer connected.` });
        return;
      }

      const fromStatus = presenceManager.getStatus(invite.fromUserId);
      if (fromStatus.status === 'in_game') {
        safeAck(ack, { ok: false, error: `${invite.fromDisplayName} is already in another game.` });
        return;
      }

      // Validate game before leaving any previous rooms
      if (!getServerGame(invite.gameId)) {
        safeAck(ack, { ok: false, error: `Unknown game "${invite.gameId}".` });
        return;
      }

      // Check single-active-game rule for BOTH players before leaving any lobbies
      const fromGuard = checkSingleAccountAllowed(fromSocket, invite.fromUserId);
      if (!fromGuard.ok) {
        safeAck(ack, { ok: false, error: `${invite.fromDisplayName} is already in another game.` });
        return;
      }
      const toGuard = checkSingleAccountAllowed(socket, toUserId);
      if (!toGuard.ok) {
        safeAck(ack, toGuard);
        return;
      }

      // Cleanly depart any previous rooms using the unified exit path
      evictLobbySocketForSwitch(fromGuard.lobbyToEvict);
      evictLobbySocketForSwitch(toGuard.lobbyToEvict);
      departCurrentRoom(fromSocket, { reason: 'switched' });
      departCurrentRoom(socket, { reason: 'switched' });

      const created = roomManager.createRoom(
        invite.gameId,
        invite.fromPlayer,
        invite.fromSessionId,
        fromSocket.id,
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
        roomManager.closeRoom(created.room.code, invite.fromSessionId);
        safeAck(ack, joined);
        return;
      }

      setSocketSeat(fromSocket, {
        code: created.room.code,
        playerId: created.room.viewerId ?? created.room.hostId,
        sessionId: invite.fromSessionId,
      });
      setSocketSeat(socket, {
        code: created.room.code,
        playerId: joined.room.viewerId ?? '',
        sessionId,
      });

      // Auto-start immediately if the game supports 2 players
      const started = roomManager.startGame(created.room.code, invite.fromSessionId, {
        skipReadyCheck: true,
      });
      const finalRoom = started.ok ? started.room : joined.room;

      const recipients = roomManager.getRoomRecipients(finalRoom.code);
      const fromRecipient = recipients.find((r) => r.socketId === fromSocket!.id);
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
      reconcileRoom(finalRoom.code);
    })
  );

  socket.on(
    'room:create',
    wrapSocketHandler('room:create', (payload, ack) => {
      if (!allowSocketAction(socket.id, 'room:create', 5, 30_000)) {
        safeAck(ack, { ok: false, error: 'Too many rooms created. Please wait a moment.' });
        return;
      }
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
      if (!getServerGame(gameId)) {
        safeAck(ack, { ok: false, error: `Unknown game "${gameId}".` });
        return;
      }
      const authUserId = presenceManager.getUserIdBySocket(socket.id) ?? null;
      const guard = checkSingleAccountAllowed(socket, authUserId);
      if (!guard.ok) {
        safeAck(ack, guard);
        return;
      }
      evictLobbySocketForSwitch(guard.lobbyToEvict);
      departCurrentRoom(socket, { reason: 'switched' });
      const result = roomManager.createRoom(gameId, player, sessionId, socket.id, { authUserId });

      if (!result.ok) {
        safeAck(ack, result);
        return;
      }

      setSocketSeat(socket, {
        code: result.room.code,
        playerId: result.room.viewerId ?? result.room.hostId,
        sessionId,
      });
      safeAck(ack, result);
      emitRoomState(result.room.code);
      reconcileRoom(result.room.code);
    })
  );

  socket.on(
    'room:join',
    wrapSocketHandler('room:join', (payload, ack) => {
      if (!allowSocketAction(socket.id, 'room:join', 10, 30_000)) {
        safeAck(ack, { ok: false, error: 'Too many join attempts. Please wait a moment.' });
        return;
      }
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
      const normalized = code.trim().toUpperCase();
      const prevSeat = getSocketSeat(socket);
      const authUserId = presenceManager.getUserIdBySocket(socket.id) ?? null;
      const guard = checkSingleAccountAllowed(socket, authUserId, normalized);
      if (!guard.ok) {
        safeAck(ack, guard);
        return;
      }
      const result = roomManager.joinRoom(normalized, player, sessionId, socket.id, authUserId);

      if (!result.ok) {
        safeAck(ack, result);
        return;
      }

      // If switching from a different lobby on another tab/device, cleanly move it
      if (guard.lobbyToEvict && guard.lobbyToEvict.id !== result.evictedSocketId) {
        evictLobbySocketForSwitch(guard.lobbyToEvict);
      }

      // If switching from a different room, cleanly depart the old one first
      if (prevSeat && prevSeat.code !== result.room.code) {
        departCurrentRoom(socket, { reason: 'switched' });
      }

      evictStaleSocket(result.evictedSocketId, socket.id);
      setSocketSeat(socket, {
        code: result.room.code,
        playerId: result.room.viewerId ?? result.reconnectedPlayerId ?? '',
        sessionId,
      });
      safeAck(ack, result);
      emitRoomState(result.room.code);
      reconcileRoom(result.room.code);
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

      evictStaleSocket(result.evictedSocketId, socket.id);
      setSocketSeat(socket, {
        code: result.room.code,
        playerId: result.room.viewerId ?? result.reconnectedPlayerId ?? '',
        sessionId,
      });
      safeAck(ack, result);
      emitRoomState(result.room.code);
      reconcileRoom(result.room.code);
    })
  );

  socket.on(
    'room:ready',
    wrapSocketHandler('room:ready', (_payload, ack) => {
      const seat = getSocketSeat(socket);
      if (!seat) {
        safeAck(ack, { ok: false, error: 'You are not in a room.' });
        return;
      }
      const result = roomManager.toggleReady(seat.code, seat.sessionId);
      safeAck(ack, result);
      if (result.ok) {
        emitRoomState(result.room.code);
      }
    })
  );

  socket.on(
    'room:switch-game',
    wrapSocketHandler('room:switch-game', (payload, ack) => {
      const seat = getSocketSeat(socket);
      if (!seat) {
        safeAck(ack, { ok: false, error: 'You are not in a room.' });
        return;
      }
      const gameId = isRecord(payload) && isNonEmptyString(payload.gameId, 60) ? payload.gameId : null;
      if (!gameId) {
        safeAck(ack, { ok: false, error: 'Invalid gameId.' });
        return;
      }
      const result = roomManager.switchGame(seat.code, seat.sessionId, gameId);
      safeAck(ack, result);
      if (result.ok) {
        emitRoomState(result.room.code);
      }
    })
  );

  socket.on(
    'room:start',
    wrapSocketHandler('room:start', (_payload, ack) => {
      const seat = getSocketSeat(socket);
      if (!seat) {
        safeAck(ack, { ok: false, error: 'You are not in a room.' });
        return;
      }
      const result = roomManager.startGame(seat.code, seat.sessionId);
      safeAck(ack, result);
      if (result.ok) {
        emitRoomState(result.room.code);
        reconcileRoom(result.room.code);
      }
    })
  );

  socket.on(
    'room:move',
    wrapSocketHandler('room:move', (payload, ack) => {
      const seat = getSocketSeat(socket);
      if (!seat) {
        safeAck(ack, { ok: false, error: 'You are not in a room.' });
        return;
      }
      if (!isRecord(payload)) {
        safeAck(ack, { ok: false, error: 'Invalid move payload.' });
        return;
      }
      const result = roomManager.makeMove(seat.code, seat.sessionId, payload.move);
      safeAck(ack, result);
      if (result.ok) {
        emitRoomState(result.room.code);
        reconcileRoom(result.room.code);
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
    wrapSocketHandler('room:play-again', (_payload, ack) => {
      const seat = getSocketSeat(socket);
      if (!seat) {
        safeAck(ack, { ok: false, error: 'You are not in a room.' });
        return;
      }
      const result = roomManager.playAgain(seat.code, seat.sessionId);
      safeAck(ack, result);
      if (result.ok) {
        emitRoomState(result.room.code);
        if (result.started) {
          reconcileRoom(result.room.code);
        }
      }
    })
  );

  socket.on(
    'room:back-to-lobby',
    wrapSocketHandler('room:back-to-lobby', (_payload, ack) => {
      const seat = getSocketSeat(socket);
      if (!seat) {
        safeAck(ack, { ok: false, error: 'You are not in a room.' });
        return;
      }
      const result = roomManager.backToLobby(seat.code, seat.sessionId);
      safeAck(ack, result);
      if (result.ok) {
        emitRoomState(result.room.code);
        reconcileRoom(result.room.code);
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
    wrapSocketHandler('room:close', (_payload, ack) => {
      const seat = getSocketSeat(socket);
      if (!seat) {
        safeAck(ack, { ok: false, error: 'You are not in a room.' });
        return;
      }
      const code = seat.code;
      const result = roomManager.closeRoom(code, seat.sessionId);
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
      const sockets = io.sockets.adapter.rooms.get(code);
      if (sockets) {
        for (const sid of sockets) {
          const s = io.sockets.sockets.get(sid);
          if (s) setSocketSeat(s, null);
        }
      }
      setSocketSeat(socket, null);
      for (const uid of result.remainingAuthUserIds) {
        presenceManager.clearUserRoomActivity(uid, code);
        void broadcastPresenceToFriends(uid);
      }
    })
  );

  socket.on(
    'room:kick',
    wrapSocketHandler('room:kick', (payload, ack) => {
      const seat = getSocketSeat(socket);
      if (!seat) {
        safeAck(ack, { ok: false, error: 'You are not in a room.' });
        return;
      }
      const targetPlayerId =
        isRecord(payload) && isNonEmptyString(payload.targetPlayerId, 100)
          ? payload.targetPlayerId
          : null;
      if (!targetPlayerId) {
        safeAck(ack, { ok: false, error: 'Invalid targetPlayerId.' });
        return;
      }
      const code = seat.code;
      const result = roomManager.kickPlayer(code, seat.sessionId, targetPlayerId);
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
        setSocketSeat(kickedSocket, null);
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
      reconcileRoom(code);
    })
  );

  socket.on(
    'room:leave',
    wrapSocketHandler('room:leave', (_payload, ack) => {
      departCurrentRoom(socket, { reason: 'left' });
      safeAck(ack, { ok: true });
    })
  );

  socket.on('disconnect', () => {
    clearSocketRateLimits(socket.id);
    socketRoomMap.delete(socket.id);
    if (socket.data) delete socket.data.seat;
    const affectedRooms = roomManager.handleDisconnect(socket.id);
    for (const info of affectedRooms) {
      emitRoomState(info.code);
      reconcileRoom(info.code);
    }

    const res = presenceManager.unregisterSocket(socket.id);
    if (res) {
      if (res.wentOffline) {
        void cancelPendingInvitesForBusyUser(res.userId, 'offline');
        void broadcastPresenceToFriends(res.userId);
      } else if (res.wasInGame) {
        void broadcastPresenceToFriends(res.userId);
      }
    }
  });
});

// Auto-cleanup empty or stale rooms every 60 seconds
const cleanupTimer = setInterval(() => {
  const removed = roomManager.cleanupStaleRooms();
  for (const r of removed) {
    clearHostTransferTimer(r.code);
    clearRoomDisconnectTimers(r.code);
    io.to(r.code).emit('room:closed', { code: r.code, byName: 'Server (inactive)' });
    for (const sid of r.socketIds) {
      const s = io.sockets.sockets.get(sid);
      if (s) setSocketSeat(s, null);
    }
    for (const uid of r.authUserIds) {
      presenceManager.clearUserRoomActivity(uid, r.code);
      void broadcastPresenceToFriends(uid);
    }
  }
}, 60_000);
cleanupTimer.unref();

void connectDB();

httpServer.listen(PORT, () => {
  console.log(`LobbyLoop server listening on port ${PORT}`);
});
