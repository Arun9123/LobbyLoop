import type { Player } from './player';
import type { GameOutcome } from './game';

export type PlayMode = 'single' | 'pass-and-play' | 'room';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type RoomPhase = 'lobby' | 'playing' | 'finished';

export interface RoomPlayer extends Player {
  connected: boolean;
  score: number;
}

export interface RoomState {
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
}
