import type { GameOutcome, MoveResult } from '../../types/game';
import type { Player } from '../../types/player';
import type { Difficulty } from '../../types/room';

export const GRID_SIZE = 4;
export const HOLE_COUNT = GRID_SIZE * GRID_SIZE; // 16 holes (0..15)

export type PlateColor =
  | 'amber'
  | 'rose'
  | 'sky'
  | 'emerald'
  | 'violet'
  | 'orange'
  | 'teal'
  | 'indigo';

export interface PlateSpec {
  id: string;
  color: PlateColor;
  layer: number;
  boltHoles: number[];
  coveredHoles: number[];
  /** Polyline of hole indices used to draw the physical plate shape. */
  shapePath: number[];
}

export interface PlateState extends PlateSpec {
  dropped: boolean;
}

export interface PlayerBoardState {
  bolts: number[]; // length 16: 1 = bolt present, 0 = empty
  plates: PlateState[];
  moves: number;
  history: Array<{ bolts: number[]; droppedIds: string[] }>;
  finishedAt: number | null;
}

export interface NutsAndBoltsState {
  phase: 'simultaneous';
  seed: number;
  difficulty: Difficulty;
  playerIds: string[];
  boards: Record<string, PlayerBoardState>;
  winnerId: string | null;
  playerStatuses: Record<string, string>;
  /** For Board UI compatibility in App.tsx */
  currentPlayerId: string;
}

export type NutsAndBoltsMove =
  | { type: 'move_bolt'; fromHole: number; toHole: number }
  | { type: 'undo' }
  | { type: 'restart' };

interface RawPlateTemplate {
  layer: number;
  boltHoles: number[];
  coveredHoles: number[];
  shapePath: number[];
}

interface PuzzleTemplate {
  difficulty: Difficulty;
  plates: RawPlateTemplate[];
  initialBolts: number[];
}

const PALETTE: PlateColor[] = [
  'amber',
  'rose',
  'sky',
  'emerald',
  'violet',
  'orange',
  'teal',
  'indigo',
];

/**
 * Curated layered templates on a 4x4 hole grid.
 * Covered holes lie physically beneath a plank segment and stay blocked until that plank drops.
 */
export const PUZZLE_TEMPLATES: PuzzleTemplate[] = [
  // EASY 1 (4 plates, simple layered bars)
  {
    difficulty: 'easy',
    plates: [
      { layer: 0, boltHoles: [5, 7], coveredHoles: [6], shapePath: [5, 7] },
      { layer: 0, boltHoles: [9, 11], coveredHoles: [10], shapePath: [9, 11] },
      { layer: 1, boltHoles: [1, 9], coveredHoles: [5], shapePath: [1, 9] },
      { layer: 2, boltHoles: [0, 2], coveredHoles: [1], shapePath: [0, 2] },
    ],
    initialBolts: [0, 1, 2, 5, 7, 9, 11],
  },
  // EASY 2 (5 plates)
  {
    difficulty: 'easy',
    plates: [
      { layer: 0, boltHoles: [4, 6], coveredHoles: [5], shapePath: [4, 6] },
      { layer: 0, boltHoles: [12, 14], coveredHoles: [13], shapePath: [12, 14] },
      { layer: 1, boltHoles: [2, 10], coveredHoles: [6], shapePath: [2, 10] },
      { layer: 1, boltHoles: [8, 10], coveredHoles: [9], shapePath: [8, 10] },
      { layer: 2, boltHoles: [0, 8], coveredHoles: [4], shapePath: [0, 8] },
    ],
    initialBolts: [0, 2, 4, 6, 8, 10, 12, 14],
  },
  // MEDIUM 1 (6 plates, interlocking diagonals + bars)
  {
    difficulty: 'medium',
    plates: [
      { layer: 0, boltHoles: [0, 10], coveredHoles: [5], shapePath: [0, 10] },
      { layer: 0, boltHoles: [12, 14], coveredHoles: [13], shapePath: [12, 14] },
      { layer: 1, boltHoles: [1, 13], coveredHoles: [5, 9], shapePath: [1, 13] },
      { layer: 1, boltHoles: [3, 11], coveredHoles: [7], shapePath: [3, 11] },
      { layer: 2, boltHoles: [4, 6], coveredHoles: [5], shapePath: [4, 6] },
      { layer: 2, boltHoles: [8, 10], coveredHoles: [9], shapePath: [8, 10] },
    ],
    initialBolts: [0, 1, 3, 4, 6, 8, 10, 11, 12, 13, 14],
  },
  // MEDIUM 2 (6 plates with L-bracket)
  {
    difficulty: 'medium',
    plates: [
      { layer: 0, boltHoles: [1, 3], coveredHoles: [2], shapePath: [1, 3] },
      { layer: 0, boltHoles: [8, 10], coveredHoles: [9], shapePath: [8, 10] },
      { layer: 1, boltHoles: [0, 8], coveredHoles: [4], shapePath: [0, 8] },
      { layer: 1, boltHoles: [6, 14], coveredHoles: [10], shapePath: [6, 14] },
      { layer: 2, boltHoles: [4, 6], coveredHoles: [5], shapePath: [4, 6] },
      { layer: 2, boltHoles: [11, 15], coveredHoles: [], shapePath: [11, 15] },
    ],
    initialBolts: [0, 1, 3, 4, 6, 8, 11, 14, 15],
  },
  // HARD 1 (8 plates, tight layered board)
  {
    difficulty: 'hard',
    plates: [
      { layer: 0, boltHoles: [0, 2], coveredHoles: [1], shapePath: [0, 2] },
      { layer: 0, boltHoles: [12, 14], coveredHoles: [13], shapePath: [12, 14] },
      { layer: 0, boltHoles: [3, 7], coveredHoles: [], shapePath: [3, 7] },
      { layer: 1, boltHoles: [1, 9], coveredHoles: [5], shapePath: [1, 9] },
      { layer: 1, boltHoles: [2, 10], coveredHoles: [6], shapePath: [2, 10] },
      { layer: 1, boltHoles: [4, 12], coveredHoles: [8], shapePath: [4, 12] },
      { layer: 2, boltHoles: [4, 6], coveredHoles: [5], shapePath: [4, 6] },
      { layer: 2, boltHoles: [8, 10], coveredHoles: [9], shapePath: [8, 10] },
    ],
    initialBolts: [0, 1, 2, 3, 4, 6, 8, 10, 12, 14],
  },
  // HARD 2 (8 plates, cross-layered)
  {
    difficulty: 'hard',
    plates: [
      { layer: 0, boltHoles: [0, 8], coveredHoles: [4], shapePath: [0, 8] },
      { layer: 0, boltHoles: [3, 11], coveredHoles: [7], shapePath: [3, 11] },
      { layer: 1, boltHoles: [1, 3], coveredHoles: [2], shapePath: [1, 3] },
      { layer: 1, boltHoles: [12, 14], coveredHoles: [13], shapePath: [12, 14] },
      { layer: 1, boltHoles: [5, 13], coveredHoles: [9], shapePath: [5, 13] },
      { layer: 2, boltHoles: [4, 6], coveredHoles: [5], shapePath: [4, 6] },
      { layer: 2, boltHoles: [8, 10], coveredHoles: [9], shapePath: [8, 10] },
      { layer: 2, boltHoles: [2, 10], coveredHoles: [6], shapePath: [2, 10] },
    ],
    initialBolts: [0, 1, 2, 3, 4, 5, 8, 10, 12, 14],
  },
];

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

function transformHole(index: number, symmetry: number): number {
  let r = Math.floor(index / GRID_SIZE);
  let c = index % GRID_SIZE;
  const rot = symmetry % 4;
  for (let i = 0; i < rot; i++) {
    const nr = c;
    const nc = GRID_SIZE - 1 - r;
    r = nr;
    c = nc;
  }
  if (symmetry >= 4) {
    c = GRID_SIZE - 1 - c;
  }
  return r * GRID_SIZE + c;
}

export function buildPuzzleFromSeed(
  seed: number,
  difficulty: Difficulty
): { plates: PlateState[]; bolts: number[] } {
  const rng = mulberry32(seed);
  const candidates = PUZZLE_TEMPLATES.filter((t) => t.difficulty === difficulty);
  const pool = candidates.length > 0 ? candidates : PUZZLE_TEMPLATES;
  const template = pool[Math.floor(rng() * pool.length)];
  const symmetry = Math.floor(rng() * 8);

  const colors = [...PALETTE];
  for (let i = colors.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [colors[i], colors[j]] = [colors[j], colors[i]];
  }

  const plates: PlateState[] = template.plates.map((p, idx) => ({
    id: `plate-${idx}`,
    color: colors[idx % colors.length],
    layer: p.layer,
    boltHoles: p.boltHoles.map((h) => transformHole(h, symmetry)),
    coveredHoles: p.coveredHoles.map((h) => transformHole(h, symmetry)),
    shapePath: p.shapePath.map((h) => transformHole(h, symmetry)),
    dropped: false,
  }));

  const bolts = new Array<number>(HOLE_COUNT).fill(0);
  for (const h of template.initialBolts) {
    bolts[transformHole(h, symmetry)] = 1;
  }

  return { plates, bolts };
}

export function getPlateCoveredHoles(plate: PlateState, bolts: number[]): number[] {
  if (plate.dropped) return [];
  const attached = plate.boltHoles.filter((h) => bolts[h] === 1);
  if (attached.length >= 2) {
    return plate.coveredHoles;
  }
  if (attached.length === 1) {
    const pivot = attached[0];
    const pr = Math.floor(pivot / GRID_SIZE);
    const pc = pivot % GRID_SIZE;
    let maxDist = 0;
    for (const h of plate.shapePath) {
      const r = Math.floor(h / GRID_SIZE);
      const c = h % GRID_SIZE;
      maxDist = Math.max(maxDist, Math.hypot(r - pr, c - pc));
    }
    const steps = Math.floor(maxDist + 0.05);
    const hanging: number[] = [];
    for (let dr = 1; dr <= steps; dr++) {
      if (pr + dr < GRID_SIZE) {
        hanging.push((pr + dr) * GRID_SIZE + pc);
      }
    }
    return hanging;
  }
  return [];
}

export function getCoveredHolesSet(plates: PlateState[], bolts?: number[]): Set<number> {
  const covered = new Set<number>();
  for (const plate of plates) {
    if (plate.dropped) continue;
    const holes = bolts ? getPlateCoveredHoles(plate, bolts) : plate.coveredHoles;
    for (const h of holes) {
      covered.add(h);
    }
  }
  return covered;
}

export function getBlockedByHigherLayerSet(plates: PlateState[], bolts?: number[]): Set<number> {
  return getCoveredHolesSet(plates, bolts);
}

export function isHoleAccessible(board: PlayerBoardState, hole: number): boolean {
  if (hole < 0 || hole >= HOLE_COUNT) return false;
  return !getCoveredHolesSet(board.plates, board.bolts).has(hole);
}

function buildStatuses(
  playerIds: string[],
  boards: Record<string, PlayerBoardState>
): Record<string, string> {
  const statuses: Record<string, string> = {};
  for (const pid of playerIds) {
    const b = boards[pid];
    if (!b) continue;
    const total = b.plates.length;
    const dropped = b.plates.filter((p) => p.dropped).length;
    statuses[pid] =
      dropped === total ? `Cleared (${b.moves} moves)` : `${dropped}/${total} plates`;
  }
  return statuses;
}

function createBoard(seed: number, difficulty: Difficulty): PlayerBoardState {
  const { plates, bolts } = buildPuzzleFromSeed(seed, difficulty);
  return {
    bolts,
    plates,
    moves: 0,
    history: [],
    finishedAt: null,
  };
}

export function createInitialState(
  players: Player[],
  difficulty: Difficulty = 'medium',
  customSeed?: number
): NutsAndBoltsState {
  const seed = customSeed ?? Math.floor(Math.random() * 1_000_000_000) + 1;
  const playerIds = players.map((p) => p.id);
  const boards: Record<string, PlayerBoardState> = {};
  for (const pid of playerIds) {
    boards[pid] = createBoard(seed, difficulty);
  }
  return {
    phase: 'simultaneous',
    seed,
    difficulty,
    playerIds,
    boards,
    winnerId: null,
    playerStatuses: buildStatuses(playerIds, boards),
    currentPlayerId: playerIds[0] ?? '',
  };
}

export function applyMove(
  state: NutsAndBoltsState,
  playerId: string,
  move: NutsAndBoltsMove
): MoveResult<NutsAndBoltsState> {
  if (state.winnerId) {
    return { ok: false, error: 'Game has already finished.' };
  }
  const board = state.boards[playerId];
  if (!board) {
    return { ok: false, error: 'Player board not found.' };
  }

  if (move.type === 'restart') {
    const resetBoard = createBoard(state.seed, state.difficulty);
    const nextBoards = { ...state.boards, [playerId]: resetBoard };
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
    const last = board.history[board.history.length - 1];
    if (!last) {
      return { ok: false, error: 'Nothing to undo.' };
    }
    const droppedSet = new Set(last.droppedIds);
    const nextPlates = board.plates.map((p) =>
      droppedSet.has(p.id) ? { ...p, dropped: false } : p
    );
    const nextBoard: PlayerBoardState = {
      ...board,
      bolts: [...last.bolts],
      plates: nextPlates,
      moves: board.moves + 1,
      history: board.history.slice(0, -1),
      finishedAt: null,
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

  const { fromHole, toHole } = move;
  if (
    !Number.isInteger(fromHole) ||
    !Number.isInteger(toHole) ||
    fromHole < 0 ||
    fromHole >= HOLE_COUNT ||
    toHole < 0 ||
    toHole >= HOLE_COUNT ||
    fromHole === toHole
  ) {
    return { ok: false, error: 'Invalid hole selection.' };
  }

  if (board.bolts[fromHole] !== 1) {
    return { ok: false, error: 'Selected hole has no bolt.' };
  }
  if (board.bolts[toHole] !== 0) {
    return { ok: false, error: 'Destination hole already has a bolt.' };
  }

  const covered = getCoveredHolesSet(board.plates, board.bolts);
  if (covered.has(fromHole)) {
    return { ok: false, error: 'That bolt is blocked by a plate above it.' };
  }
  if (covered.has(toHole)) {
    return { ok: false, error: 'Destination hole is covered by a plate.' };
  }

  const nextBolts = [...board.bolts];
  nextBolts[fromHole] = 0;
  nextBolts[toHole] = 1;

  const newlyDroppedIds: string[] = [];
  const nextPlates = board.plates.map((plate) => {
    if (plate.dropped) return plate;
    const stillPinned = plate.boltHoles.some((h) => nextBolts[h] === 1);
    if (!stillPinned) {
      newlyDroppedIds.push(plate.id);
      return { ...plate, dropped: true };
    }
    return plate;
  });

  const allDropped = nextPlates.every((p) => p.dropped);
  const nextBoard: PlayerBoardState = {
    bolts: nextBolts,
    plates: nextPlates,
    moves: board.moves + 1,
    history: [
      ...board.history.slice(-30),
      { bolts: [...board.bolts], droppedIds: newlyDroppedIds },
    ],
    finishedAt: allDropped ? Date.now() : null,
  };

  const nextBoards = { ...state.boards, [playerId]: nextBoard };
  const winnerId = allDropped ? playerId : null;

  return {
    ok: true,
    state: {
      ...state,
      boards: nextBoards,
      winnerId,
      playerStatuses: buildStatuses(state.playerIds, nextBoards),
    },
  };
}

export function evaluateOutcome(state: NutsAndBoltsState): GameOutcome {
  if (state.winnerId) {
    return { status: 'won', winnerId: state.winnerId };
  }
  return { status: 'ongoing' };
}
