import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export const TUBE_CAPACITY = 4;
export const COLOR_COUNT = 6;

export type SortColor = 'rose' | 'sky' | 'amber' | 'emerald' | 'violet' | 'orange';

const ALL_COLORS: SortColor[] = [
  'rose',
  'sky',
  'amber',
  'emerald',
  'violet',
  'orange',
];

export interface ColorSortBoard {
  tubes: SortColor[][];
  moves: number;
  extraTubeUsed: boolean;
  history: SortColor[][][];
}

export interface ColorSortState {
  phase: 'simultaneous';
  seed: number;
  initialTubes: SortColor[][];
  playerIds: string[];
  boards: Record<string, ColorSortBoard>;
  winnerId: string | null;
  playerStatuses: Record<string, string>;
  currentPlayerId: string;
}

export type ColorSortMove =
  | { type: 'pour'; from: number; to: number }
  | { type: 'undo' }
  | { type: 'restart' }
  | { type: 'add_tube' };

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isTubeSolved(tube: SortColor[]): boolean {
  return tube.length === TUBE_CAPACITY && tube.every((c) => c === tube[0]);
}

function isBoardSolved(tubes: SortColor[][]): boolean {
  let solvedCount = 0;
  for (const t of tubes) {
    if (t.length === 0) continue;
    if (!isTubeSolved(t)) return false;
    solvedCount++;
  }
  return solvedCount === COLOR_COUNT;
}

function canonicalKey(tubes: SortColor[][]): string {
  return tubes
    .map((t) => t.map((c) => c[0]).join(''))
    .sort()
    .join('|');
}

function pourInPlace(tubes: SortColor[][], from: number, to: number): SortColor[][] {
  const next = tubes.map((t) => [...t]);
  const src = next[from];
  const dst = next[to];
  const color = src[src.length - 1];
  while (src.length > 0 && src[src.length - 1] === color && dst.length < TUBE_CAPACITY) {
    dst.push(src.pop()!);
  }
  return next;
}

/** Fast bounded DFS to guarantee every generated puzzle is solvable with the initial 2 empty tubes. */
function isBoardSolvable(initial: SortColor[][], maxNodes = 6000): boolean {
  const visited = new Set<string>();
  const stack: SortColor[][][] = [initial];
  let nodes = 0;

  while (stack.length > 0 && nodes < maxNodes) {
    const cur = stack.pop()!;
    if (isBoardSolved(cur)) return true;
    const key = canonicalKey(cur);
    if (visited.has(key)) continue;
    visited.add(key);
    nodes++;

    let usedEmptyTarget = false;
    for (let from = 0; from < cur.length; from++) {
      if (cur[from].length === 0 || isTubeSolved(cur[from])) continue;
      for (let to = 0; to < cur.length; to++) {
        if (!canPour(cur, from, to)) continue;
        if (cur[to].length === 0) {
          if (usedEmptyTarget) continue;
          usedEmptyTarget = true;
        }
        const next = pourInPlace(cur, from, to);
        const nKey = canonicalKey(next);
        if (!visited.has(nKey)) {
          stack.push(next);
        }
      }
      usedEmptyTarget = false;
    }
  }
  return false;
}

function generateInitialTubes(seed: number): SortColor[][] {
  const rng = mulberry32(seed);
  for (let attempt = 0; attempt < 40; attempt++) {
    const pool: SortColor[] = [];
    for (const c of ALL_COLORS) {
      for (let i = 0; i < TUBE_CAPACITY; i++) {
        pool.push(c);
      }
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const tubes: SortColor[][] = [];
    for (let t = 0; t < COLOR_COUNT; t++) {
      tubes.push(pool.slice(t * TUBE_CAPACITY, (t + 1) * TUBE_CAPACITY));
    }
    if (!tubes.some(isTubeSolved)) {
      tubes.push([], []);
      if (isBoardSolvable(tubes)) {
        return tubes;
      }
    }
  }
  return [
    ['rose', 'sky', 'amber', 'emerald'],
    ['sky', 'amber', 'emerald', 'violet'],
    ['amber', 'emerald', 'violet', 'orange'],
    ['emerald', 'violet', 'orange', 'rose'],
    ['violet', 'orange', 'rose', 'sky'],
    ['orange', 'rose', 'sky', 'amber'],
    [],
    [],
  ];
}

function canPour(tubes: SortColor[][], from: number, to: number): boolean {
  if (from === to) return false;
  const src = tubes[from];
  const dst = tubes[to];
  if (!src || !dst || src.length === 0) return false;
  if (dst.length >= TUBE_CAPACITY) return false;
  if (isTubeSolved(src)) return false;
  if (dst.length === 0) {
    if (src.every((c) => c === src[0])) return false;
    return true;
  }
  return src[src.length - 1] === dst[dst.length - 1];
}

function buildStatuses(
  playerIds: string[],
  boards: Record<string, ColorSortBoard>
): Record<string, string> {
  const statuses: Record<string, string> = {};
  for (const pid of playerIds) {
    const b = boards[pid];
    if (!b) continue;
    const solved = b.tubes.filter(isTubeSolved).length;
    statuses[pid] =
      solved === COLOR_COUNT
        ? `Sorted! (${b.moves} moves)`
        : `${solved}/${COLOR_COUNT} colors`;
  }
  return statuses;
}

function cloneTubes(tubes: SortColor[][]): SortColor[][] {
  return tubes.map((t) => [...t]);
}

export const colorSortServerGame: ServerGameModule<ColorSortState, ColorSortMove> = {
  id: 'color-sort',
  name: 'Color Sort',
  minPlayers: 1,
  maxPlayers: 4,
  createInitialState: (players: PlayerInfo[]): ColorSortState => {
    const seed = Math.floor(Math.random() * 1_000_000_000) + 1;
    const initialTubes = generateInitialTubes(seed);
    const playerIds = players.map((p) => p.id);
    const boards: Record<string, ColorSortBoard> = {};
    for (const pid of playerIds) {
      boards[pid] = {
        tubes: cloneTubes(initialTubes),
        moves: 0,
        extraTubeUsed: false,
        history: [],
      };
    }
    return {
      phase: 'simultaneous',
      seed,
      initialTubes,
      playerIds,
      boards,
      winnerId: null,
      playerStatuses: buildStatuses(playerIds, boards),
      currentPlayerId: playerIds[0] ?? '',
    };
  },
  applyMove: (state, playerId, move): MoveResult<ColorSortState> => {
    if (state.winnerId) {
      return { ok: false, error: 'Puzzle already finished.' };
    }
    const board = state.boards[playerId];
    if (!board) {
      return { ok: false, error: 'Player board not found.' };
    }

    if (move.type === 'restart') {
      const nextBoard: ColorSortBoard = {
        tubes: cloneTubes(state.initialTubes),
        moves: 0,
        extraTubeUsed: false,
        history: [],
      };
      const nextBoards = { ...state.boards, [playerId]: nextBoard };
      return {
        ok: true,
        state: {
          ...state,
          boards: nextBoards,
          playerStatuses: buildStatuses(state.playerIds, nextBoards),
        },
      };
    }

    if (move.type === 'undo') {
      const prev = board.history[board.history.length - 1];
      if (!prev) {
        return { ok: false, error: 'Nothing to undo.' };
      }
      const nextBoard: ColorSortBoard = {
        ...board,
        tubes: cloneTubes(prev),
        moves: board.moves + 1,
        history: board.history.slice(0, -1),
      };
      const nextBoards = { ...state.boards, [playerId]: nextBoard };
      return {
        ok: true,
        state: {
          ...state,
          boards: nextBoards,
          playerStatuses: buildStatuses(state.playerIds, nextBoards),
        },
      };
    }

    if (move.type === 'add_tube') {
      if (board.extraTubeUsed) {
        return { ok: false, error: 'Extra tube already added.' };
      }
      const nextBoard: ColorSortBoard = {
        tubes: [...cloneTubes(board.tubes), []],
        moves: board.moves,
        extraTubeUsed: true,
        history: [...board.history.slice(-30), cloneTubes(board.tubes)],
      };
      const nextBoards = { ...state.boards, [playerId]: nextBoard };
      return {
        ok: true,
        state: {
          ...state,
          boards: nextBoards,
          playerStatuses: buildStatuses(state.playerIds, nextBoards),
        },
      };
    }

    if (move.type !== 'pour') {
      return { ok: false, error: 'Invalid move.' };
    }

    const { from, to } = move;
    if (!canPour(board.tubes, from, to)) {
      return { ok: false, error: 'Cannot pour between those tubes.' };
    }

    const nextTubes = cloneTubes(board.tubes);
    const src = nextTubes[from];
    const dst = nextTubes[to];
    const color = src[src.length - 1];
    while (
      src.length > 0 &&
      src[src.length - 1] === color &&
      dst.length < TUBE_CAPACITY
    ) {
      dst.push(src.pop()!);
    }

    const solved = isBoardSolved(nextTubes);
    const nextBoard: ColorSortBoard = {
      ...board,
      tubes: nextTubes,
      moves: board.moves + 1,
      history: [...board.history.slice(-30), cloneTubes(board.tubes)],
    };
    const nextBoards = { ...state.boards, [playerId]: nextBoard };

    return {
      ok: true,
      state: {
        ...state,
        boards: nextBoards,
        winnerId: solved ? playerId : null,
        playerStatuses: buildStatuses(state.playerIds, nextBoards),
      },
    };
  },
  evaluateOutcome: (state): GameOutcome => {
    if (state.winnerId) {
      return { status: 'won', winnerId: state.winnerId };
    }
    return { status: 'ongoing' };
  },
};
