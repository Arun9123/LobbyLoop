import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';
type Difficulty = 'easy' | 'medium' | 'hard';

export const HOLE_COUNT = 9;
export const TOTAL_WAVES = 20;

export type TargetKind = 'mole' | 'gold' | 'bomb';

export interface HammerTarget {
  hole: number;
  kind: TargetKind;
}

export interface HammerWave {
  index: number;
  targets: HammerTarget[];
  durationMs: number;
}

export interface PlayerHammerBoard {
  score: number;
  combo: number;
  maxCombo: number;
  hits: number;
  bombsHit: number;
  currentWave: number;
  hitHoles: number[]; // holes already hit in current wave
  finished: boolean;
}

export interface HammerHitState {
  phase: 'simultaneous';
  seed: number;
  difficulty: Difficulty;
  playerIds: string[];
  waves: HammerWave[];
  boards: Record<string, PlayerHammerBoard>;
  winnerId: string | null;
  isDraw: boolean;
  playerStatuses: Record<string, string>;
  currentPlayerId: string;
}

export type HammerHitMove =
  | { type: 'whack'; waveIndex: number; hole: number }
  | { type: 'advance_wave'; waveIndex: number }
  | { type: 'finish' };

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

export function generateWaves(seed: number, difficulty: Difficulty = 'medium'): HammerWave[] {
  const rng = mulberry32(seed);
  const baseMs = difficulty === 'easy' ? 1650 : difficulty === 'hard' ? 1050 : 1320;
  const minMs = difficulty === 'easy' ? 1150 : difficulty === 'hard' ? 680 : 880;
  const waves: HammerWave[] = [];

  for (let i = 0; i < TOTAL_WAVES; i++) {
    const used = new Set<number>();
    const targets: HammerTarget[] = [];

    // Primary mole
    const h1 = Math.floor(rng() * HOLE_COUNT);
    used.add(h1);
    const goldChance = i >= 3 ? 0.22 : 0.1;
    targets.push({ hole: h1, kind: rng() < goldChance ? 'gold' : 'mole' });

    // Optional second target (extra mole or decoy bomb)
    if (i >= 2 && rng() < 0.55) {
      let h2 = Math.floor(rng() * HOLE_COUNT);
      while (used.has(h2)) h2 = (h2 + 1) % HOLE_COUNT;
      used.add(h2);
      const isBomb = rng() < 0.55;
      targets.push({ hole: h2, kind: isBomb ? 'bomb' : 'mole' });
    }

    // Optional third bomb on later waves
    if (i >= 8 && rng() < 0.35) {
      let h3 = Math.floor(rng() * HOLE_COUNT);
      while (used.has(h3)) h3 = (h3 + 1) % HOLE_COUNT;
      used.add(h3);
      targets.push({ hole: h3, kind: 'bomb' });
    }

    const durationMs = Math.max(minMs, Math.round(baseMs - i * 24));
    waves.push({ index: i, targets, durationMs });
  }

  return waves;
}

function buildStatuses(boards: Record<string, PlayerHammerBoard>, playerIds: string[]): Record<string, string> {
  const statuses: Record<string, string> = {};
  for (const pid of playerIds) {
    const b = boards[pid];
    statuses[pid] = b.finished ? `Done · ${b.score}` : `Wave ${Math.min(b.currentWave + 1, TOTAL_WAVES)}/${TOTAL_WAVES}`;
  }
  return statuses;
}

export function createInitialState(
  players: PlayerInfo[],
  difficulty: Difficulty = 'medium',
  customSeed?: number
): HammerHitState {
  const seed = customSeed ?? Math.floor(Math.random() * 1_000_000) + 1;
  const playerIds = players.map((p) => p.id);
  const waves = generateWaves(seed, difficulty);
  const boards: Record<string, PlayerHammerBoard> = {};

  for (const pid of playerIds) {
    boards[pid] = {
      score: 0,
      combo: 0,
      maxCombo: 0,
      hits: 0,
      bombsHit: 0,
      currentWave: 0,
      hitHoles: [],
      finished: false,
    };
  }

  return {
    phase: 'simultaneous',
    seed,
    difficulty,
    playerIds,
    waves,
    boards,
    winnerId: null,
    isDraw: false,
    playerStatuses: buildStatuses(boards, playerIds),
    currentPlayerId: playerIds[0] ?? 'p1',
  };
}

function finalizeIfDone(state: HammerHitState, boards: Record<string, PlayerHammerBoard>): HammerHitState {
  const allFinished = state.playerIds.every((pid) => boards[pid].finished);
  let winnerId: string | null = null;
  let isDraw = false;

  if (allFinished) {
    if (state.playerIds.length === 1) {
      winnerId = state.playerIds[0];
    } else {
      let bestScore = -Infinity;
      let leaders: string[] = [];
      for (const pid of state.playerIds) {
        const s = boards[pid].score;
        if (s > bestScore) {
          bestScore = s;
          leaders = [pid];
        } else if (s === bestScore) {
          leaders.push(pid);
        }
      }
      if (leaders.length === 1) {
        winnerId = leaders[0];
      } else {
        isDraw = true;
      }
    }
  }

  return {
    ...state,
    boards,
    winnerId,
    isDraw,
    playerStatuses: buildStatuses(boards, state.playerIds),
  };
}

export function applyMove(
  state: HammerHitState,
  playerId: string,
  move: HammerHitMove
): MoveResult<HammerHitState> {
  const board = state.boards[playerId];
  if (!board) return { ok: false, error: 'Player not found.' };
  if (state.winnerId || state.isDraw) return { ok: false, error: 'Game has already ended.' };
  if (board.finished) return { ok: false, error: 'You have already finished.' };

  if (move.type === 'finish') {
    const nextBoard: PlayerHammerBoard = { ...board, finished: true, currentWave: TOTAL_WAVES };
    return {
      ok: true,
      state: finalizeIfDone(state, { ...state.boards, [playerId]: nextBoard }),
    };
  }

  if (move.type === 'advance_wave') {
    if (move.waveIndex !== board.currentWave) {
      return { ok: true, state };
    }
    const wave = state.waves[board.currentWave];
    const missedPositive = wave?.targets.some(
      (t) => t.kind !== 'bomb' && !board.hitHoles.includes(t.hole)
    );
    const nextWave = board.currentWave + 1;
    const finished = nextWave >= TOTAL_WAVES;
    const nextBoard: PlayerHammerBoard = {
      ...board,
      combo: missedPositive ? 0 : board.combo,
      currentWave: nextWave,
      hitHoles: [],
      finished,
    };
    return {
      ok: true,
      state: finalizeIfDone(state, { ...state.boards, [playerId]: nextBoard }),
    };
  }

  // whack
  if (move.waveIndex !== board.currentWave) {
    return { ok: true, state };
  }
  const wave = state.waves[board.currentWave];
  if (!wave) return { ok: false, error: 'Invalid wave.' };
  if (!Number.isInteger(move.hole) || move.hole < 0 || move.hole >= HOLE_COUNT) {
    return { ok: false, error: 'Invalid hole.' };
  }
  if (board.hitHoles.includes(move.hole)) {
    return { ok: true, state };
  }

  const target = wave.targets.find((t) => t.hole === move.hole);
  const hitHoles = [...board.hitHoles, move.hole];

  if (!target) {
    // Empty hole miss resets combo
    const nextBoard: PlayerHammerBoard = { ...board, combo: 0, hitHoles };
    return {
      ok: true,
      state: finalizeIfDone(state, { ...state.boards, [playerId]: nextBoard }),
    };
  }

  if (target.kind === 'bomb') {
    const nextBoard: PlayerHammerBoard = {
      ...board,
      score: Math.max(0, board.score - 20),
      combo: 0,
      bombsHit: board.bombsHit + 1,
      hitHoles,
    };
    return {
      ok: true,
      state: finalizeIfDone(state, { ...state.boards, [playerId]: nextBoard }),
    };
  }

  const combo = board.combo + 1;
  const multiplier = Math.min(3, 1 + Math.floor((combo - 1) / 4));
  const basePts = target.kind === 'gold' ? 25 : 10;
  const score = board.score + basePts * multiplier;

  const allPositivesHit = wave.targets
    .filter((t) => t.kind !== 'bomb')
    .every((t) => hitHoles.includes(t.hole));

  const nextWave = allPositivesHit ? board.currentWave + 1 : board.currentWave;
  const finished = nextWave >= TOTAL_WAVES;

  const nextBoard: PlayerHammerBoard = {
    ...board,
    score,
    combo,
    maxCombo: Math.max(board.maxCombo, combo),
    hits: board.hits + 1,
    currentWave: nextWave,
    hitHoles: allPositivesHit ? [] : hitHoles,
    finished,
  };

  return {
    ok: true,
    state: finalizeIfDone(state, { ...state.boards, [playerId]: nextBoard }),
  };
}

export function evaluateOutcome(state: HammerHitState): GameOutcome {
  if (state.winnerId) return { status: 'won', winnerId: state.winnerId };
  if (state.isDraw) return { status: 'draw' };
  return { status: 'ongoing' };
}

export const hammerHitServerGame: ServerGameModule<HammerHitState, HammerHitMove> = {
  id: 'hammer-hit',
  name: 'Hammer Hit',
  minPlayers: 1,
  maxPlayers: 4,
  createInitialState: (players) => createInitialState(players),
  applyMove: applyMove,
  evaluateOutcome,
};
