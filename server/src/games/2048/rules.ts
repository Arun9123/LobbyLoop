import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export const GRID_SIZE = 4;
export type SlideDir = 'U' | 'R' | 'D' | 'L';

export interface Player2048Board {
  grid: number[];
  score: number;
  moves: number;
  reached2048: boolean;
  endlessMode: boolean;
  finished: boolean;
  gameOver: boolean;
  rngStep: number;
}

export interface Game2048State {
  phase: 'simultaneous';
  seed: number;
  playerIds: string[];
  boards: Record<string, Player2048Board>;
  winnerId: string | null;
  isDraw: boolean;
  playerStatuses: Record<string, string>;
  currentPlayerId: string;
}

export type Game2048Move =
  | { type: 'slide'; dir: SlideDir }
  | { type: 'continue_endless' }
  | { type: 'finish' }
  | { type: 'restart' };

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

function spawnTile(grid: number[], seed: number, step: number): number[] {
  const empty: number[] = [];
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] === 0) empty.push(i);
  }
  if (empty.length === 0) return grid;
  const rng = mulberry32(seed + step * 7919);
  const idx = empty[Math.floor(rng() * empty.length)];
  const val = rng() < 0.9 ? 2 : 4;
  const next = [...grid];
  next[idx] = val;
  return next;
}

function hasValidMove(grid: number[]): boolean {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const v = grid[r * GRID_SIZE + c];
      if (v === 0) return true;
      if (c + 1 < GRID_SIZE && grid[r * GRID_SIZE + c + 1] === v) return true;
      if (r + 1 < GRID_SIZE && grid[(r + 1) * GRID_SIZE + c] === v) return true;
    }
  }
  return false;
}

function slideLine(line: number[]): { next: number[]; gained: number; changed: boolean } {
  const nonZero = line.filter((v) => v !== 0);
  const merged: number[] = [];
  let gained = 0;

  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      gained += val;
      i++;
    } else {
      merged.push(nonZero[i]);
    }
  }

  while (merged.length < GRID_SIZE) merged.push(0);
  const changed = line.some((v, idx) => v !== merged[idx]);
  return { next: merged, gained, changed };
}

function applySlide(
  grid: number[],
  dir: SlideDir
): { grid: number[]; gained: number; changed: boolean } {
  const next = [...grid];
  let totalGained = 0;
  let anyChanged = false;

  for (let i = 0; i < GRID_SIZE; i++) {
    const indices: number[] = [];
    for (let j = 0; j < GRID_SIZE; j++) {
      if (dir === 'L') indices.push(i * GRID_SIZE + j);
      else if (dir === 'R') indices.push(i * GRID_SIZE + (GRID_SIZE - 1 - j));
      else if (dir === 'U') indices.push(j * GRID_SIZE + i);
      else indices.push((GRID_SIZE - 1 - j) * GRID_SIZE + i);
    }
    const line = indices.map((idx) => grid[idx]);
    const res = slideLine(line);
    if (res.changed) anyChanged = true;
    totalGained += res.gained;
    indices.forEach((idx, k) => {
      next[idx] = res.next[k];
    });
  }

  return { grid: next, gained: totalGained, changed: anyChanged };
}

function createBoard(seed: number): Player2048Board {
  let grid = new Array<number>(GRID_SIZE * GRID_SIZE).fill(0);
  grid = spawnTile(grid, seed, 1);
  grid = spawnTile(grid, seed, 2);
  return {
    grid,
    score: 0,
    moves: 0,
    reached2048: false,
    endlessMode: false,
    finished: false,
    gameOver: false,
    rngStep: 3,
  };
}

function buildStatuses(
  playerIds: string[],
  boards: Record<string, Player2048Board>
): Record<string, string> {
  const statuses: Record<string, string> = {};
  for (const pid of playerIds) {
    const b = boards[pid];
    if (!b) continue;
    const maxTile = Math.max(...b.grid);
    if (b.reached2048) {
      statuses[pid] = `2048! · ${b.score} pts`;
    } else if (b.gameOver) {
      statuses[pid] = `Locked (${maxTile}) · ${b.score} pts`;
    } else {
      statuses[pid] = `Best ${maxTile} · ${b.score} pts`;
    }
  }
  return statuses;
}

export const game2048ServerGame: ServerGameModule<Game2048State, Game2048Move> = {
  id: '2048',
  name: '2048',
  minPlayers: 1,
  maxPlayers: 4,
  createInitialState: (players: PlayerInfo[]): Game2048State => {
    const seed = Math.floor(Math.random() * 1_000_000_000) + 1;
    const playerIds = players.map((p) => p.id);
    const boards: Record<string, Player2048Board> = {};
    for (const pid of playerIds) {
      boards[pid] = createBoard(seed);
    }
    return {
      phase: 'simultaneous',
      seed,
      playerIds,
      boards,
      winnerId: null,
      isDraw: false,
      playerStatuses: buildStatuses(playerIds, boards),
      currentPlayerId: playerIds[0] ?? '',
    };
  },
  applyMove: (state, playerId, move): MoveResult<Game2048State> => {
    if (state.winnerId || state.isDraw) {
      return { ok: false, error: 'Match already finished.' };
    }
    const board = state.boards[playerId];
    if (!board) {
      return { ok: false, error: 'Player board not found.' };
    }

    const isSolo = state.playerIds.length === 1;

    if (move.type === 'restart') {
      if (!isSolo) {
        return { ok: false, error: 'Cannot restart mid-race in multiplayer.' };
      }
      const nextBoards = {
        ...state.boards,
        [playerId]: createBoard(state.seed + board.moves + 17),
      };
      return {
        ok: true,
        state: {
          ...state,
          boards: nextBoards,
          playerStatuses: buildStatuses(state.playerIds, nextBoards),
        },
      };
    }

    if (move.type === 'continue_endless') {
      if (!board.reached2048 || board.endlessMode) {
        return { ok: false, error: 'Endless mode not available.' };
      }
      const nextBoard: Player2048Board = { ...board, endlessMode: true };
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

    if (move.type === 'finish') {
      if (!board.reached2048) {
        return { ok: false, error: 'Reach 2048 first to claim victory.' };
      }
      const nextBoard: Player2048Board = { ...board, finished: true };
      const nextBoards = { ...state.boards, [playerId]: nextBoard };
      return {
        ok: true,
        state: {
          ...state,
          boards: nextBoards,
          winnerId: playerId,
          playerStatuses: buildStatuses(state.playerIds, nextBoards),
        },
      };
    }

    if (move.type !== 'slide') {
      return { ok: false, error: 'Invalid move.' };
    }
    if (board.gameOver || board.finished) {
      return { ok: false, error: 'No moves remaining.' };
    }

    const slid = applySlide(board.grid, move.dir);
    if (!slid.changed) {
      return { ok: false, error: 'Tiles cannot slide that way.' };
    }

    const spawned = spawnTile(slid.grid, state.seed, board.rngStep);
    const reached2048Now = board.reached2048 || spawned.some((v) => v >= 2048);
    const gameOverNow = !hasValidMove(spawned);

    const nextBoard: Player2048Board = {
      grid: spawned,
      score: board.score + slid.gained,
      moves: board.moves + 1,
      reached2048: reached2048Now,
      endlessMode: board.endlessMode,
      finished: !isSolo && reached2048Now,
      gameOver: gameOverNow,
      rngStep: board.rngStep + 1,
    };

    const nextBoards = { ...state.boards, [playerId]: nextBoard };

    let winnerId: string | null = null;
    let isDraw = false;

    if (!isSolo && reached2048Now) {
      winnerId = playerId;
    } else if (isSolo && gameOverNow && reached2048Now) {
      winnerId = playerId;
    } else if (!isSolo && state.playerIds.every((id) => nextBoards[id].gameOver)) {
      let bestScore = -1;
      let leaders: string[] = [];
      for (const id of state.playerIds) {
        const sc = nextBoards[id].score;
        if (sc > bestScore) {
          bestScore = sc;
          leaders = [id];
        } else if (sc === bestScore) {
          leaders.push(id);
        }
      }
      if (leaders.length === 1) winnerId = leaders[0];
      else isDraw = true;
    }

    return {
      ok: true,
      state: {
        ...state,
        boards: nextBoards,
        winnerId,
        isDraw,
        playerStatuses: buildStatuses(state.playerIds, nextBoards),
      },
    };
  },
  evaluateOutcome: (state): GameOutcome => {
    if (state.winnerId) {
      return { status: 'won', winnerId: state.winnerId };
    }
    if (state.isDraw) {
      return { status: 'draw' };
    }
    return { status: 'ongoing' };
  },
};
