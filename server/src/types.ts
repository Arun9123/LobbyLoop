export interface PlayerInfo {
  id: string;
  name: string;
  isGuest: boolean;
}

export interface RoomPlayer extends PlayerInfo {
  sessionId: string;
  socketId: string;
  connected: boolean;
  score: number;
}

export type PublicRoomPlayer = Omit<RoomPlayer, 'sessionId' | 'socketId'>;

export type GameOutcome =
  | { status: 'ongoing' }
  | {
      status: 'won';
      winnerId: string;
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
  createInitialState: (players: PlayerInfo[]) => TState;
  applyMove: (state: TState, playerId: string, move: TMove) => MoveResult<TState>;
  evaluateOutcome: (state: TState) => GameOutcome;
}

export type RoomPhase = 'lobby' | 'playing' | 'finished';

export interface RoomState {
  code: string;
  gameId: string;
  hostId: string;
  isDirect?: boolean;
  phase: RoomPhase;
  players: PublicRoomPlayer[];
  gameState: unknown | null;
  outcome: GameOutcome | null;
  roundNumber: number;
  startingPlayerIndex: number;
  createdAt: number;
  updatedAt: number;
}
