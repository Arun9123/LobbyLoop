import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export type Mark = 'X' | 'O';

export interface TicTacToeState {
  board: Array<string | null>;
  players: [string, string];
  marks: Record<string, Mark>;
  currentPlayerId: string;
  moveCount: number;
  lastMoveIndex: number | null;
}

export interface TicTacToeMove {
  index: number;
}

const WIN_LINES: ReadonlyArray<[number, number, number]> = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function createInitialState(players: PlayerInfo[]): TicTacToeState {
  const [p1, p2] = players;
  return {
    board: Array(9).fill(null),
    players: [p1.id, p2.id],
    marks: {
      [p1.id]: 'X',
      [p2.id]: 'O',
    },
    currentPlayerId: p1.id,
    moveCount: 0,
    lastMoveIndex: null,
  };
}

export function evaluateOutcome(state: TicTacToeState): GameOutcome {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    const cell = state.board[a];
    if (cell && cell === state.board[b] && cell === state.board[c]) {
      return {
        status: 'won',
        winnerId: cell,
        winningLine: [...line],
      };
    }
  }

  if (state.moveCount >= 9) {
    return { status: 'draw' };
  }

  return { status: 'ongoing' };
}

export function applyMove(
  state: TicTacToeState,
  playerId: string,
  move: TicTacToeMove
): MoveResult<TicTacToeState> {
  if (evaluateOutcome(state).status !== 'ongoing') {
    return { ok: false, error: 'Game has already finished.' };
  }

  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }

  const index = move?.index;
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index > 8) {
    return { ok: false, error: 'Invalid cell index.' };
  }

  if (state.board[index] !== null) {
    return { ok: false, error: 'Cell is already occupied.' };
  }

  const nextBoard = [...state.board];
  nextBoard[index] = playerId;
  const nextPlayerId = state.players[0] === playerId ? state.players[1] : state.players[0];

  return {
    ok: true,
    state: {
      ...state,
      board: nextBoard,
      currentPlayerId: nextPlayerId,
      moveCount: state.moveCount + 1,
      lastMoveIndex: index,
    },
  };
}

export const ticTacToeServerGame: ServerGameModule<TicTacToeState, TicTacToeMove> = {
  id: 'tic-tac-toe',
  name: 'Tic-Tac-Toe',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState,
  applyMove,
  evaluateOutcome,
};
