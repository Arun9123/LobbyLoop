import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export const TOTAL_PAIRS = 11;
export const TOTAL_CARDS = TOTAL_PAIRS * 2; // 22 cards (3-4-4-4-4-3)
export const TOTAL_SYMBOL_POOL = 20;

export type MemoryColor = 'blue' | 'red';

export interface MemoryState {
  playerIds: [string, string];
  colors: Record<string, MemoryColor>;
  /** Symbol id (0..7) for each card slot 0..15 */
  deck: number[];
  /** Owner playerId for each matched card, or null */
  matchedBy: Array<string | null>;
  /** First flipped card index on the current turn */
  firstPick: number | null;
  /** Pair currently revealed after a mismatch, awaiting hide/turn-pass */
  mismatchPair: [number, number] | null;
  /** Indices ever revealed (helps bot play honestly) */
  seenIndices: number[];
  scores: Record<string, number>;
  currentPlayerId: string;
  lastMatch: [number, number] | null;
  winnerId: string | null;
  isDraw: boolean;
  statusNote: string;
}

export type MemoryMove =
  | { type: 'flip'; index: number }
  | { type: 'resolve' };

function shuffleDeck(seed?: number): number[] {
  let s = seed ?? (Math.floor(Math.random() * 1_000_000) + 1);
  const rand = () => {
    if (seed === undefined) return Math.random();
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  // Shuffle full pool of 20 symbols and pick 8 randomly for this game
  const pool = Array.from({ length: TOTAL_SYMBOL_POOL }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const chosen = pool.slice(0, TOTAL_PAIRS);
  const deck: number[] = [];
  for (const sym of chosen) {
    deck.push(sym, sym);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function createInitialState(players: PlayerInfo[], _difficulty?: unknown, customSeed?: number): MemoryState {
  const p1 = players[0]?.id ?? 'p1';
  const p2 = players[1]?.id ?? 'p2';
  return {
    playerIds: [p1, p2],
    colors: { [p1]: 'blue', [p2]: 'red' },
    deck: shuffleDeck(customSeed),
    matchedBy: Array<string | null>(TOTAL_CARDS).fill(null),
    firstPick: null,
    mismatchPair: null,
    seenIndices: [],
    scores: { [p1]: 0, [p2]: 0 },
    currentPlayerId: p1,
    lastMatch: null,
    winnerId: null,
    isDraw: false,
    statusNote: 'Flip two cards to find matching pairs. Match to go again!',
  };
}

function addSeen(seen: number[], idx: number): number[] {
  return seen.includes(idx) ? seen : [...seen, idx];
}

export function applyMove(
  state: MemoryState,
  playerId: string,
  move: MemoryMove
): MoveResult<MemoryState> {
  if (state.winnerId || state.isDraw) {
    return { ok: false, error: 'Game has already ended.' };
  }
  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }

  if (move.type === 'resolve') {
    if (!state.mismatchPair) {
      return { ok: true, state };
    }
    const nextPlayer = state.playerIds[0] === playerId ? state.playerIds[1] : state.playerIds[0];
    return {
      ok: true,
      state: {
        ...state,
        mismatchPair: null,
        firstPick: null,
        currentPlayerId: nextPlayer,
        statusNote: 'No match — next player’s turn!',
      },
    };
  }

  if (state.mismatchPair) {
    return { ok: false, error: 'Cards are flipping back.' };
  }

  const { index } = move;
  if (!Number.isInteger(index) || index < 0 || index >= TOTAL_CARDS) {
    return { ok: false, error: 'Invalid card.' };
  }
  if (state.matchedBy[index] !== null) {
    return { ok: false, error: 'Card already matched.' };
  }
  if (state.firstPick === index) {
    return { ok: false, error: 'Pick a different card.' };
  }

  const seenIndices = addSeen(state.seenIndices, index);

  // First card flip
  if (state.firstPick === null) {
    return {
      ok: true,
      state: {
        ...state,
        firstPick: index,
        seenIndices,
        lastMatch: null,
        statusNote: 'Pick a second card!',
      },
    };
  }

  // Second card flip
  const first = state.firstPick;
  if (state.deck[first] === state.deck[index]) {
    const matchedBy = [...state.matchedBy];
    matchedBy[first] = playerId;
    matchedBy[index] = playerId;
    const scores = {
      ...state.scores,
      [playerId]: (state.scores[playerId] ?? 0) + 1,
    };
    const allDone = matchedBy.every((m) => m !== null);
    let winnerId: string | null = null;
    let isDraw = false;
    let statusNote = 'Match found! Take another turn.';

    if (allDone) {
      const [p1, p2] = state.playerIds;
      const s1 = scores[p1] ?? 0;
      const s2 = scores[p2] ?? 0;
      if (s1 > s2) {
        winnerId = p1;
        statusNote = `Game over! ${s1}–${s2}`;
      } else if (s2 > s1) {
        winnerId = p2;
        statusNote = `Game over! ${s2}–${s1}`;
      } else {
        isDraw = true;
        statusNote = `It's a tie! ${s1}–${s2}`;
      }
    }

    return {
      ok: true,
      state: {
        ...state,
        matchedBy,
        firstPick: null,
        mismatchPair: null,
        seenIndices,
        scores,
        lastMatch: [first, index],
        winnerId,
        isDraw,
        statusNote,
      },
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      firstPick: null,
      mismatchPair: [first, index],
      seenIndices,
      lastMatch: null,
      statusNote: 'No match! Flipping cards back...',
    },
  };
}

export function evaluateOutcome(state: MemoryState): GameOutcome {
  if (state.winnerId) return { status: 'won', winnerId: state.winnerId };
  if (state.isDraw) return { status: 'draw' };
  return { status: 'ongoing' };
}

export const memoryServerGame: ServerGameModule<MemoryState, MemoryMove> = {
  id: 'memory',
  name: 'Memory',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState: (players) => createInitialState(players),
  applyMove: applyMove,
  evaluateOutcome,
};
