import crypto from 'node:crypto';
import { getServerGame } from './games/registry.js';
import type {
  GameOutcome,
  GameSwitchNotice,
  PlayerInfo,
  PublicRoomPlayer,
  RoomPhase,
  RoomPlayer,
  RoomState,
} from './types.js';

const COUNTDOWN_GAMES = new Set(['2048', 'color-sort', 'whack-a-mole', 'maze', 'word-cross']);
const COUNTDOWN_MS = 2750;

interface InternalRoom {
  code: string;
  gameId: string;
  hostId: string;
  origin: 'code' | 'invite';
  isDirect?: boolean;
  directOpponentLeft?: boolean;
  directOpponentLeftName?: string;
  phase: RoomPhase;
  players: RoomPlayer[];
  gameState: unknown | null;
  outcome: GameOutcome | null;
  roundNumber: number;
  startingPlayerIndex: number;
  rematchVotes: string[];
  lastGameSwitch?: GameSwitchNotice;
  hostDisconnectDeadline: number | null;
  kickedSessionIds: Set<string>;
  kickedAuthUserIds: Set<string>;
  stateVersion: number;
  startedAt?: number;
  movesMade: number;
  matchSeq: number;
  recordedMatchSeq: number;
  createdAt: number;
  updatedAt: number;
  allDisconnectedAt: number | null;
}

export type RoomActionResult<T = RoomState> =
  | {
      ok: true;
      room: T;
      started?: boolean;
      justFinished?: boolean;
      matchSeq?: number;
      matchDurationSeconds?: number;
      wasPlaying?: boolean;
      endedByName?: string;
      evictedSocketId?: string;
      reconnectedPlayerId?: string;
    }
  | { ok: false; error: string };

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DISCONNECTED_TTL_MS = 5 * 60 * 1000; // 5 minutes
const IDLE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_ROOMS = 500;
export const HOST_DISCONNECT_TRANSFER_MS = 30_000; // 30 seconds
export const PLAYER_DISCONNECT_TIMEOUT_MS = 60_000; // 60 seconds

export interface RoomSnapshot {
  code: string;
  gameId: string;
  isDirect: boolean;
  phase: RoomPhase;
  hostId: string;
  hostDisconnectDeadline: number | null;
  players: Array<{
    id: string;
    name: string;
    sessionId: string;
    socketId: string;
    authUserId?: string;
    isGuest: boolean;
    connected: boolean;
  }>;
}

export interface StaleRoomRemoved {
  code: string;
  socketIds: string[];
  authUserIds: string[];
}

function generateSeatId(): string {
  return `p_${crypto.randomBytes(6).toString('hex')}`;
}

function sanitizePlayer(player: PlayerInfo): PlayerInfo {
  const rawName = typeof player?.name === 'string' ? player.name : 'Guest';
  const cleanName = (rawName || 'Guest').trim().slice(0, 20) || 'Guest';
  const cleanAvatar =
    typeof player?.avatarId === 'string' && player.avatarId.trim()
      ? player.avatarId.trim().slice(0, 40)
      : undefined;
  return {
    id: typeof player?.id === 'string' && player.id.trim() ? player.id.trim() : generateSeatId(),
    name: cleanName,
    isGuest: Boolean(player?.isGuest),
    ...(cleanAvatar ? { avatarId: cleanAvatar } : {}),
  };
}

function toPublicPlayer(player: RoomPlayer): PublicRoomPlayer {
  return {
    id: player.id,
    name: player.name,
    isGuest: player.isGuest,
    ...(player.avatarId ? { avatarId: player.avatarId } : {}),
    connected: player.connected,
    ready: player.ready,
    score: player.score,
    status: player.status ?? (player.connected ? 'active' : 'away'),
    disconnectDeadline: player.disconnectDeadline ?? null,
  };
}

function toRoomState(room: InternalRoom, viewerPlayerId?: string): RoomState {
  let projectedGameState = room.gameState;
  if (viewerPlayerId && room.gameState) {
    const game = getServerGame(room.gameId);
    if (game?.projectStateForPlayer) {
      projectedGameState = game.projectStateForPlayer(room.gameState, viewerPlayerId);
    }
  }

  return {
    code: room.code,
    gameId: room.gameId,
    hostId: room.hostId,
    ...(viewerPlayerId ? { viewerId: viewerPlayerId } : {}),
    origin: room.origin,
    isDirect: room.isDirect,
    directOpponentLeft: room.directOpponentLeft,
    directOpponentLeftName: room.directOpponentLeftName,
    phase: room.phase,
    players: room.players.map(toPublicPlayer),
    gameState: projectedGameState,
    outcome: room.outcome,
    roundNumber: room.roundNumber,
    startingPlayerIndex: room.startingPlayerIndex,
    rematchVotes: [...room.rematchVotes],
    lastGameSwitch: room.lastGameSwitch,
    hostDisconnectDeadline: room.hostDisconnectDeadline,
    stateVersion: room.stateVersion,
    startedAt: room.startedAt,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
}

export class RoomManager {
  private rooms = new Map<string, InternalRoom>();

  size(): number {
    return this.rooms.size;
  }

  getRoomRecipients(rawCode: string): Array<{ socketId: string; playerId: string; authUserId?: string; state: RoomState }> {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) return [];
    return room.players.map((p) => ({
      socketId: p.socketId,
      playerId: p.id,
      authUserId: p.authUserId,
      state: toRoomState(room, p.id),
    }));
  }

  getPlayerMeta(rawCode: string): Array<{ playerId: string; authUserId?: string; socketId: string; isGuest: boolean }> {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) return [];
    return room.players.map((p) => ({
      playerId: p.id,
      authUserId: p.authUserId,
      socketId: p.socketId,
      isGuest: p.isGuest,
    }));
  }

  findRoomByAuthUserId(authUserId: string): {
    code: string;
    phase: RoomPhase;
    socketId: string;
    sessionId: string;
    playerId: string;
  } | null {
    for (const room of this.rooms.values()) {
      const player = room.players.find((p) => !p.isGuest && p.authUserId === authUserId);
      if (player) {
        return {
          code: room.code,
          phase: room.phase,
          socketId: player.socketId,
          sessionId: player.sessionId,
          playerId: player.id,
        };
      }
    }
    return null;
  }

  getRoomSnapshot(rawCode: string): RoomSnapshot | null {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) return null;
    return {
      code: room.code,
      gameId: room.gameId,
      isDirect: Boolean(room.isDirect),
      phase: room.phase,
      hostId: room.hostId,
      hostDisconnectDeadline: room.hostDisconnectDeadline,
      players: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        sessionId: p.sessionId,
        socketId: p.socketId,
        authUserId: p.authUserId,
        isGuest: p.isGuest,
        connected: p.connected,
      })),
    };
  }

  getSeatBySession(rawCode: string, sessionId: string): { playerId: string; sessionId: string } | null {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) return null;
    const p = room.players.find((pl) => pl.sessionId === sessionId);
    if (!p) return null;
    return { playerId: p.id, sessionId: p.sessionId };
  }

  markMatchRecorded(rawCode: string, matchSeq: number): boolean {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) return false;
    if (room.recordedMatchSeq === matchSeq) return false;
    room.recordedMatchSeq = matchSeq;
    return true;
  }

  private generateCode(): string {
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    throw new Error('Unable to generate unique room code.');
  }

  private touch(room: InternalRoom): void {
    room.updatedAt = Date.now();
    room.stateVersion += 1;
    const anyConnected = room.players.some((p) => p.connected);
    room.allDisconnectedAt = anyConnected ? null : (room.allDisconnectedAt ?? Date.now());
  }

  private getOrderedPlayersForRound(room: InternalRoom): RoomPlayer[] {
    const startIdx = room.startingPlayerIndex % room.players.length;
    return [
      ...room.players.slice(startIdx),
      ...room.players.slice(0, startIdx),
    ];
  }

  private findExistingPlayer(
    room: InternalRoom,
    sessionId: string,
    authUserId?: string | null
  ): RoomPlayer | undefined {
    const bySession = room.players.find((p) => p.sessionId === sessionId);
    if (bySession) return bySession;
    if (authUserId) {
      return room.players.find((p) => !p.isGuest && p.authUserId === authUserId);
    }
    return undefined;
  }

  createRoom(
    gameId: string,
    rawPlayer: PlayerInfo,
    sessionId: string,
    socketId: string,
    options?: { isDirect?: boolean; authUserId?: string | null }
  ): RoomActionResult {
    if (this.rooms.size >= MAX_ROOMS) {
      return { ok: false, error: 'Server is at capacity. Please try again shortly.' };
    }

    const game = getServerGame(gameId);
    if (!game) {
      return { ok: false, error: `Unknown game "${gameId}".` };
    }

    const player = sanitizePlayer(rawPlayer);
    const seatId = generateSeatId();
    const code = this.generateCode();
    const now = Date.now();
    const authUserId = options?.authUserId ?? undefined;

    const room: InternalRoom = {
      code,
      gameId,
      hostId: seatId,
      origin: options?.isDirect ? 'invite' : 'code',
      isDirect: Boolean(options?.isDirect),
      directOpponentLeft: false,
      phase: 'lobby',
      players: [
        {
          ...player,
          id: seatId,
          sessionId,
          socketId,
          authUserId,
          connected: true,
          ready: true,
          score: 0,
        },
      ],
      gameState: null,
      outcome: null,
      roundNumber: 0,
      startingPlayerIndex: 0,
      rematchVotes: [],
      hostDisconnectDeadline: null,
      kickedSessionIds: new Set(),
      kickedAuthUserIds: new Set(),
      stateVersion: 1,
      movesMade: 0,
      matchSeq: 0,
      recordedMatchSeq: 0,
      createdAt: now,
      updatedAt: now,
      allDisconnectedAt: null,
    };

    this.rooms.set(code, room);
    return { ok: true, room: toRoomState(room, seatId) };
  }

  joinRoom(
    rawCode: string,
    rawPlayer: PlayerInfo,
    sessionId: string,
    socketId: string,
    authUserId?: string | null
  ): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: `Room "${code}" not found or has expired.` };
    }

    const player = sanitizePlayer(rawPlayer);
    const existing = this.findExistingPlayer(room, sessionId, authUserId);
    if (existing) {
      const evictedSocketId = existing.socketId !== socketId ? existing.socketId : undefined;
      existing.socketId = socketId;
      existing.sessionId = sessionId;
      existing.connected = true;
      existing.disconnectDeadline = null;
      existing.name = player.name;
      if (player.avatarId) existing.avatarId = player.avatarId;
      if (existing.id === room.hostId) {
        room.hostDisconnectDeadline = null;
      }
      this.touch(room);
      return {
        ok: true,
        room: toRoomState(room, existing.id),
        evictedSocketId,
        reconnectedPlayerId: existing.id,
      };
    }

    const game = getServerGame(room.gameId);
    if (!game) {
      return { ok: false, error: 'Room game configuration is invalid.' };
    }

    if (room.phase !== 'lobby') {
      return { ok: false, error: 'Game is already in progress.' };
    }

    if (room.kickedSessionIds.has(sessionId) || (authUserId && room.kickedAuthUserIds.has(authUserId))) {
      return { ok: false, error: 'You were removed from this room by the host.' };
    }

    if (room.players.length >= game.maxPlayers) {
      return { ok: false, error: 'Room is full.' };
    }

    const playerId = generateSeatId();

    room.players.push({
      ...player,
      id: playerId,
      sessionId,
      socketId,
      authUserId: authUserId ?? undefined,
      connected: true,
      ready: false,
      score: 0,
    });

    this.touch(room);
    return { ok: true, room: toRoomState(room, playerId) };
  }

  reconnectRoom(
    rawCode: string,
    sessionId: string,
    socketId: string,
    rawPlayer?: Partial<PlayerInfo>,
    authUserId?: string | null
  ): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: `Room "${code}" not found or has expired.` };
    }

    const existing = this.findExistingPlayer(room, sessionId, authUserId);
    if (!existing) {
      return { ok: false, error: 'Your session is not part of this room.' };
    }

    const evictedSocketId = existing.socketId !== socketId ? existing.socketId : undefined;
    existing.socketId = socketId;
    existing.sessionId = sessionId;
    existing.connected = true;
    existing.disconnectDeadline = null;
    if (rawPlayer?.name) {
      existing.name = rawPlayer.name.trim().slice(0, 20) || existing.name;
    }
    if (rawPlayer?.avatarId) {
      existing.avatarId = rawPlayer.avatarId.trim().slice(0, 40) || existing.avatarId;
    }
    if (existing.id === room.hostId) {
      room.hostDisconnectDeadline = null;
    }

    this.touch(room);
    return {
      ok: true,
      room: toRoomState(room, existing.id),
      evictedSocketId,
      reconnectedPlayerId: existing.id,
    };
  }

  toggleReady(rawCode: string, sessionId: string): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'Room not found.' };
    if (room.phase !== 'lobby') {
      return { ok: false, error: 'Can only toggle ready in the lobby.' };
    }
    const player = room.players.find((p) => p.sessionId === sessionId);
    if (!player) return { ok: false, error: 'Player not found in room.' };
    if (player.id === room.hostId) {
      player.ready = true;
    } else {
      player.ready = !player.ready;
    }
    this.touch(room);
    return { ok: true, room: toRoomState(room, player.id) };
  }

  switchGame(rawCode: string, sessionId: string, gameId: string): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Room not found.' };
    }

    const requester = room.players.find((p) => p.sessionId === sessionId);
    if (!requester || requester.id !== room.hostId) {
      return { ok: false, error: 'Only the room host can switch games.' };
    }

    if (room.phase !== 'lobby') {
      return { ok: false, error: 'Return to lobby before switching games.' };
    }

    const game = getServerGame(gameId);
    if (!game) {
      return { ok: false, error: `Unknown game "${gameId}".` };
    }

    if (room.players.length > game.maxPlayers) {
      return {
        ok: false,
        error: `${game.name} supports up to ${game.maxPlayers} players.`,
      };
    }

    room.gameId = gameId;
    room.roundNumber = 0;
    room.startingPlayerIndex = 0;
    room.rematchVotes = [];
    room.lastGameSwitch = {
      gameId,
      byName: requester.name,
      at: Date.now(),
    };
    for (const p of room.players) {
      p.score = 0;
      p.ready = p.id === room.hostId;
    }
    this.touch(room);
    return { ok: true, room: toRoomState(room, requester.id) };
  }

  startGame(
    rawCode: string,
    sessionId: string,
    options?: { skipReadyCheck?: boolean }
  ): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Room not found.' };
    }

    const requester = room.players.find((p) => p.sessionId === sessionId);
    if (!requester || requester.id !== room.hostId) {
      return { ok: false, error: 'Only the host can start the game.' };
    }

    const game = getServerGame(room.gameId);
    if (!game) {
      return { ok: false, error: 'Game module not found.' };
    }

    if (room.players.length < game.minPlayers) {
      return { ok: false, error: `Need at least ${game.minPlayers} players to start.` };
    }

    if (!options?.skipReadyCheck) {
      const disconnected = room.players.filter((p) => !p.connected);
      if (disconnected.length > 0) {
        return {
          ok: false,
          error: `Waiting for ${disconnected.map((p) => p.name).join(', ')} to reconnect (or remove them from the lobby).`,
        };
      }
      const notReady = room.players.filter((p) => p.id !== room.hostId && !p.ready);
      if (notReady.length > 0) {
        return {
          ok: false,
          error: `Waiting for ${notReady.map((p) => p.name).join(', ')} to ready up.`,
        };
      }
    }

    const ordered = this.getOrderedPlayersForRound(room);
    const initialState = game.createInitialState(ordered);
    room.gameState = initialState;
    room.outcome = { status: 'ongoing' };
    room.phase = 'playing';
    room.rematchVotes = [];
    room.directOpponentLeft = false;
    room.directOpponentLeftName = undefined;
    room.startedAt = Date.now();
    room.movesMade = 0;
    room.matchSeq += 1;
    room.roundNumber = room.roundNumber === 0 ? 1 : room.roundNumber;
    this.touch(room);

    return { ok: true, room: toRoomState(room, requester.id), started: true };
  }

  makeMove(rawCode: string, sessionId: string, move: unknown): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Room not found.' };
    }

    const game = getServerGame(room.gameId);
    if (!game) {
      return { ok: false, error: 'Game module not found.' };
    }

    if (room.phase !== 'playing' || !room.gameState) {
      return { ok: false, error: 'Game is not currently active.' };
    }

    const player = room.players.find((p) => p.sessionId === sessionId);
    if (!player) {
      return { ok: false, error: 'Player not found in room.' };
    }

    if (
      room.startedAt &&
      COUNTDOWN_GAMES.has(room.gameId) &&
      Date.now() - room.startedAt < COUNTDOWN_MS - 150
    ) {
      return { ok: false, error: 'Game is starting…' };
    }

    const result = game.applyMove(room.gameState, player.id, move);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    room.gameState = result.state;
    room.movesMade += 1;
    const outcome = game.evaluateOutcome(result.state);
    room.outcome = outcome;
    let justFinished = false;
    let matchDurationSeconds: number | undefined;

    if (outcome.status === 'won') {
      room.phase = 'finished';
      room.rematchVotes = [];
      for (const p of room.players) p.disconnectDeadline = null;
      const winner = room.players.find((p) => p.id === outcome.winnerId);
      if (winner) {
        winner.score += 1;
      }
      justFinished = true;
      matchDurationSeconds = room.startedAt
        ? Math.max(1, Math.min(3600, Math.round((Date.now() - room.startedAt) / 1000)))
        : 60;
    } else if (outcome.status === 'draw') {
      room.phase = 'finished';
      room.rematchVotes = [];
      for (const p of room.players) p.disconnectDeadline = null;
      justFinished = true;
      matchDurationSeconds = room.startedAt
        ? Math.max(1, Math.min(3600, Math.round((Date.now() - room.startedAt) / 1000)))
        : 60;
    }

    this.touch(room);
    return {
      ok: true,
      room: toRoomState(room, player.id),
      justFinished,
      ...(justFinished ? { matchSeq: room.matchSeq } : {}),
      matchDurationSeconds,
    };
  }

  playAgain(rawCode: string, sessionId: string): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Room not found.' };
    }

    if (room.phase !== 'finished') {
      return { ok: false, error: 'Finish the current match before starting a rematch.' };
    }

    if (room.directOpponentLeft) {
      return { ok: false, error: 'Your opponent has already left the match.' };
    }

    const player = room.players.find((p) => p.sessionId === sessionId);
    if (!player) {
      return { ok: false, error: 'Player not found in room.' };
    }

    const game = getServerGame(room.gameId);
    if (!game) {
      return { ok: false, error: 'Game module not found.' };
    }

    if (room.players.length < game.minPlayers) {
      return { ok: false, error: 'Waiting for another player to join.' };
    }

    const disconnected = room.players.filter((p) => !p.connected);
    if (disconnected.length > 0) {
      return {
        ok: false,
        error: `Waiting for ${disconnected.map((p) => p.name).join(', ')} to reconnect before starting a rematch.`,
      };
    }

    // Toggle/add rematch vote
    if (room.rematchVotes.includes(player.id)) {
      room.rematchVotes = room.rematchVotes.filter((id) => id !== player.id);
      this.touch(room);
      return { ok: true, room: toRoomState(room, player.id), started: false };
    }

    room.rematchVotes.push(player.id);

    const everyoneVoted = room.players.every((p) => room.rematchVotes.includes(p.id));

    if (!everyoneVoted) {
      this.touch(room);
      return { ok: true, room: toRoomState(room, player.id), started: false };
    }

    room.startingPlayerIndex = (room.startingPlayerIndex + 1) % room.players.length;
    const ordered = this.getOrderedPlayersForRound(room);
    const initialState = game.createInitialState(ordered);
    room.gameState = initialState;
    room.outcome = { status: 'ongoing' };
    room.phase = 'playing';
    room.rematchVotes = [];
    room.startedAt = Date.now();
    room.movesMade = 0;
    room.matchSeq += 1;
    room.roundNumber += 1;
    this.touch(room);

    return { ok: true, room: toRoomState(room, player.id), started: true };
  }

  backToLobby(rawCode: string, sessionId: string): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Room not found.' };
    }

    const player = room.players.find((p) => p.sessionId === sessionId);
    if (!player) {
      return { ok: false, error: 'Player not found in room.' };
    }

    if (player.id !== room.hostId) {
      return { ok: false, error: 'Only the host can return everyone to the lobby.' };
    }

    if (room.isDirect) {
      return { ok: false, error: 'Direct matches do not have a lobby.' };
    }

    const wasPlaying = room.phase === 'playing';
    room.phase = 'lobby';
    room.gameState = null;
    room.outcome = null;
    room.rematchVotes = [];
    room.startedAt = undefined;
    for (const p of room.players) {
      p.ready = p.id === room.hostId;
      p.disconnectDeadline = null;
    }
    this.touch(room);

    return {
      ok: true,
      room: toRoomState(room, player.id),
      wasPlaying,
      endedByName: player.name,
    };
  }

  closeRoom(
    rawCode: string,
    hostSessionId: string
  ):
    | { ok: true; hostName: string; remainingAuthUserIds: string[] }
    | { ok: false; error: string } {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Room not found.' };
    }
    if (room.phase !== 'lobby') {
      return { ok: false, error: 'End the current match before closing the room.' };
    }
    const requester = room.players.find((p) => p.sessionId === hostSessionId);
    if (!requester || requester.id !== room.hostId) {
      return { ok: false, error: 'Only the host can close the room.' };
    }

    const remainingAuthUserIds = room.players
      .filter((p) => !p.isGuest && p.authUserId)
      .map((p) => p.authUserId!);
    this.rooms.delete(code);

    return {
      ok: true,
      hostName: requester.name,
      remainingAuthUserIds,
    };
  }

  kickPlayer(
    rawCode: string,
    hostSessionId: string,
    targetPlayerId: string
  ):
    | {
        ok: true;
        room: RoomState;
        kickedSocketId: string;
        kickedPlayerName: string;
        kickedAuthUserId?: string;
        hostName: string;
      }
    | { ok: false; error: string } {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Room not found.' };
    }
    if (room.phase !== 'lobby') {
      return { ok: false, error: 'Players can only be removed in the lobby.' };
    }
    const requester = room.players.find((p) => p.sessionId === hostSessionId);
    if (!requester || requester.id !== room.hostId) {
      return { ok: false, error: 'Only the host can remove players.' };
    }
    const target = room.players.find((p) => p.id === targetPlayerId);
    if (!target) {
      return { ok: false, error: 'Player is not in this room.' };
    }
    if (target.id === room.hostId) {
      return { ok: false, error: 'Host cannot remove themselves.' };
    }

    room.players = room.players.filter((p) => p.id !== targetPlayerId);
    room.rematchVotes = room.rematchVotes.filter((id) => id !== targetPlayerId);
    room.kickedSessionIds.add(target.sessionId);
    if (!target.isGuest && target.authUserId) {
      room.kickedAuthUserIds.add(target.authUserId);
    }
    this.touch(room);

    return {
      ok: true,
      room: toRoomState(room),
      kickedSocketId: target.socketId,
      kickedPlayerName: target.name,
      kickedAuthUserId: !target.isGuest ? target.authUserId : undefined,
      hostName: requester.name,
    };
  }

  leaveRoom(
    rawCode: string,
    sessionId: string
  ): {
    roomDeleted: boolean;
    room?: RoomState;
    directEndedByName?: string;
    directFinishedLeft?: boolean;
    remainingPlayers?: PublicRoomPlayer[];
    remainingAuthUserIds?: string[];
    leftPlayerName?: string;
    matchEndedByLeave?: boolean;
    matchFinishedByLeave?: boolean;
    matchSeq?: number;
    matchDurationSeconds?: number;
    leftPlayerMeta?: { playerId: string; authUserId?: string; socketId: string; isGuest: boolean };
    hostTransferredToName?: string;
    policyNote?: string;
  } {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { roomDeleted: true };
    }

    const leaving = room.players.find((p) => p.sessionId === sessionId);
    if (!leaving) {
      return { roomDeleted: false, room: toRoomState(room) };
    }
    const leftPlayerMeta = {
      playerId: leaving.id,
      authUserId: leaving.authUserId,
      socketId: leaving.socketId,
      isGuest: leaving.isGuest,
    };

    if (room.isDirect) {
      // If match already finished, let the remaining player stay on the scoreboard!
      if (room.phase === 'finished') {
        room.players = room.players.filter((p) => p.sessionId !== sessionId);
        room.rematchVotes = [];
        if (room.players.length === 0) {
          this.rooms.delete(code);
          return { roomDeleted: true };
        }
        room.directOpponentLeft = true;
        room.directOpponentLeftName = leaving.name;
        this.touch(room);
        return {
          roomDeleted: false,
          directFinishedLeft: true,
          room: toRoomState(room, room.players[0].id),
        };
      }

      const remaining = room.players.filter((p) => p.sessionId !== sessionId);
      if (room.phase === 'playing' && room.movesMade >= 2 && remaining.length >= 1) {
        const winner = remaining[0];
        winner.score += 1;
        room.players = remaining;
        room.outcome = { status: 'won', winnerId: winner.id };
        room.phase = 'finished';
        room.rematchVotes = [];
        room.directOpponentLeft = true;
        room.directOpponentLeftName = leaving.name;
        for (const p of room.players) p.disconnectDeadline = null;
        const matchDurationSeconds = room.startedAt
          ? Math.max(1, Math.min(3600, Math.round((Date.now() - room.startedAt) / 1000)))
          : 60;
        this.touch(room);
        return {
          roomDeleted: false,
          directFinishedLeft: true,
          matchFinishedByLeave: true,
          matchSeq: room.matchSeq,
          matchDurationSeconds,
          leftPlayerMeta,
          leftPlayerName: leaving.name,
          policyNote: `${leaving.name} left — ${winner.name} wins by forfeit!`,
          room: toRoomState(room, winner.id),
        };
      }

      const remainingPlayers = remaining.map(toPublicPlayer);
      const remainingAuthUserIds = remaining
        .filter((p) => !p.isGuest && p.authUserId)
        .map((p) => p.authUserId!);
      this.rooms.delete(code);
      return {
        roomDeleted: true,
        directEndedByName: leaving.name,
        remainingPlayers,
        remainingAuthUserIds,
      };
    }

    room.players = room.players.filter((p) => p.sessionId !== sessionId);
    room.rematchVotes = room.rematchVotes.filter((id) => id !== leaving.id);
    if (room.players.length === 0) {
      this.rooms.delete(code);
      return { roomDeleted: true };
    }

    let hostTransferredToName: string | undefined;
    if (!room.players.some((p) => p.id === room.hostId)) {
      const nextHost = room.players.find((p) => p.connected) ?? room.players[0];
      room.hostId = nextHost.id;
      nextHost.ready = true;
      const hasConnectedOther = room.players.some((p) => p.connected && p.id !== nextHost.id);
      room.hostDisconnectDeadline =
        nextHost.connected || !hasConnectedOther
          ? null
          : Date.now() + HOST_DISCONNECT_TRANSFER_MS;
      hostTransferredToName = nextHost.name;
    }

    let matchEndedByLeave = false;
    let matchFinishedByLeave = false;
    let policyNote: string | undefined;
    let matchDurationSeconds: number | undefined;
    if (room.phase !== 'lobby') {
      const game = getServerGame(room.gameId);
      const policy = game?.disconnectPolicy ?? 'forfeit';

      if (room.phase === 'playing' && game && room.gameState) {
        if (policy === 'continue' && room.players.length >= 1) {
          // Race games: remove leaver from state and re-check completion so nobody gets softlocked
          if (game.removePlayer) {
            room.gameState = game.removePlayer(room.gameState, leaving.id);
          }
          const nextOutcome = game.evaluateOutcome(room.gameState);
          if (nextOutcome.status === 'won' || nextOutcome.status === 'draw') {
            room.outcome = nextOutcome;
            room.phase = 'finished';
            room.rematchVotes = [];
            for (const p of room.players) p.disconnectDeadline = null;
            matchFinishedByLeave = true;
            matchDurationSeconds = room.startedAt
              ? Math.max(1, Math.min(3600, Math.round((Date.now() - room.startedAt) / 1000)))
              : 60;
            if (nextOutcome.status === 'won') {
              const winner = room.players.find((p) => p.id === nextOutcome.winnerId);
              if (winner) winner.score += 1;
              policyNote = `${leaving.name} left — ${winner?.name ?? 'Player'} wins!`;
            } else {
              policyNote = `${leaving.name} left — match ended in a draw.`;
            }
          } else {
            policyNote = `${leaving.name} left — match continues.`;
          }
        } else if (policy === 'eliminate' && room.players.length >= 2 && game.removePlayer) {
          room.gameState = game.removePlayer(room.gameState, leaving.id);
          const nextOutcome = game.evaluateOutcome(room.gameState);
          if (nextOutcome.status === 'won' || nextOutcome.status === 'draw') {
            room.outcome = nextOutcome;
            room.phase = 'finished';
            room.rematchVotes = [];
            for (const p of room.players) p.disconnectDeadline = null;
            matchFinishedByLeave = true;
            matchDurationSeconds = room.startedAt
              ? Math.max(1, Math.min(3600, Math.round((Date.now() - room.startedAt) / 1000)))
              : 60;
            if (nextOutcome.status === 'won') {
              const winner = room.players.find((p) => p.id === nextOutcome.winnerId);
              if (winner) winner.score += 1;
              policyNote = `${leaving.name} left — ${winner?.name ?? 'Player'} wins!`;
            } else {
              policyNote = `${leaving.name} left — match ended in a draw.`;
            }
          } else {
            policyNote = `${leaving.name} left — removed from turn order.`;
          }
        } else if (room.movesMade >= 2 && room.players.length >= 1 && (policy === 'forfeit' || policy === 'eliminate')) {
          const winner = room.players[0];
          winner.score += 1;
          room.outcome = { status: 'won', winnerId: winner.id };
          room.phase = 'finished';
          room.rematchVotes = [];
          for (const p of room.players) p.disconnectDeadline = null;
          matchFinishedByLeave = true;
          matchDurationSeconds = room.startedAt
            ? Math.max(1, Math.min(3600, Math.round((Date.now() - room.startedAt) / 1000)))
            : 60;
          policyNote = `${leaving.name} left — ${winner.name} wins by forfeit!`;
        } else {
          matchEndedByLeave = true;
          room.phase = 'lobby';
          room.gameState = null;
          room.outcome = null;
          room.rematchVotes = [];
          room.startedAt = undefined;
          room.movesMade = 0;
          for (const p of room.players) {
            p.ready = p.id === room.hostId;
            p.disconnectDeadline = null;
          }
        }
      } else if (!game || room.players.length < game.minPlayers || room.phase === 'playing') {
        matchEndedByLeave = room.phase === 'playing';
        room.phase = 'lobby';
        room.gameState = null;
        room.outcome = null;
        room.rematchVotes = [];
        room.startedAt = undefined;
        room.movesMade = 0;
        for (const p of room.players) {
          p.ready = p.id === room.hostId;
          p.disconnectDeadline = null;
        }
      }
    }

    this.touch(room);
    return {
      roomDeleted: false,
      room: toRoomState(room),
      leftPlayerName: leaving.name,
      matchEndedByLeave,
      ...(matchFinishedByLeave
        ? { matchFinishedByLeave: true, matchSeq: room.matchSeq, matchDurationSeconds, leftPlayerMeta }
        : {}),
      hostTransferredToName,
      ...(policyNote ? { policyNote } : {}),
    };
  }

  handleDisconnect(socketId: string): Array<{
    code: string;
    hostDisconnected: boolean;
    playerDisconnectedInMatch: boolean;
    disconnectedPlayerId: string;
  }> {
    const affected: Array<{
      code: string;
      hostDisconnected: boolean;
      playerDisconnectedInMatch: boolean;
      disconnectedPlayerId: string;
    }> = [];
    for (const room of this.rooms.values()) {
      const player = room.players.find((p) => p.socketId === socketId);
      if (player) {
        player.connected = false;
        room.rematchVotes = room.rematchVotes.filter((id) => id !== player.id);
        let hostDisconnected = false;
        if (
          !room.isDirect &&
          player.id === room.hostId
        ) {
          const hasConnectedOther = room.players.some((p) => p.connected && p.id !== player.id);
          if (hasConnectedOther) {
            room.hostDisconnectDeadline = Date.now() + HOST_DISCONNECT_TRANSFER_MS;
            hostDisconnected = true;
          } else {
            room.hostDisconnectDeadline = null;
          }
        }
        const playerDisconnectedInMatch = room.phase === 'playing';
        player.disconnectDeadline = playerDisconnectedInMatch
          ? Date.now() + PLAYER_DISCONNECT_TIMEOUT_MS
          : null;
        this.touch(room);
        affected.push({
          code: room.code,
          hostDisconnected,
          playerDisconnectedInMatch,
          disconnectedPlayerId: player.id,
        });
      }
    }
    return affected;
  }

  handlePlayerDisconnectTimeout(rawCode: string, playerId: string) {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'playing') return null;
    const player = room.players.find((p) => p.id === playerId);
    if (!player || player.connected) return null;
    return this.leaveRoom(code, player.sessionId);
  }

  tryAutoTransferHost(rawCode: string): { transferred: boolean; newHostName?: string } {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room || room.isDirect) {
      return { transferred: false };
    }
    const host = room.players.find((p) => p.id === room.hostId);
    if (host?.connected) {
      room.hostDisconnectDeadline = null;
      return { transferred: false };
    }
    const nextHost = room.players.find((p) => p.connected);
    if (!nextHost) {
      room.hostDisconnectDeadline = null;
      return { transferred: false };
    }
    room.hostId = nextHost.id;
    nextHost.ready = true;
    room.hostDisconnectDeadline = null;
    this.touch(room);
    return { transferred: true, newHostName: nextHost.name };
  }

  cleanupStaleRooms(): StaleRoomRemoved[] {
    const now = Date.now();
    const removed: StaleRoomRemoved[] = [];

    for (const [code, room] of this.rooms.entries()) {
      const isEmpty = room.players.length === 0;
      const allDisconnectedTooLong =
        room.allDisconnectedAt !== null && now - room.allDisconnectedAt > DISCONNECTED_TTL_MS;
      const idleTooLong = now - room.updatedAt > IDLE_TTL_MS;

      if (isEmpty || allDisconnectedTooLong || idleTooLong) {
        removed.push({
          code,
          socketIds: room.players.filter((p) => p.connected).map((p) => p.socketId),
          authUserIds: room.players
            .filter((p) => !p.isGuest && p.authUserId)
            .map((p) => p.authUserId!),
        });
        this.rooms.delete(code);
      }
    }

    return removed;
  }
}
