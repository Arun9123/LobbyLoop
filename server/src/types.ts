export interface PlayerInfo {
  id: string;
  name: string;
  isGuest: boolean;
  avatarId?: string;
}

export type SeatStatus = 'active' | 'away' | 'left';
export type DisconnectPolicy = 'forfeit' | 'continue' | 'eliminate';

export interface RoomPlayer extends PlayerInfo {
  sessionId: string;
  socketId: string;
  authUserId?: string;
  connected: boolean;
  ready: boolean;
  score: number;
  status?: SeatStatus;
  disconnectDeadline?: number | null;
}

export type PublicRoomPlayer = Omit<RoomPlayer, 'sessionId' | 'socketId' | 'authUserId'>;

export type GameOutcome =
  | { status: 'ongoing' }
  | {
      status: 'won';
      winnerId: string;
      winnerIds?: string[];
      winningLine?: number[];
      winningCells?: Array<[number, number]>;
    }
  | { status: 'draw' };

export type MoveResult<TState> =
  | { ok: true; state: TState }
  | { ok: false; error: string };

export interface ServerGameModule<TState = unknown, TMove = unknown> {
  id: string;
  name: string;
  minPlayers: number;
  maxPlayers: number;
  simultaneousInRoom?: boolean;
  disconnectPolicy?: DisconnectPolicy;
  allowsPostGameMove?: (move: unknown) => boolean;
  projectStateForPlayer?: (state: TState, playerId: string) => unknown;
  removePlayer?: (state: TState, playerId: string) => TState;
  createInitialState: (players: PlayerInfo[]) => TState;
  applyMove: (state: TState, playerId: string, move: TMove) => MoveResult<TState>;
  evaluateOutcome: (state: TState) => GameOutcome;
}

export type RoomPhase = 'lobby' | 'playing' | 'finished';

export interface GameSwitchNotice {
  gameId: string;
  byName: string;
  at: number;
}

export interface RoomState {
  code: string;
  gameId: string;
  hostId: string;
  viewerId?: string;
  origin?: 'code' | 'invite';
  isDirect?: boolean;
  directOpponentLeft?: boolean;
  directOpponentLeftName?: string;
  phase: RoomPhase;
  players: PublicRoomPlayer[];
  gameState: unknown | null;
  outcome: GameOutcome | null;
  roundNumber: number;
  startingPlayerIndex: number;
  rematchVotes: string[];
  lastGameSwitch?: GameSwitchNotice;
  hostDisconnectDeadline?: number | null;
  stateVersion?: number;
  startedAt?: number;
  createdAt: number;
  updatedAt: number;
}
