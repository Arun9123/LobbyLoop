import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export type MancalaColor = 'blue' | 'red';

export const P1_STORE = 6;
export const P2_STORE = 13;

export interface MancalaState {
  playerIds: [string, string];
  colors: Record<string, MancalaColor>;
  /** 0..5 = P1 pits, 6 = P1 store, 7..12 = P2 pits, 13 = P2 store */
  pits: number[];
  currentPlayerId: string;
  lastPit: number | null;
  lastCapturePit: number | null;
  winnerId: string | null;
  isDraw: boolean;
  statusNote: string;
}

export interface MancalaMove {
  pit: number;
}

export function createInitialState(players: PlayerInfo[]): MancalaState {
  const p1 = players[0]?.id ?? 'p1';
  const p2 = players[1]?.id ?? 'p2';
  const pits = [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0];

  return {
    playerIds: [p1, p2],
    colors: { [p1]: 'blue', [p2]: 'red' },
    pits,
    currentPlayerId: p1,
    lastPit: null,
    lastCapturePit: null,
    winnerId: null,
    isDraw: false,
    statusNote: 'Pick a pit on your side to sow stones counter-clockwise!',
  };
}

export function isPlayerPit(state: MancalaState, playerId: string, pit: number): boolean {
  const isP1 = state.playerIds[0] === playerId;
  return isP1 ? pit >= 0 && pit <= 5 : pit >= 7 && pit <= 12;
}

export function getLegalPits(state: MancalaState, playerId: string): number[] {
  const isP1 = state.playerIds[0] === playerId;
  const start = isP1 ? 0 : 7;
  const list: number[] = [];
  for (let i = start; i < start + 6; i++) {
    if (state.pits[i] > 0) list.push(i);
  }
  return list;
}

export function applyMove(
  state: MancalaState,
  playerId: string,
  move: MancalaMove
): MoveResult<MancalaState> {
  if (state.winnerId || state.isDraw) {
    return { ok: false, error: 'Game has already ended.' };
  }
  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }

  const { pit } = move;
  if (!Number.isInteger(pit) || !isPlayerPit(state, playerId, pit)) {
    return { ok: false, error: 'Pick a pit on your own side.' };
  }
  if (state.pits[pit] <= 0) {
    return { ok: false, error: 'That pit is empty.' };
  }

  const isP1 = state.playerIds[0] === playerId;
  const ownStore = isP1 ? P1_STORE : P2_STORE;
  const oppStore = isP1 ? P2_STORE : P1_STORE;
  const opponentId = isP1 ? state.playerIds[1] : state.playerIds[0];

  const pits = [...state.pits];
  let stones = pits[pit];
  pits[pit] = 0;
  let idx = pit;

  while (stones > 0) {
    idx = (idx + 1) % 14;
    if (idx === oppStore) continue;
    pits[idx] += 1;
    stones -= 1;
  }

  let statusNote = `Sowed from pit`;
  let extraTurn = false;
  let lastCapturePit: number | null = null;

  if (idx === ownStore) {
    extraTurn = true;
    statusNote = 'Last stone landed in your store — extra turn!';
  } else {
    const landedOnOwnSide = isP1 ? idx >= 0 && idx <= 5 : idx >= 7 && idx <= 12;
    const oppositePit = 12 - idx;
    if (landedOnOwnSide && pits[idx] === 1 && pits[oppositePit] > 0) {
      const captured = pits[oppositePit] + pits[idx];
      pits[ownStore] += captured;
      pits[oppositePit] = 0;
      pits[idx] = 0;
      lastCapturePit = oppositePit;
      statusNote = `Captured ${captured} stones!`;
    } else {
      statusNote = extraTurn ? statusNote : 'Sowed counter-clockwise.';
    }
  }

  // Check if either side is empty
  const p1Empty = pits.slice(0, 6).every((n) => n === 0);
  const p2Empty = pits.slice(7, 13).every((n) => n === 0);
  let winnerId: string | null = null;
  let isDraw = false;

  if (p1Empty || p2Empty) {
    for (let i = 0; i < 6; i++) {
      pits[P1_STORE] += pits[i];
      pits[i] = 0;
    }
    for (let i = 7; i < 13; i++) {
      pits[P2_STORE] += pits[i];
      pits[i] = 0;
    }
    const [p1, p2] = state.playerIds;
    if (pits[P1_STORE] > pits[P2_STORE]) {
      winnerId = p1;
      statusNote = `Game over! ${pits[P1_STORE]}–${pits[P2_STORE]}`;
    } else if (pits[P2_STORE] > pits[P1_STORE]) {
      winnerId = p2;
      statusNote = `Game over! ${pits[P2_STORE]}–${pits[P1_STORE]}`;
    } else {
      isDraw = true;
      statusNote = `It's a tie! ${pits[P1_STORE]}–${pits[P2_STORE]}`;
    }
  }

  return {
    ok: true,
    state: {
      ...state,
      pits,
      currentPlayerId: winnerId || isDraw ? playerId : extraTurn ? playerId : opponentId,
      lastPit: idx,
      lastCapturePit,
      winnerId,
      isDraw,
      statusNote,
    },
  };
}

export function evaluateOutcome(state: MancalaState): GameOutcome {
  if (state.winnerId) return { status: 'won', winnerId: state.winnerId };
  if (state.isDraw) return { status: 'draw' };
  return { status: 'ongoing' };
}

export const mancalaServerGame: ServerGameModule<MancalaState, MancalaMove> = {
  id: 'mancala',
  name: 'Mancala',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState: (players) => createInitialState(players),
  applyMove: applyMove,
  evaluateOutcome,
};
