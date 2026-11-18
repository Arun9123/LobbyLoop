import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export const ROWS = 6;
export const COLS = 7;

export type DiscColor = 'coral' | 'amber';

export interface ConnectFourState {
  board: Array<Array<string | null>>;
  players: [string, string];
  colors: Record<string, DiscColor>;
  currentPlayerId: string;
  moveCount: number;
  lastMove: { row: number; col: number; playerId: string } | null;
}

export interface ConnectFourMove {
  col: number;
}

export function createInitialState(players: PlayerInfo[]): ConnectFourState {
  const [p1, p2] = players;
  return {
    board: Array.from({ length: ROWS }, () => Array<string | null>(COLS).fill(null)),
    players: [p1.id, p2.id],
    colors: {
      [p1.id]: 'coral',
      [p2.id]: 'amber',
    },
    currentPlayerId: p1.id,
    moveCount: 0,
    lastMove: null,
  };
}

const DIRECTIONS: ReadonlyArray<[number, number]> = [
  [0, 1],  // horizontal
  [1, 0],  // vertical
  [1, 1],  // diagonal down-right
  [1, -1], // diagonal down-left
];

export function evaluateOutcome(state: ConnectFourState): GameOutcome {
  const { board } = state;

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const player = board[r][c];
      if (!player) continue;

      for (const [dr, dc] of DIRECTIONS) {
        const cells: Array<[number, number]> = [[r, c]];
        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) break;
          if (board[nr][nc] !== player) break;
          cells.push([nr, nc]);
        }

        if (cells.length === 4) {
          return {
            status: 'won',
            winnerId: player,
            winningCells: cells,
          };
        }
      }
    }
  }

  if (state.moveCount >= ROWS * COLS) {
    return { status: 'draw' };
  }

  return { status: 'ongoing' };
}

export function applyMove(
  state: ConnectFourState,
  playerId: string,
  move: ConnectFourMove
): MoveResult<ConnectFourState> {
  if (evaluateOutcome(state).status !== 'ongoing') {
    return { ok: false, error: 'Game has already finished.' };
  }

  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }

  const col = move?.col;
  if (typeof col !== 'number' || !Number.isInteger(col) || col < 0 || col >= COLS) {
    return { ok: false, error: 'Invalid column.' };
  }

  let targetRow = -1;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (state.board[r][col] === null) {
      targetRow = r;
      break;
    }
  }

  if (targetRow === -1) {
    return { ok: false, error: 'Column is full.' };
  }

  const nextBoard = state.board.map((row, rIdx) =>
    rIdx === targetRow ? row.map((cell, cIdx) => (cIdx === col ? playerId : cell)) : row
  );

  const nextPlayerId = state.players[0] === playerId ? state.players[1] : state.players[0];

  return {
    ok: true,
    state: {
      ...state,
      board: nextBoard,
      currentPlayerId: nextPlayerId,
      moveCount: state.moveCount + 1,
      lastMove: { row: targetRow, col, playerId },
    },
  };
}

export const connectFourServerGame: ServerGameModule<ConnectFourState, ConnectFourMove> = {
  id: 'connect-four',
  name: 'Connect 4',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState,
  applyMove,
  evaluateOutcome,
};
