import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export const GRID_SIZE = 5;
export const CELL_COUNT = GRID_SIZE * GRID_SIZE;

export type ColorWarsTeam = 'blue' | 'red';

export interface ColorWarsCell {
  owner: string | null;
  dots: number; // 0..3
}

export interface ColorWarsState {
  playerIds: [string, string];
  colors: Record<string, ColorWarsTeam>;
  cells: ColorWarsCell[];
  currentPlayerId: string;
  /** How many moves each player has made (first move = place 3 dots on any empty cell) */
  moveCounts: Record<string, number>;
  counts: Record<string, number>; // total dots owned per player
  cellCounts: Record<string, number>; // total cells owned per player
  lastIndex: number | null;
  lastChanged: number[];
  winnerId: string | null;
  statusNote: string;
}

export interface ColorWarsMove {
  index: number;
}

const MAX_EXPLOSION_WAVES = 40;

function computeCounts(cells: ReadonlyArray<ColorWarsCell>, playerIds: [string, string]) {
  const counts: Record<string, number> = { [playerIds[0]]: 0, [playerIds[1]]: 0 };
  const cellCounts: Record<string, number> = { [playerIds[0]]: 0, [playerIds[1]]: 0 };
  for (const c of cells) {
    if (c.owner && c.dots > 0) {
      counts[c.owner] = (counts[c.owner] ?? 0) + c.dots;
      cellCounts[c.owner] = (cellCounts[c.owner] ?? 0) + 1;
    }
  }
  return { counts, cellCounts };
}

export function createInitialState(players: PlayerInfo[]): ColorWarsState {
  const p1 = players[0]?.id ?? 'p1';
  const p2 = players[1]?.id ?? 'p2';
  const cells: ColorWarsCell[] = Array.from({ length: CELL_COUNT }, () => ({
    owner: null,
    dots: 0,
  }));

  return {
    playerIds: [p1, p2],
    colors: { [p1]: 'blue', [p2]: 'red' },
    cells,
    currentPlayerId: p1,
    moveCounts: { [p1]: 0, [p2]: 0 },
    counts: { [p1]: 0, [p2]: 0 },
    cellCounts: { [p1]: 0, [p2]: 0 },
    lastIndex: null,
    lastChanged: [],
    winnerId: null,
    statusNote: 'First move: tap any empty square to drop a 3-dot orb!',
  };
}

function neighborsOf(index: number): number[] {
  const r = Math.floor(index / GRID_SIZE);
  const c = index % GRID_SIZE;
  const list: number[] = [];
  if (r > 0) list.push((r - 1) * GRID_SIZE + c);
  if (r < GRID_SIZE - 1) list.push((r + 1) * GRID_SIZE + c);
  if (c > 0) list.push(r * GRID_SIZE + c - 1);
  if (c < GRID_SIZE - 1) list.push(r * GRID_SIZE + c + 1);
  return list;
}

export function applyMove(
  state: ColorWarsState,
  playerId: string,
  move: ColorWarsMove
): MoveResult<ColorWarsState> {
  if (state.winnerId) {
    return { ok: false, error: 'Game has already ended.' };
  }
  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }

  const { index } = move;
  if (!Number.isInteger(index) || index < 0 || index >= CELL_COUNT) {
    return { ok: false, error: 'Invalid square.' };
  }

  const isFirstMove = (state.moveCounts[playerId] ?? 0) === 0;
  const target = state.cells[index];

  if (isFirstMove) {
    if (target.owner !== null) {
      return { ok: false, error: 'Pick an empty square for your starting orb.' };
    }
  } else {
    if (target.owner !== playerId) {
      return { ok: false, error: 'Tap one of your own colored squares.' };
    }
  }

  const cells = state.cells.map((c) => ({ owner: c.owner, dots: c.dots }));
  const changed = new Set<number>([index]);
  let explosions = 0;

  if (isFirstMove) {
    cells[index] = { owner: playerId, dots: 3 };
  } else {
    cells[index].dots += 1;
    // Trigger chain-reaction explosions
    for (let wave = 0; wave < MAX_EXPLOSION_WAVES; wave++) {
      const bursting: number[] = [];
      for (let i = 0; i < CELL_COUNT; i++) {
        if (cells[i].dots >= 4) bursting.push(i);
      }
      if (bursting.length === 0) break;

      for (const idx of bursting) {
        explosions++;
        cells[idx] = { owner: null, dots: 0 };
        changed.add(idx);
        for (const nb of neighborsOf(idx)) {
          cells[nb] = { owner: playerId, dots: cells[nb].dots + 1 };
          changed.add(nb);
        }
      }

      // Check early elimination during chain reaction
      const mid = computeCounts(cells, state.playerIds);
      const opponentId = state.playerIds[0] === playerId ? state.playerIds[1] : state.playerIds[0];
      if ((state.moveCounts[opponentId] ?? 0) > 0 && mid.cellCounts[opponentId] === 0) {
        // Clamp any remaining >=4 cells visually to 3
        for (let i = 0; i < CELL_COUNT; i++) {
          if (cells[i].dots > 3) cells[i].dots = 3;
        }
        break;
      }
    }
    // Safety clamp if wave cap hit
    for (let i = 0; i < CELL_COUNT; i++) {
      if (cells[i].dots > 3) cells[i].dots = 3;
      if (cells[i].dots === 0) cells[i].owner = null;
    }
  }

  const moveCounts = {
    ...state.moveCounts,
    [playerId]: (state.moveCounts[playerId] ?? 0) + 1,
  };
  const { counts, cellCounts } = computeCounts(cells, state.playerIds);
  const opponentId = state.playerIds[0] === playerId ? state.playerIds[1] : state.playerIds[0];
  const bothMoved = state.playerIds.every((pid) => (moveCounts[pid] ?? 0) > 0);

  let winnerId: string | null = null;
  let statusNote = isFirstMove
    ? 'Starting 3-dot orb placed!'
    : explosions > 0
    ? `Boom! ${explosions} explosion${explosions > 1 ? 's' : ''}!`
    : 'Orb powered up!';

  if (bothMoved && cellCounts[opponentId] === 0) {
    winnerId = playerId;
    statusNote = 'All opponent orbs captured — victory!';
  } else if (!bothMoved) {
    statusNote = 'Opponent’s first move: drop a 3-dot orb on any empty square!';
  }

  return {
    ok: true,
    state: {
      ...state,
      cells,
      currentPlayerId: winnerId ? playerId : opponentId,
      moveCounts,
      counts,
      cellCounts,
      lastIndex: index,
      lastChanged: Array.from(changed),
      winnerId,
      statusNote,
    },
  };
}

export function evaluateOutcome(state: ColorWarsState): GameOutcome {
  if (state.winnerId) {
    return { status: 'won', winnerId: state.winnerId };
  }
  return { status: 'ongoing' };
}

export const colorWarsServerGame: ServerGameModule<ColorWarsState, ColorWarsMove> = {
  id: 'color-wars',
  name: 'Color Wars',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState: (players) => createInitialState(players),
  applyMove: applyMove,
  evaluateOutcome,
};
