import type { GameOutcome, MoveResult } from '../../types/game';
import type { Player } from '../../types/player';
import type { Difficulty } from '../../types/room';

export const WALL_TOP = 1;
export const WALL_RIGHT = 2;
export const WALL_BOTTOM = 4;
export const WALL_LEFT = 8;

export type MazeDir = 'U' | 'R' | 'D' | 'L';

export interface MazePlayerProgress {
  pos: number;
  steps: number;
  trail: number[];
  finishedAt: number | null;
}

export interface MazeState {
  phase: 'simultaneous';
  seed: number;
  difficulty: Difficulty;
  size: number;
  walls: number[];
  start: number;
  goal: number;
  playerIds: string[];
  progress: Record<string, MazePlayerProgress>;
  winnerId: string | null;
  playerStatuses: Record<string, string>;
  currentPlayerId: string;
}

export type MazeMove =
  | { type: 'step'; dir: MazeDir }
  | { type: 'move_to'; target: number };

export function getMazeSize(difficulty: Difficulty): number {
  if (difficulty === 'easy') return 11;
  if (difficulty === 'hard') return 23;
  return 17;
}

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

export function generateMaze(size: number, seed: number): number[] {
  const rng = mulberry32(seed);
  const total = size * size;
  const walls = new Array<number>(total).fill(
    WALL_TOP | WALL_RIGHT | WALL_BOTTOM | WALL_LEFT
  );
  const visited = new Uint8Array(total);
  const stack: number[] = [0];
  visited[0] = 1;

  const dirs = [
    { dr: -1, dc: 0, wall: WALL_TOP, opp: WALL_BOTTOM },
    { dr: 0, dc: 1, wall: WALL_RIGHT, opp: WALL_LEFT },
    { dr: 1, dc: 0, wall: WALL_BOTTOM, opp: WALL_TOP },
    { dr: 0, dc: -1, wall: WALL_LEFT, opp: WALL_RIGHT },
  ];

  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const r = Math.floor(cur / size);
    const c = cur % size;
    const neighbors: Array<{ next: number; wall: number; opp: number }> = [];

    for (const d of dirs) {
      const nr = r + d.dr;
      const nc = c + d.dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
        const next = nr * size + nc;
        if (!visited[next]) {
          neighbors.push({ next, wall: d.wall, opp: d.opp });
        }
      }
    }

    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }

    const chosen = neighbors[Math.floor(rng() * neighbors.length)];
    walls[cur] &= ~chosen.wall;
    walls[chosen.next] &= ~chosen.opp;
    visited[chosen.next] = 1;
    stack.push(chosen.next);
  }

  return walls;
}

function buildStatuses(
  size: number,
  goal: number,
  playerIds: string[],
  progress: Record<string, MazePlayerProgress>
): Record<string, string> {
  const maxDist = (size - 1) * 2;
  const gr = Math.floor(goal / size);
  const gc = goal % size;
  const statuses: Record<string, string> = {};
  for (const pid of playerIds) {
    const p = progress[pid];
    if (!p) continue;
    if (p.pos === goal) {
      statuses[pid] = `Escaped (${p.steps} steps)`;
    } else {
      const r = Math.floor(p.pos / size);
      const c = p.pos % size;
      const dist = Math.abs(gr - r) + Math.abs(gc - c);
      const pct = Math.max(0, Math.min(99, Math.round(((maxDist - dist) / maxDist) * 100)));
      statuses[pid] = `${pct}% · ${p.steps} steps`;
    }
  }
  return statuses;
}

export function createInitialState(
  players: Player[],
  difficulty: Difficulty = 'medium',
  customSeed?: number
): MazeState {
  const size = getMazeSize(difficulty);
  const seed = customSeed ?? Math.floor(Math.random() * 1_000_000_000) + 1;
  const walls = generateMaze(size, seed);
  const start = 0;
  const goal = size * size - 1;
  const playerIds = players.map((p) => p.id);
  const progress: Record<string, MazePlayerProgress> = {};
  for (const pid of playerIds) {
    progress[pid] = { pos: start, steps: 0, trail: [start], finishedAt: null };
  }
  return {
    phase: 'simultaneous',
    seed,
    difficulty,
    size,
    walls,
    start,
    goal,
    playerIds,
    progress,
    winnerId: null,
    playerStatuses: buildStatuses(size, goal, playerIds, progress),
    currentPlayerId: playerIds[0] ?? '',
  };
}

function stepOnce(
  walls: number[],
  size: number,
  pos: number,
  dir: MazeDir
): number | null {
  const w = walls[pos];
  const r = Math.floor(pos / size);
  const c = pos % size;
  if (dir === 'U' && !(w & WALL_TOP) && r > 0) return (r - 1) * size + c;
  if (dir === 'R' && !(w & WALL_RIGHT) && c < size - 1) return r * size + (c + 1);
  if (dir === 'D' && !(w & WALL_BOTTOM) && r < size - 1) return (r + 1) * size + c;
  if (dir === 'L' && !(w & WALL_LEFT) && c > 0) return r * size + (c - 1);
  return null;
}

export function applyMove(
  state: MazeState,
  playerId: string,
  move: MazeMove
): MoveResult<MazeState> {
  if (state.winnerId) {
    return { ok: false, error: 'Maze race has already finished.' };
  }
  const cur = state.progress[playerId];
  if (!cur) {
    return { ok: false, error: 'Player not found in maze.' };
  }

  let nextPos = cur.pos;
  const addedTrail: number[] = [];
  let stepsAdded = 0;

  if (move.type === 'step') {
    const nxt = stepOnce(state.walls, state.size, cur.pos, move.dir);
    if (nxt === null) {
      return { ok: false, error: 'Blocked by a wall.' };
    }
    nextPos = nxt;
    addedTrail.push(nxt);
    stepsAdded = 1;
  } else if (move.type === 'move_to') {
    const target = move.target;
    if (!Number.isInteger(target) || target < 0 || target >= state.size * state.size) {
      return { ok: false, error: 'Invalid target cell.' };
    }
    if (target === cur.pos) {
      return { ok: false, error: 'Already at that cell.' };
    }
    const r1 = Math.floor(cur.pos / state.size);
    const c1 = cur.pos % state.size;
    const r2 = Math.floor(target / state.size);
    const c2 = target % state.size;
    if (r1 !== r2 && c1 !== c2) {
      return { ok: false, error: 'Can only glide along a straight corridor.' };
    }
    const dir: MazeDir =
      r2 < r1 ? 'U' : r2 > r1 ? 'D' : c2 > c1 ? 'R' : 'L';
    let walker = cur.pos;
    const dist = Math.abs(r2 - r1) + Math.abs(c2 - c1);
    for (let i = 0; i < dist; i++) {
      const nxt = stepOnce(state.walls, state.size, walker, dir);
      if (nxt === null) {
        return { ok: false, error: 'Wall blocks that corridor path.' };
      }
      walker = nxt;
      addedTrail.push(walker);
      stepsAdded++;
    }
    nextPos = walker;
  } else {
    return { ok: false, error: 'Unknown move.' };
  }

  const nextTrail = [...cur.trail, ...addedTrail].slice(-60);
  const reachedGoal = nextPos === state.goal;
  const nextProgress = {
    ...state.progress,
    [playerId]: {
      pos: nextPos,
      steps: cur.steps + stepsAdded,
      trail: nextTrail,
      finishedAt: reachedGoal ? Date.now() : null,
    },
  };

  return {
    ok: true,
    state: {
      ...state,
      progress: nextProgress,
      winnerId: reachedGoal ? playerId : null,
      playerStatuses: buildStatuses(state.size, state.goal, state.playerIds, nextProgress),
    },
  };
}

export function evaluateOutcome(state: MazeState): GameOutcome {
  if (state.winnerId) {
    return { status: 'won', winnerId: state.winnerId };
  }
  return { status: 'ongoing' };
}
