export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Player {
  id: string;
  name: string;
  isGuest: boolean;
  avatarId?: string;
}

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
