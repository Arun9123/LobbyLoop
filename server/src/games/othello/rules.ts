import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export const SIZE = 8;

export type OthelloColor = 'dark' | 'emerald';

export interface OthelloState {
  board: Array<Array<string | null>>;
  players: [string, string];
  colors: Record<string, OthelloColor>;
  scores: Record<string, number>;
  currentPlayerId: string;
  lastMove: { r: number; c: number; playerId: string } | null;
  gameOver: boolean;
}

export interface OthelloMove {
  r: number;
  c: number;
}

const DIRS: ReadonlyArray<[number, number]> = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export function getFlips(
  board: Array<Array<string | null>>,
  r: number,
  c: number,
  playerId: string,
  oppId: string
): Array<[number, number]> {
  if (board[r]?.[c] !== null) return [];
  const flips: Array<[number, number]> = [];

  for (const [dr, dc] of DIRS) {
    const line: Array<[number, number]> = [];
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === oppId) {
      line.push([nr, nc]);
      nr += dr;
      nc += dc;
    }
    if (line.length > 0 && nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === playerId) {
      flips.push(...line);
    }
  }

  return flips;
}

export function getValidMoves(
  board: Array<Array<string | null>>,
  playerId: string,
  oppId: string
): OthelloMove[] {
  const moves: OthelloMove[] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (getFlips(board, r, c, playerId, oppId).length > 0) {
        moves.push({ r, c });
      }
    }
  }
  return moves;
}

function countScores(board: Array<Array<string | null>>, p1: string, p2: string): Record<string, number> {
  let s1 = 0;
  let s2 = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === p1) s1++;
      else if (board[r][c] === p2) s2++;
    }
  }
  return { [p1]: s1, [p2]: s2 };
}

export function createInitialState(players: PlayerInfo[]): OthelloState {
  const [p1, p2] = players;
  const board = Array.from({ length: SIZE }, () => Array<string | null>(SIZE).fill(null));
  const mid = SIZE / 2;
  board[mid - 1][mid - 1] = p2.id;
  board[mid - 1][mid] = p1.id;
  board[mid][mid - 1] = p1.id;
  board[mid][mid] = p2.id;

  return {
    board,
    players: [p1.id, p2.id],
    colors: {
      [p1.id]: 'dark',
      [p2.id]: 'emerald',
    },
    scores: { [p1.id]: 2, [p2.id]: 2 },
    currentPlayerId: p1.id,
    lastMove: null,
    gameOver: false,
  };
}

export function evaluateOutcome(state: OthelloState): GameOutcome {
  if (!state.gameOver) {
    return { status: 'ongoing' };
  }
  const [p1, p2] = state.players;
  const s1 = state.scores[p1] ?? 0;
  const s2 = state.scores[p2] ?? 0;
  if (s1 > s2) return { status: 'won', winnerId: p1 };
  if (s2 > s1) return { status: 'won', winnerId: p2 };
  return { status: 'draw' };
}

export function applyMove(
  state: OthelloState,
  playerId: string,
  move: OthelloMove
): MoveResult<OthelloState> {
  if (state.gameOver) {
    return { ok: false, error: 'Game has already finished.' };
  }
  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }

  const { r, c } = move ?? {};
  if (!Number.isInteger(r) || r < 0 || r >= SIZE || !Number.isInteger(c) || c < 0 || c >= SIZE) {
    return { ok: false, error: 'Invalid cell.' };
  }

  const oppId = state.players[0] === playerId ? state.players[1] : state.players[0];
  const flips = getFlips(state.board, r, c, playerId, oppId);
  if (flips.length === 0) {
    return { ok: false, error: 'Illegal move: must flank at least one opponent disc.' };
  }

  const nextBoard = state.board.map((row) => [...row]);
  nextBoard[r][c] = playerId;
  for (const [fr, fc] of flips) {
    nextBoard[fr][fc] = playerId;
  }

  const nextScores = countScores(nextBoard, state.players[0], state.players[1]);
  const oppMoves = getValidMoves(nextBoard, oppId, playerId);
  const myMoves = getValidMoves(nextBoard, playerId, oppId);

  let nextPlayerId = oppId;
  let gameOver = false;
  if (oppMoves.length === 0) {
    if (myMoves.length > 0) {
      nextPlayerId = playerId; // Opponent must pass
    } else {
      gameOver = true;
    }
  }

  return {
    ok: true,
    state: {
      ...state,
      board: nextBoard,
      scores: nextScores,
      currentPlayerId: nextPlayerId,
      lastMove: { r, c, playerId },
      gameOver,
    },
  };
}

export const othelloServerGame: ServerGameModule<OthelloState, OthelloMove> = {
  id: 'othello',
  name: 'Othello',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState,
  applyMove,
  evaluateOutcome,
};
