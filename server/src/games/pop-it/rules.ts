import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export const ROW_LENGTHS: ReadonlyArray<number> = [3, 4, 5, 5, 4, 3];
export const TOTAL_BUBBLES = 24;

export type PopItColor = 'blue' | 'red';

export interface PopItState {
  playerIds: [string, string];
  colors: Record<string, PopItColor>;
  /** For each row, true = popped, false = unpopped */
  rows: boolean[][];
  currentPlayerId: string;
  poppedCount: Record<string, number>;
  lastPop: {
    playerId: string;
    row: number;
    startCol: number;
    endCol: number;
  } | null;
  winnerId: string | null;
  statusNote: string;
}

export interface PopItMove {
  row: number;
  startCol: number;
  endCol: number;
}

export function getSegments(row: ReadonlyArray<boolean>): Array<{ start: number; end: number; length: number }> {
  const segs: Array<{ start: number; end: number; length: number }> = [];
  let i = 0;
  while (i < row.length) {
    if (!row[i]) {
      const start = i;
      while (i < row.length && !row[i]) i++;
      segs.push({ start, end: i - 1, length: i - start });
    } else {
      i++;
    }
  }
  return segs;
}

export function countRemainingBubbles(rows: ReadonlyArray<ReadonlyArray<boolean>>): number {
  let count = 0;
  for (const row of rows) {
    for (const popped of row) {
      if (!popped) count++;
    }
  }
  return count;
}

export function createInitialState(players: PlayerInfo[]): PopItState {
  const p1 = players[0]?.id ?? 'p1';
  const p2 = players[1]?.id ?? 'p2';
  const rows = ROW_LENGTHS.map((len) => Array<boolean>(len).fill(false));

  return {
    playerIds: [p1, p2],
    colors: { [p1]: 'blue', [p2]: 'red' },
    rows,
    currentPlayerId: p1,
    poppedCount: { [p1]: 0, [p2]: 0 },
    lastPop: null,
    winnerId: null,
    statusNote: 'Pop 1 or more connected bubbles in a single row. Last bubble loses!',
  };
}

export function applyMove(
  state: PopItState,
  playerId: string,
  move: PopItMove
): MoveResult<PopItState> {
  if (state.winnerId) {
    return { ok: false, error: 'Game has already ended.' };
  }
  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }

  const { row } = move;
  if (!Number.isInteger(row) || row < 0 || row >= state.rows.length) {
    return { ok: false, error: 'Invalid row.' };
  }

  const startCol = Math.min(move.startCol, move.endCol);
  const endCol = Math.max(move.startCol, move.endCol);
  const targetRow = state.rows[row];

  if (
    !Number.isInteger(startCol) ||
    !Number.isInteger(endCol) ||
    startCol < 0 ||
    endCol >= targetRow.length
  ) {
    return { ok: false, error: 'Invalid bubble range.' };
  }

  for (let c = startCol; c <= endCol; c++) {
    if (targetRow[c]) {
      return { ok: false, error: 'Selected bubbles must all be unpopped and connected.' };
    }
  }

  const nextRows = state.rows.map((r, rIdx) =>
    rIdx === row ? r.map((popped, cIdx) => (cIdx >= startCol && cIdx <= endCol ? true : popped)) : [...r]
  );

  const count = endCol - startCol + 1;
  const opponentId = state.playerIds[0] === playerId ? state.playerIds[1] : state.playerIds[0];
  const remaining = countRemainingBubbles(nextRows);

  const nextPoppedCount = {
    ...state.poppedCount,
    [playerId]: (state.poppedCount[playerId] ?? 0) + count,
  };

  if (remaining === 0) {
    return {
      ok: true,
      state: {
        ...state,
        rows: nextRows,
        poppedCount: nextPoppedCount,
        lastPop: { playerId, row, startCol, endCol },
        winnerId: opponentId,
        statusNote: 'Last bubble popped!',
      },
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      rows: nextRows,
      currentPlayerId: opponentId,
      poppedCount: nextPoppedCount,
      lastPop: { playerId, row, startCol, endCol },
      statusNote: `Popped ${count} bubble${count > 1 ? 's' : ''} · ${remaining} left`,
    },
  };
}

export function evaluateOutcome(state: PopItState): GameOutcome {
  if (state.winnerId) {
    return { status: 'won', winnerId: state.winnerId };
  }
  return { status: 'ongoing' };
}

export const popItServerGame: ServerGameModule<PopItState, PopItMove> = {
  id: 'pop-it',
  name: 'Pop It',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState: (players) => createInitialState(players),
  applyMove: applyMove,
  evaluateOutcome,
};
