import { getServerGame } from './games/registry.js';
import type { GameOutcome, PlayerInfo, PublicRoomPlayer, RoomPhase, RoomPlayer, RoomState } from './types.js';

interface InternalRoom {
  code: string;
  gameId: string;
  hostId: string;
  isDirect?: boolean;
  phase: RoomPhase;
  players: RoomPlayer[];
  gameState: unknown | null;
  outcome: GameOutcome | null;
  roundNumber: number;
  startingPlayerIndex: number;
  createdAt: number;
  updatedAt: number;
  allDisconnectedAt: number | null;
}

export type RoomActionResult<T = RoomState> =
  | { ok: true; room: T }
  | { ok: false; error: string };

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DISCONNECTED_TTL_MS = 5 * 60 * 1000; // 5 minutes
const IDLE_TTL_MS = 30 * 60 * 1000; // 30 minutes

function sanitizePlayer(player: PlayerInfo): PlayerInfo {
  const cleanName = (player.name || 'Guest').trim().slice(0, 20) || 'Guest';
  return {
    id: player.id,
    name: cleanName,
    isGuest: Boolean(player.isGuest),
  };
}

function toPublicPlayer(player: RoomPlayer): PublicRoomPlayer {
  return {
    id: player.id,
    name: player.name,
    isGuest: player.isGuest,
    connected: player.connected,
    score: player.score,
  };
}

function toRoomState(room: InternalRoom): RoomState {
  return {
    code: room.code,
    gameId: room.gameId,
    hostId: room.hostId,
    isDirect: room.isDirect,
    phase: room.phase,
    players: room.players.map(toPublicPlayer),
    gameState: room.gameState,
    outcome: room.outcome,
    roundNumber: room.roundNumber,
    startingPlayerIndex: room.startingPlayerIndex,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
}

export class RoomManager {
  private rooms = new Map<string, InternalRoom>();

  size(): number {
    return this.rooms.size;
  }

  private generateCode(): string {
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    throw new Error('Unable to generate unique room code.');
  }

  private touch(room: InternalRoom): void {
    room.updatedAt = Date.now();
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

  createRoom(
    gameId: string,
    rawPlayer: PlayerInfo,
    sessionId: string,
    socketId: string,
    options?: { isDirect?: boolean }
  ): RoomActionResult {
    const game = getServerGame(gameId);
    if (!game) {
      return { ok: false, error: `Unknown game "${gameId}".` };
    }

    const player = sanitizePlayer(rawPlayer);
    const code = this.generateCode();
    const now = Date.now();

    const room: InternalRoom = {
      code,
      gameId,
      hostId: player.id,
      isDirect: Boolean(options?.isDirect),
      phase: 'lobby',
      players: [
        {
          ...player,
          sessionId,
          socketId,
          connected: true,
          score: 0,
        },
      ],
      gameState: null,
      outcome: null,
      roundNumber: 0,
      startingPlayerIndex: 0,
      createdAt: now,
      updatedAt: now,
      allDisconnectedAt: null,
    };

    this.rooms.set(code, room);
    return { ok: true, room: toRoomState(room) };
  }

  joinRoom(
    rawCode: string,
    rawPlayer: PlayerInfo,
    sessionId: string,
    socketId: string
  ): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: `Room "${code}" not found or has expired.` };
    }

    const player = sanitizePlayer(rawPlayer);
    const existingBySession = room.players.find((p) => p.sessionId === sessionId);
    if (existingBySession) {
      existingBySession.socketId = socketId;
      existingBySession.connected = true;
      existingBySession.name = player.name;
      this.touch(room);
      return { ok: true, room: toRoomState(room) };
    }

    const game = getServerGame(room.gameId);
    if (!game) {
      return { ok: false, error: 'Room game configuration is invalid.' };
    }

    if (room.phase !== 'lobby') {
      return { ok: false, error: 'Game is already in progress.' };
    }

    if (room.players.length >= game.maxPlayers) {
      return { ok: false, error: 'Room is full.' };
    }

    // Ensure unique player id inside the room even if two tabs share localStorage
    let playerId = player.id;
    if (room.players.some((p) => p.id === playerId)) {
      playerId = `${player.id}-${sessionId.slice(0, 4)}`;
    }

    room.players.push({
      ...player,
      id: playerId,
      sessionId,
      socketId,
      connected: true,
      score: 0,
    });

    this.touch(room);
    return { ok: true, room: toRoomState(room) };
  }

  reconnectRoom(
    rawCode: string,
    sessionId: string,
    socketId: string,
    rawPlayer?: Partial<PlayerInfo>
  ): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: `Room "${code}" not found or has expired.` };
    }

    const existing = room.players.find((p) => p.sessionId === sessionId);
    if (!existing) {
      return { ok: false, error: 'Your session is not part of this room.' };
    }

    existing.socketId = socketId;
    existing.connected = true;
    if (rawPlayer?.name) {
      existing.name = rawPlayer.name.trim().slice(0, 20) || existing.name;
    }

    this.touch(room);
    return { ok: true, room: toRoomState(room) };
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
    for (const p of room.players) {
      p.score = 0;
    }
    this.touch(room);
    return { ok: true, room: toRoomState(room) };
  }

  startGame(rawCode: string, sessionId: string): RoomActionResult {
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

    const ordered = this.getOrderedPlayersForRound(room);
    room.gameState = game.createInitialState(ordered);
    room.outcome = { status: 'ongoing' };
    room.phase = 'playing';
    room.roundNumber = room.roundNumber === 0 ? 1 : room.roundNumber;
    this.touch(room);

    return { ok: true, room: toRoomState(room) };
  }

  makeMove(rawCode: string, sessionId: string, move: unknown): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Room not found.' };
    }

    const moveType = (move as { type?: string } | null)?.type;
    const isEscapePostGameReset =
      room.gameId === 'escape-room' &&
      room.phase === 'finished' &&
      (moveType === 'back_to_selector' || moveType === 'play_again');

    if ((room.phase !== 'playing' && !isEscapePostGameReset) || !room.gameState) {
      return { ok: false, error: 'Game is not currently active.' };
    }

    const player = room.players.find((p) => p.sessionId === sessionId);
    if (!player) {
      return { ok: false, error: 'Player not found in room.' };
    }

    const game = getServerGame(room.gameId);
    if (!game) {
      return { ok: false, error: 'Game module not found.' };
    }

    const result = game.applyMove(room.gameState, player.id, move);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    room.gameState = result.state;
    const outcome = game.evaluateOutcome(result.state);
    room.outcome = outcome;

    if (outcome.status === 'won') {
      room.phase = 'finished';
      const winner = room.players.find((p) => p.id === outcome.winnerId);
      if (winner) {
        winner.score += 1;
      }
    } else if (outcome.status === 'draw') {
      room.phase = 'finished';
    } else if (isEscapePostGameReset) {
      room.phase = 'playing';
      if (moveType === 'play_again') {
        room.roundNumber += 1;
      }
    }

    this.touch(room);
    return { ok: true, room: toRoomState(room) };
  }

  playAgain(rawCode: string, sessionId: string): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Room not found.' };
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

    room.startingPlayerIndex = (room.startingPlayerIndex + 1) % room.players.length;
    const ordered = this.getOrderedPlayersForRound(room);
    room.gameState = game.createInitialState(ordered);
    room.outcome = { status: 'ongoing' };
    room.phase = 'playing';
    room.roundNumber += 1;
    this.touch(room);

    return { ok: true, room: toRoomState(room) };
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

    room.phase = 'lobby';
    room.gameState = null;
    room.outcome = null;
    this.touch(room);

    return { ok: true, room: toRoomState(room) };
  }

  leaveRoom(
    rawCode: string,
    sessionId: string
  ): {
    roomDeleted: boolean;
    room?: RoomState;
    directEndedByName?: string;
    remainingPlayers?: PublicRoomPlayer[];
  } {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { roomDeleted: true };
    }

    const leaving = room.players.find((p) => p.sessionId === sessionId);

    if (room.isDirect) {
      const remainingPlayers = room.players
        .filter((p) => p.sessionId !== sessionId)
        .map(toPublicPlayer);
      this.rooms.delete(code);
      return {
        roomDeleted: true,
        directEndedByName: leaving?.name,
        remainingPlayers,
      };
    }

    room.players = room.players.filter((p) => p.sessionId !== sessionId);
    if (room.players.length === 0) {
      this.rooms.delete(code);
      return { roomDeleted: true };
    }

    if (!room.players.some((p) => p.id === room.hostId)) {
      room.hostId = room.players[0].id;
    }

    if (room.phase !== 'lobby') {
      room.phase = 'lobby';
      room.gameState = null;
      room.outcome = null;
    }

    this.touch(room);
    return { roomDeleted: false, room: toRoomState(room) };
  }

  handleDisconnect(socketId: string): RoomState[] {
    const affected: RoomState[] = [];
    for (const room of this.rooms.values()) {
      const player = room.players.find((p) => p.socketId === socketId);
      if (player) {
        player.connected = false;
        this.touch(room);
        affected.push(toRoomState(room));
      }
    }
    return affected;
  }

  cleanupStaleRooms(): number {
    const now = Date.now();
    let removed = 0;

    for (const [code, room] of this.rooms.entries()) {
      const isEmpty = room.players.length === 0;
      const allDisconnectedTooLong =
        room.allDisconnectedAt !== null && now - room.allDisconnectedAt > DISCONNECTED_TTL_MS;
      const idleTooLong = now - room.updatedAt > IDLE_TTL_MS;

      if (isEmpty || allDisconnectedTooLong || idleTooLong) {
        this.rooms.delete(code);
        removed++;
      }
    }

    return removed;
  }
}
