import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export const GRID_SIZE = 4;
export const HOLE_COUNT = GRID_SIZE * GRID_SIZE;

const BAR_COLLISION_RADIUS = 0.34;
const HOLE_COVER_RADIUS = 0.28;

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
  shapePath: number[];
}

export interface PlateState extends PlateSpec {
  dropped: boolean;
}

export interface PlayerBoardState {
  bolts: number[];
  plates: PlateState[];
  moves: number;
  history: Array<{ bolts: number[]; droppedIds: string[] }>;
  finishedAt: number | null;
}

export interface NutsAndBoltsState {
  phase: 'simultaneous';
  seed: number;
  difficulty: 'easy' | 'medium' | 'hard';
  playerIds: string[];
  boards: Record<string, PlayerBoardState>;
  winnerId: string | null;
  playerStatuses: Record<string, string>;
  currentPlayerId: string;
}

export type NutsAndBoltsMove =
  | { type: 'move_bolt'; fromHole: number; toHole: number }
  | { type: 'undo' }
  | { type: 'restart' };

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

function holeGridPos(h: number): { x: number; y: number } {
  return { x: h % GRID_SIZE, y: Math.floor(h / GRID_SIZE) };
}

function distPointToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-9) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function rotatePoint(
  pt: { x: number; y: number },
  pivot: { x: number; y: number },
  angle: number
): { x: number; y: number } {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = pt.x - pivot.x;
  const dy = pt.y - pivot.y;
  return {
    x: pivot.x + dx * cos - dy * sin,
    y: pivot.y + dx * sin + dy * cos,
  };
}

function computePlateTargetAngle(plate: PlateState, bolts: number[]): number {
  if (plate.dropped) return 0;
  const attached = plate.boltHoles.filter((h) => bolts[h] === 1);
  if (attached.length !== 1) return 0;

  const pivotHole = attached[0];
  const pivot = holeGridPos(pivotHole);
  let sx = 0;
  let sy = 0;
  for (const h of plate.shapePath) {
    const p = holeGridPos(h);
    sx += p.x;
    sy += p.y;
  }
  const n = Math.max(1, plate.shapePath.length);
  const baseComAngle = Math.atan2(sy / n - pivot.y, sx / n - pivot.x);
  let desiredDelta = normalizeAngle(Math.PI / 2 - baseComAngle);
  if (Math.abs(Math.abs(desiredDelta) - Math.PI) < 0.08) {
    desiredDelta = Math.PI;
  }
  if (Math.abs(desiredDelta) < 0.01) return 0;

  const basePts = plate.shapePath.map(holeGridPos);
  const obstacleBolts: Array<{ hole: number; x: number; y: number }> = [];
  for (let h = 0; h < HOLE_COUNT; h++) {
    if (bolts[h] === 1 && h !== pivotHole) {
      obstacleBolts.push({ hole: h, ...holeGridPos(h) });
    }
  }

  const steps = Math.max(12, Math.ceil(Math.abs(desiredDelta) / 0.035));
  let safeAngle = 0;

  for (let s = 1; s <= steps; s++) {
    const theta = (desiredDelta * s) / steps;
    const rotPts = basePts.map((pt) => rotatePoint(pt, pivot, theta));
    let hit = false;
    for (const obs of obstacleBolts) {
      let overlappingAtZero = false;
      for (let i = 0; i < basePts.length - 1; i++) {
        if (
          distPointToSegment(
            obs.x,
            obs.y,
            basePts[i].x,
            basePts[i].y,
            basePts[i + 1].x,
            basePts[i + 1].y
          ) <= BAR_COLLISION_RADIUS
        ) {
          overlappingAtZero = true;
          break;
        }
      }
      if (overlappingAtZero) continue;

      for (let i = 0; i < rotPts.length - 1; i++) {
        if (
          distPointToSegment(
            obs.x,
            obs.y,
            rotPts[i].x,
            rotPts[i].y,
            rotPts[i + 1].x,
            rotPts[i + 1].y
          ) <= BAR_COLLISION_RADIUS
        ) {
          hit = true;
          break;
        }
      }
      if (hit) break;
    }

    if (hit) return safeAngle;
    safeAngle = theta;
  }

  return desiredDelta;
}

function getPlateCoveredHoles(plate: PlateState, bolts: number[]): number[] {
  if (plate.dropped) return [];
  const attached = plate.boltHoles.filter((h) => bolts[h] === 1);
  if (attached.length >= 2) return plate.coveredHoles;
  if (attached.length === 1) {
    const targetAngle = computePlateTargetAngle(plate, bolts);
    const pivot = holeGridPos(attached[0]);
    const rotPts = plate.shapePath.map((h) =>
      rotatePoint(holeGridPos(h), pivot, targetAngle)
    );
    const covered: number[] = [];
    for (let h = 0; h < HOLE_COUNT; h++) {
      if (h === attached[0]) continue;
      const hp = holeGridPos(h);
      for (let i = 0; i < rotPts.length - 1; i++) {
        if (
          distPointToSegment(
            hp.x,
            hp.y,
            rotPts[i].x,
            rotPts[i].y,
            rotPts[i + 1].x,
            rotPts[i + 1].y
          ) <= HOLE_COVER_RADIUS
        ) {
          covered.push(h);
          break;
        }
      }
    }
    return covered;
  }
  return [];
}

function getCoveredHolesSet(plates: PlateState[], bolts?: number[]): Set<number> {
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

interface BarBlueprint {
  boltHoles: number[];
  coveredHoles: number[];
  shapePath: number[];
}

function buildCandidateBarBlueprints(): BarBlueprint[] {
  const list: BarBlueprint[] = [];
  for (let h1 = 0; h1 < HOLE_COUNT; h1++) {
    const r1 = Math.floor(h1 / GRID_SIZE);
    const c1 = h1 % GRID_SIZE;
    for (let h2 = h1 + 1; h2 < HOLE_COUNT; h2++) {
      const r2 = Math.floor(h2 / GRID_SIZE);
      const c2 = h2 % GRID_SIZE;
      const dr = r2 - r1;
      const dc = c2 - c1;
      const absDr = Math.abs(dr);
      const absDc = Math.abs(dc);
      const isOrtho = dr === 0 || dc === 0;
      const isDiag = absDr === absDc;
      if (!isOrtho && !isDiag) continue;
      const span = Math.max(absDr, absDc);
      if (span < 1 || span > 3) continue;

      const stepR = dr === 0 ? 0 : dr / absDr;
      const stepC = dc === 0 ? 0 : dc / absDc;
      const covered: number[] = [];
      for (let s = 1; s < span; s++) {
        covered.push((r1 + s * stepR) * GRID_SIZE + (c1 + s * stepC));
      }
      list.push({
        boltHoles: [h1, h2],
        coveredHoles: covered,
        shapePath: [h1, h2],
      });
    }
  }
  return list;
}

const ALL_BAR_BLUEPRINTS = buildCandidateBarBlueprints();

function isPuzzleSolvable(plates: PlateState[], initialBolts: number[]): boolean {
  const seen = new Set<string>();
  let visited = 0;

  function dfs(bolts: number[], curPlates: PlateState[], depth: number): boolean {
    if (curPlates.every((p) => p.dropped)) return true;
    if (depth >= 24 || visited >= 700) return false;
    visited++;

    const key =
      bolts.join('') + '|' + curPlates.map((p) => (p.dropped ? '1' : '0')).join('');
    if (seen.has(key)) return false;
    seen.add(key);

    const covered = getCoveredHolesSet(curPlates, bolts);
    const moves: Array<{ nextBolts: number[]; nextPlates: PlateState[]; score: number }> = [];

    for (let f = 0; f < HOLE_COUNT; f++) {
      if (bolts[f] !== 1 || covered.has(f)) continue;
      for (let t = 0; t < HOLE_COUNT; t++) {
        if (bolts[t] !== 0 || covered.has(t)) continue;
        const nextBolts = [...bolts];
        nextBolts[f] = 0;
        nextBolts[t] = 1;
        const nextPlates = curPlates.map((p) => {
          if (p.dropped) return p;
          const stillPinned = p.boltHoles.some((h) => nextBolts[h] === 1);
          return stillPinned ? p : { ...p, dropped: true };
        });
        const droppedDiff =
          nextPlates.filter((p) => p.dropped).length -
          curPlates.filter((p) => p.dropped).length;
        const freedDiff =
          curPlates.reduce((acc, p) => acc + p.boltHoles.filter((h) => bolts[h] === 1).length, 0) -
          nextPlates.reduce(
            (acc, p) =>
              acc + (p.dropped ? 0 : p.boltHoles.filter((h) => nextBolts[h] === 1).length),
            0
          );
        moves.push({ nextBolts, nextPlates, score: droppedDiff * 4 + freedDiff });
      }
    }

    moves.sort((a, b) => b.score - a.score);
    for (const m of moves.slice(0, 18)) {
      if (dfs(m.nextBolts, m.nextPlates, depth + 1)) return true;
    }
    return false;
  }

  return dfs(initialBolts, plates, 0);
}

function buildPuzzleFromSeed(
  seed: number,
  difficulty: 'easy' | 'medium' | 'hard'
): { plates: PlateState[]; bolts: number[] } {
  const targetPlates = difficulty === 'easy' ? 4 : difficulty === 'hard' ? 8 : 6;
  const maxBolts = difficulty === 'easy' ? 9 : difficulty === 'hard' ? 12 : 11;
  const minOpenHoles = difficulty === 'hard' ? 3 : 4;

  const span2Plus = ALL_BAR_BLUEPRINTS.filter((b) => b.coveredHoles.length >= 1);
  const span1 = ALL_BAR_BLUEPRINTS.filter((b) => b.coveredHoles.length === 0);

  for (let attempt = 0; attempt < 50; attempt++) {
    const rng = mulberry32(seed + attempt * 9973);
    const colors = [...PALETTE];
    for (let i = colors.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [colors[i], colors[j]] = [colors[j], colors[i]];
    }

    const chosen: BarBlueprint[] = [];
    const usedPairs = new Set<string>();
    const bolts = new Array<number>(HOLE_COUNT).fill(0);

    for (let pIdx = 0; pIdx < targetPlates * 4 && chosen.length < targetPlates; pIdx++) {
      const pool = rng() < 0.78 ? span2Plus : span1;
      const bp = pool[Math.floor(rng() * pool.length)];
      const pairKey = bp.boltHoles.join('-');
      if (usedPairs.has(pairKey)) continue;
      if (bp.coveredHoles.some((ch) => bolts[ch] === 1)) continue;

      let candidateBoltCount = bolts.reduce((a, b) => a + b, 0);
      for (const bh of bp.boltHoles) {
        if (bolts[bh] === 0) candidateBoltCount++;
      }
      if (candidateBoltCount > maxBolts) continue;

      usedPairs.add(pairKey);
      chosen.push(bp);
      for (const bh of bp.boltHoles) {
        bolts[bh] = 1;
      }
    }

    if (chosen.length < targetPlates) continue;

    for (let i = 0; i < chosen.length; i++) {
      if (rng() < 0.2) {
        const bp = chosen[i];
        const attached = bp.boltHoles.filter((h) => bolts[h] === 1);
        if (attached.length >= 2) {
          const hDrop = attached[Math.floor(rng() * attached.length)];
          const neededElsewhere = chosen.some(
            (other, oi) =>
              oi !== i &&
              other.boltHoles.includes(hDrop) &&
              other.boltHoles.filter((h) => bolts[h] === 1).length <= 1
          );
          if (!neededElsewhere) {
            bolts[hDrop] = 0;
          }
        }
      }
    }

    const plates: PlateState[] = chosen.map((bp, idx) => ({
      id: `plate-${idx}`,
      color: colors[idx % colors.length],
      layer: idx % 3,
      boltHoles: [...bp.boltHoles],
      coveredHoles: [...bp.coveredHoles],
      shapePath: [...bp.shapePath],
      dropped: false,
    }));

    if (plates.some((p) => p.boltHoles.every((h) => bolts[h] === 0))) continue;
    const covered = getCoveredHolesSet(plates, bolts);
    const openCount = bolts.filter((v, h) => v === 0 && !covered.has(h)).length;
    if (openCount < minOpenHoles) continue;

    if (isPuzzleSolvable(plates, bolts)) {
      return { plates, bolts };
    }
  }

  const fallbackPlates: PlateState[] = [
    { id: 'plate-0', color: 'amber', layer: 0, boltHoles: [5, 7], coveredHoles: [6], shapePath: [5, 7], dropped: false },
    { id: 'plate-1', color: 'sky', layer: 1, boltHoles: [1, 9], coveredHoles: [5], shapePath: [1, 9], dropped: false },
    { id: 'plate-2', color: 'rose', layer: 2, boltHoles: [0, 2], coveredHoles: [1], shapePath: [0, 2], dropped: false },
    { id: 'plate-3', color: 'emerald', layer: 0, boltHoles: [9, 11], coveredHoles: [10], shapePath: [9, 11], dropped: false },
  ];
  const fallbackBolts = [1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0];
  return { plates: fallbackPlates, bolts: fallbackBolts };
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

function createBoard(seed: number, difficulty: 'easy' | 'medium' | 'hard'): PlayerBoardState {
  const { plates, bolts } = buildPuzzleFromSeed(seed, difficulty);
  return {
    bolts,
    plates,
    moves: 0,
    history: [],
    finishedAt: null,
  };
}

export const nutsAndBoltsServerGame: ServerGameModule<NutsAndBoltsState, NutsAndBoltsMove> = {
  id: 'nuts-and-bolts',
  name: 'Nuts & Bolts',
  minPlayers: 1,
  maxPlayers: 4,
  createInitialState: (players: PlayerInfo[]): NutsAndBoltsState => {
    const seed = Math.floor(Math.random() * 1_000_000_000) + 1;
    const difficulty = 'medium';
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
  },
  applyMove: (state, playerId, move): MoveResult<NutsAndBoltsState> => {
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

    if (move.type !== 'move_bolt') {
      return { ok: false, error: 'Invalid move type.' };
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
    return {
      ok: true,
      state: {
        ...state,
        boards: nextBoards,
        winnerId: allDropped ? playerId : null,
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
