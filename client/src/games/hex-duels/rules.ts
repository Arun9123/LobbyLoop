import type { GameOutcome, MoveResult } from '../../types/game';
import type { Player } from '../../types/player';

export const HEX_SIZE = 9;
export type HexColor = 'blue' | 'red';

export interface HexDuelsState {
  size: number;
  board: Array<HexColor | null>; // length size * size
  colors: Record<string, HexColor>;
  playerIds: string[];
  currentPlayerId: string;
  moveCount: number;
  lastMoveIndex: number | null;
  swapped: boolean;
  winnerId: string | null;
  winningLine: number[];
}

export type HexDuelsMove =
  | { type: 'place'; index: number }
  | { type: 'swap' };

const NEIGHBOR_DELTAS: ReadonlyArray<[number, number]> = [
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
];

export function getHexNeighbors(index: number, size: number = HEX_SIZE): number[] {
  const r = Math.floor(index / size);
  const c = index % size;
  const out: number[] = [];
  for (const [dr, dc] of NEIGHBOR_DELTAS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
      out.push(nr * size + nc);
    }
  }
  return out;
}

/**
 * Returns the connected winning path of indices for `color`, or null if not yet connected.
 * Blue connects Top (row 0) <-> Bottom (row size-1).
 * Red connects Left (col 0) <-> Right (col size-1).
 */
export function findWinningPath(
  board: Array<HexColor | null>,
  color: HexColor,
  size: number = HEX_SIZE
): number[] | null {
  const total = size * size;
  const parent = new Int16Array(total).fill(-1);
  const visited = new Uint8Array(total);
  const queue: number[] = [];

  for (let i = 0; i < size; i++) {
    const startIdx = color === 'blue' ? i : i * size;
    if (board[startIdx] === color) {
      visited[startIdx] = 1;
      parent[startIdx] = -2; // sentinel for start edge
      queue.push(startIdx);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const r = Math.floor(cur / size);
    const c = cur % size;
    const isTarget =
      color === 'blue' ? r === size - 1 : c === size - 1;
    if (isTarget) {
      const path: number[] = [];
      let trace = cur;
      while (trace >= 0) {
        path.push(trace);
        trace = parent[trace];
      }
      return path.reverse();
    }

    for (const nxt of getHexNeighbors(cur, size)) {
      if (!visited[nxt] && board[nxt] === color) {
        visited[nxt] = 1;
        parent[nxt] = cur;
        queue.push(nxt);
      }
    }
  }

  return null;
}

export function createInitialState(players: Player[]): HexDuelsState {
  const p1 = players[0]?.id ?? 'p1';
  const p2 = players[1]?.id ?? 'p2';
  return {
    size: HEX_SIZE,
    board: new Array<HexColor | null>(HEX_SIZE * HEX_SIZE).fill(null),
    colors: { [p1]: 'blue', [p2]: 'red' },
    playerIds: [p1, p2],
    currentPlayerId: p1,
    moveCount: 0,
    lastMoveIndex: null,
    swapped: false,
    winnerId: null,
    winningLine: [],
  };
}

export function applyMove(
  state: HexDuelsState,
  playerId: string,
  move: HexDuelsMove
): MoveResult<HexDuelsState> {
  if (state.winnerId) {
    return { ok: false, error: 'Game has already finished.' };
  }
  if (playerId !== state.currentPlayerId) {
    return { ok: false, error: 'It is not your turn.' };
  }

  const otherPlayerId =
    state.playerIds.find((id) => id !== playerId) ?? state.playerIds[0];

  if (move.type === 'swap') {
    if (state.moveCount !== 1 || state.swapped) {
      return { ok: false, error: 'Pie swap is only available on turn 2.' };
    }
    const swappedColors: Record<string, HexColor> = {
      [playerId]: state.colors[otherPlayerId],
      [otherPlayerId]: state.colors[playerId],
    };
    return {
      ok: true,
      state: {
        ...state,
        colors: swappedColors,
        currentPlayerId: otherPlayerId,
        moveCount: state.moveCount + 1,
        swapped: true,
      },
    };
  }

  if (move.type !== 'place') {
    return { ok: false, error: 'Invalid move.' };
  }

  const idx = move.index;
  if (!Number.isInteger(idx) || idx < 0 || idx >= state.board.length) {
    return { ok: false, error: 'Invalid hex cell.' };
  }
  if (state.board[idx] !== null) {
    return { ok: false, error: 'That hex is already occupied.' };
  }

  const myColor = state.colors[playerId];
  const nextBoard = [...state.board];
  nextBoard[idx] = myColor;

  const winPath = findWinningPath(nextBoard, myColor, state.size);
  return {
    ok: true,
    state: {
      ...state,
      board: nextBoard,
      currentPlayerId: winPath ? playerId : otherPlayerId,
      moveCount: state.moveCount + 1,
      lastMoveIndex: idx,
      winnerId: winPath ? playerId : null,
      winningLine: winPath ?? [],
    },
  };
}

export function evaluateOutcome(state: HexDuelsState): GameOutcome {
  if (state.winnerId) {
    return {
      status: 'won',
      winnerId: state.winnerId,
      winningLine: state.winningLine,
    };
  }
  return { status: 'ongoing' };
}
