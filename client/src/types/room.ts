import type { Player } from './player';
import type { GameOutcome } from './game';

export type PlayMode = 'single' | 'pass-and-play' | 'room';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type RoomPhase = 'lobby' | 'playing' | 'finished';

export type SeatStatus = 'active' | 'away' | 'left';

export interface RoomPlayer extends Player {
  connected: boolean;
  ready?: boolean;
  score: number;
  status?: SeatStatus;
  disconnectDeadline?: number | null;
}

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
  players: RoomPlayer[];
  gameState: unknown | null;
  outcome: GameOutcome | null;
  roundNumber: number;
  startingPlayerIndex: number;
  rematchVotes?: string[];
  lastGameSwitch?: GameSwitchNotice;
  hostDisconnectDeadline?: number | null;
  stateVersion?: number;
  startedAt?: number;
  createdAt: number;
  updatedAt: number;
}
