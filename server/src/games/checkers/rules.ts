import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export type CheckersColor = 'blue' | 'red';

export interface CheckersPiece {
  color: CheckersColor;
  king: boolean;
}

export interface CheckersMove {
  from: number;
  to: number;
}

export interface CheckersState {
  playerIds: [string, string];
  colors: Record<string, CheckersColor>;
  board: Array<CheckersPiece | null>;
  turn: CheckersColor;
  currentPlayerId: string;
  /** When mid multi-jump chain, locked to this square index */
  forcedFrom: number | null;
  lastMove: { from: number; to: number; captured: boolean } | null;
  quietPlies: number;
  counts: Record<string, number>;
  winnerId: string | null;
  isDraw: boolean;
  statusNote: string;
}

function createStartingBoard(): Array<CheckersPiece | null> {
  const board: Array<CheckersPiece | null> = Array(64).fill(null);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 !== 1) continue;
      if (r < 3) board[r * 8 + c] = { color: 'red', king: false };
      else if (r > 4) board[r * 8 + c] = { color: 'blue', king: false };
    }
  }
  return board;
}

function countPieces(board: ReadonlyArray<CheckersPiece | null>, playerIds: [string, string]) {
  let blue = 0;
  let red = 0;
  for (const p of board) {
    if (!p) continue;
    if (p.color === 'blue') blue++;
    else red++;
  }
  return { [playerIds[0]]: blue, [playerIds[1]]: red };
}

function dirsFor(piece: CheckersPiece): Array<[number, number]> {
  if (piece.king) {
    return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  }
  return piece.color === 'blue' ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
}

export function getCapturesFrom(
  board: ReadonlyArray<CheckersPiece | null>,
  sq: number
): CheckersMove[] {
  const piece = board[sq];
  if (!piece) return [];
  const r = Math.floor(sq / 8);
  const c = sq % 8;
  const captures: CheckersMove[] = [];

  for (const [dr, dc] of dirsFor(piece)) {
    const mr = r + dr;
    const mc = c + dc;
    const tr = r + dr * 2;
    const tc = c + dc * 2;
    if (tr < 0 || tr >= 8 || tc < 0 || tc >= 8) continue;
    const mid = board[mr * 8 + mc];
    if (mid && mid.color !== piece.color && !board[tr * 8 + tc]) {
      captures.push({ from: sq, to: tr * 8 + tc });
    }
  }
  return captures;
}

export function getLegalMoves(
  board: ReadonlyArray<CheckersPiece | null>,
  turn: CheckersColor,
  forcedFrom: number | null = null
): { moves: CheckersMove[]; mustCapture: boolean } {
  if (forcedFrom !== null) {
    return { moves: getCapturesFrom(board, forcedFrom), mustCapture: true };
  }

  const captures: CheckersMove[] = [];
  const steps: CheckersMove[] = [];

  for (let sq = 0; sq < 64; sq++) {
    const piece = board[sq];
    if (!piece || piece.color !== turn) continue;
    const caps = getCapturesFrom(board, sq);
    if (caps.length > 0) {
      captures.push(...caps);
      continue;
    }
    if (captures.length === 0) {
      const r = Math.floor(sq / 8);
      const c = sq % 8;
      for (const [dr, dc] of dirsFor(piece)) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
        if (!board[nr * 8 + nc]) {
          steps.push({ from: sq, to: nr * 8 + nc });
        }
      }
    }
  }

  if (captures.length > 0) {
    return { moves: captures, mustCapture: true };
  }
  return { moves: steps, mustCapture: false };
}

export function createInitialState(players: PlayerInfo[]): CheckersState {
  const p1 = players[0]?.id ?? 'p1';
  const p2 = players[1]?.id ?? 'p2';
  const board = createStartingBoard();

  return {
    playerIds: [p1, p2],
    colors: { [p1]: 'blue', [p2]: 'red' },
    board,
    turn: 'blue',
    currentPlayerId: p1,
    forcedFrom: null,
    lastMove: null,
    quietPlies: 0,
    counts: countPieces(board, [p1, p2]),
    winnerId: null,
    isDraw: false,
    statusNote: 'Blue moves first! Captures are mandatory.',
  };
}

export function applyMove(
  state: CheckersState,
  playerId: string,
  move: CheckersMove
): MoveResult<CheckersState> {
  if (state.winnerId || state.isDraw) {
    return { ok: false, error: 'Game has already ended.' };
  }
  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }

  const { moves, mustCapture } = getLegalMoves(state.board, state.turn, state.forcedFrom);
  const legal = moves.find((m) => m.from === move.from && m.to === move.to);
  if (!legal) {
    return {
      ok: false,
      error: state.forcedFrom !== null
        ? 'You must continue jumping with the same piece!'
        : mustCapture
        ? 'A capture is available — you must jump!'
        : 'Illegal move.',
    };
  }

  const board = state.board.map((p) => (p ? { color: p.color, king: p.king } : null));
  const piece = board[move.from]!;
  board[move.from] = null;
  board[move.to] = piece;

  const fr = Math.floor(move.from / 8);
  const fc = move.from % 8;
  const tr = Math.floor(move.to / 8);
  const tc = move.to % 8;
  const isCapture = Math.abs(tr - fr) === 2;

  if (isCapture) {
    const mr = (fr + tr) / 2;
    const mc = (fc + tc) / 2;
    board[mr * 8 + mc] = null;
  }

  // Promotion check
  let promoted = false;
  if (!piece.king) {
    if ((piece.color === 'blue' && tr === 0) || (piece.color === 'red' && tr === 7)) {
      piece.king = true;
      promoted = true;
    }
  }

  const counts = countPieces(board, state.playerIds);
  const [p1, p2] = state.playerIds;
  const nextTurn: CheckersColor = state.turn === 'blue' ? 'red' : 'blue';
  const opponentId = state.turn === 'blue' ? p2 : p1;

  // Check multi-jump continuation (only if not newly kinged)
  if (isCapture && !promoted) {
    const moreJumps = getCapturesFrom(board, move.to);
    if (moreJumps.length > 0) {
      return {
        ok: true,
        state: {
          ...state,
          board,
          forcedFrom: move.to,
          lastMove: { from: move.from, to: move.to, captured: true },
          quietPlies: 0,
          counts,
          statusNote: 'Multi-jump! Jump again with the highlighted piece.',
        },
      };
    }
  }

  const quietPlies = isCapture || !piece.king ? 0 : state.quietPlies + 1;
  let winnerId: string | null = null;
  let isDraw = false;
  let statusNote = promoted
    ? 'Kinged! Opponent’s turn.'
    : isCapture
    ? 'Captured! Opponent’s turn.'
    : 'Opponent’s turn.';

  const oppCount = counts[opponentId] ?? 0;
  const oppLegal = getLegalMoves(board, nextTurn, null);

  if (oppCount === 0 || oppLegal.moves.length === 0) {
    winnerId = playerId;
    statusNote = oppCount === 0 ? 'All opponent pieces captured!' : 'Opponent has no legal moves!';
  } else if (quietPlies >= 60) {
    isDraw = true;
    statusNote = 'Draw — 60 moves without a capture or pawn move.';
  } else if (oppLegal.mustCapture) {
    statusNote = 'Capture available — must jump!';
  }

  return {
    ok: true,
    state: {
      ...state,
      board,
      turn: winnerId || isDraw ? state.turn : nextTurn,
      currentPlayerId: winnerId || isDraw ? playerId : opponentId,
      forcedFrom: null,
      lastMove: { from: move.from, to: move.to, captured: isCapture },
      quietPlies,
      counts,
      winnerId,
      isDraw,
      statusNote,
    },
  };
}

export function evaluateOutcome(state: CheckersState): GameOutcome {
  if (state.winnerId) return { status: 'won', winnerId: state.winnerId };
  if (state.isDraw) return { status: 'draw' };
  return { status: 'ongoing' };
}

export const checkersServerGame: ServerGameModule<CheckersState, CheckersMove> = {
  id: 'checkers',
  name: 'Checkers',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState: (players) => createInitialState(players),
  applyMove: applyMove,
  evaluateOutcome,
};
