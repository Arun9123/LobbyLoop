import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export const BOARD_SIZE = 100;

export type SnlColor = 'blue' | 'red' | 'emerald' | 'amber';
const PALETTE: SnlColor[] = ['blue', 'red', 'emerald', 'amber'];

export const LADDERS: Record<number, number> = {
  4: 14,
  9: 31,
  20: 38,
  28: 84,
  40: 59,
  51: 67,
  63: 81,
  71: 91,
};

export const SNAKES: Record<number, number> = {
  17: 7,
  54: 34,
  62: 19,
  64: 60,
  87: 24,
  93: 73,
  95: 75,
  99: 78,
};

export interface SnlLastMove {
  playerId: string;
  roll: number;
  from: number;
  landed: number;
  final: number;
  event: 'normal' | 'ladder' | 'snake' | 'overshoot' | 'win';
  bonusRoll: boolean;
}

export interface SnakesAndLaddersState {
  playerIds: string[];
  colors: Record<string, SnlColor>;
  positions: Record<string, number>;
  currentPlayerId: string;
  lastDice: number | null;
  lastMove: SnlLastMove | null;
  winnerId: string | null;
  statusNote: string;
}

export type SnakesAndLaddersMove = { type: 'roll' };

export function createInitialState(players: PlayerInfo[]): SnakesAndLaddersState {
  const playerIds = players.map((p) => p.id);
  const colors: Record<string, SnlColor> = {};
  const positions: Record<string, number> = {};

  players.forEach((p, i) => {
    colors[p.id] = PALETTE[i % PALETTE.length];
    positions[p.id] = 0;
  });

  return {
    playerIds,
    colors,
    positions,
    currentPlayerId: playerIds[0] ?? 'p1',
    lastDice: null,
    lastMove: null,
    winnerId: null,
    statusNote: 'Roll the dice to race from 1 to 100! Six grants a bonus roll.',
  };
}

/** Converts square 1..100 to (row, col) with row 0 = top (91..100), row 9 = bottom (1..10). */
export function squareToGridCoord(sq: number): { row: number; col: number } {
  const clamped = Math.max(1, Math.min(100, sq));
  const zero = clamped - 1;
  const fromBottom = Math.floor(zero / 10);
  const idxInRow = zero % 10;
  const col = fromBottom % 2 === 0 ? idxInRow : 9 - idxInRow;
  const row = 9 - fromBottom;
  return { row, col };
}

export function applyMove(
  state: SnakesAndLaddersState,
  playerId: string,
  move: SnakesAndLaddersMove,
  forcedRoll?: number
): MoveResult<SnakesAndLaddersState> {
  if (state.winnerId) {
    return { ok: false, error: 'Game has already ended.' };
  }
  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }
  if (move.type !== 'roll') {
    return { ok: false, error: 'Invalid move.' };
  }

  const roll =
    forcedRoll !== undefined && forcedRoll >= 1 && forcedRoll <= 6
      ? forcedRoll
      : Math.floor(Math.random() * 6) + 1;

  const from = state.positions[playerId] ?? 0;
  const nextIdx = (state.playerIds.indexOf(playerId) + 1) % state.playerIds.length;
  const nextPlayerId = state.playerIds[nextIdx];

  // Overshoot stays in place
  if (from + roll > BOARD_SIZE) {
    const bonusRoll = roll === 6;
    return {
      ok: true,
      state: {
        ...state,
        lastDice: roll,
        currentPlayerId: bonusRoll ? playerId : nextPlayerId,
        lastMove: {
          playerId,
          roll,
          from,
          landed: from,
          final: from,
          event: 'overshoot',
          bonusRoll,
        },
        statusNote: `Rolled ${roll} — need exact ${BOARD_SIZE - from} to win!`,
      },
    };
  }

  const landed = from + roll;
  let final = landed;
  let event: SnlLastMove['event'] = 'normal';
  let statusNote = `Rolled ${roll} → square ${landed}`;

  if (landed === BOARD_SIZE) {
    event = 'win';
    statusNote = `Rolled ${roll} → reached 100 and wins!`;
  } else if (LADDERS[landed] !== undefined) {
    final = LADDERS[landed];
    event = 'ladder';
    statusNote = `Rolled ${roll} → Ladder! Climbed ${landed} → ${final}`;
  } else if (SNAKES[landed] !== undefined) {
    final = SNAKES[landed];
    event = 'snake';
    statusNote = `Rolled ${roll} → Snake! Slid ${landed} → ${final}`;
  }

  const positions = { ...state.positions, [playerId]: final };

  if (final === BOARD_SIZE) {
    return {
      ok: true,
      state: {
        ...state,
        positions,
        lastDice: roll,
        lastMove: { playerId, roll, from, landed, final, event: 'win', bonusRoll: false },
        winnerId: playerId,
        statusNote,
      },
    };
  }

  const bonusRoll = roll === 6;
  if (bonusRoll) {
    statusNote += ' · Bonus roll!';
  }

  return {
    ok: true,
    state: {
      ...state,
      positions,
      lastDice: roll,
      currentPlayerId: bonusRoll ? playerId : nextPlayerId,
      lastMove: { playerId, roll, from, landed, final, event, bonusRoll },
      statusNote,
    },
  };
}

export function evaluateOutcome(state: SnakesAndLaddersState): GameOutcome {
  if (state.winnerId) {
    return { status: 'won', winnerId: state.winnerId };
  }
  return { status: 'ongoing' };
}

export const snakesAndLaddersServerGame: ServerGameModule<SnakesAndLaddersState, SnakesAndLaddersMove> = {
  id: 'snakes-and-ladders',
  name: 'Snakes & Ladders',
  minPlayers: 2,
  maxPlayers: 4,
  createInitialState: (players) => createInitialState(players),
  applyMove: applyMove,
  evaluateOutcome,
};
