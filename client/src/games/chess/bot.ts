import type { Difficulty } from '../../types/room.ts';
import {
  executeBoardMove,
  getLegalMoves,
  isKingInCheck,
  type CastlingRights,
  type ChessMove,
  type ChessPiece,
  type ChessState,
  type PieceColor,
  type PieceType,
} from './rules.ts';

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const CENTER_BONUS = [
  0, 2, 4, 6, 6, 4, 2, 0,
  2, 8, 10, 12, 12, 10, 8, 2,
  4, 10, 18, 22, 22, 18, 10, 4,
  6, 12, 22, 28, 28, 22, 12, 6,
  6, 12, 22, 28, 28, 22, 12, 6,
  4, 10, 18, 22, 22, 18, 10, 4,
  2, 8, 10, 12, 12, 10, 8, 2,
  0, 2, 4, 6, 6, 4, 2, 0,
];

function evaluateBoard(board: ReadonlyArray<ChessPiece | null>, perspective: PieceColor): number {
  let score = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (!p) continue;
    const row = Math.floor(sq / 8);
    let val = PIECE_VALUES[p.type] + CENTER_BONUS[sq] * (p.type === 'k' ? 0 : 0.7);
    if (p.type === 'p') {
      const adv = p.color === 'w' ? 6 - row : row - 1;
      val += adv * 12;
    }
    score += p.color === perspective ? val : -val;
  }
  return score;
}

function orderMoves(board: ReadonlyArray<ChessPiece | null>, moves: ChessMove[]): ChessMove[] {
  return [...moves].sort((a, b) => {
    const capA = board[a.to] ? PIECE_VALUES[board[a.to]!.type] : 0;
    const capB = board[b.to] ? PIECE_VALUES[board[b.to]!.type] : 0;
    const proA = a.promotion ? 800 : 0;
    const proB = b.promotion ? 800 : 0;
    return capB + proB - (capA + proA);
  });
}

function negamax(
  board: ReadonlyArray<ChessPiece | null>,
  turn: PieceColor,
  castling: CastlingRights,
  enPassantTarget: number | null,
  depth: number,
  alpha: number,
  beta: number
): number {
  const legal = getLegalMoves(board, turn, castling, enPassantTarget);
  if (legal.length === 0) {
    return isKingInCheck(board, turn) ? -50000 - depth * 100 : 0;
  }
  if (depth === 0) {
    return evaluateBoard(board, turn);
  }

  let best = -Infinity;
  const opp: PieceColor = turn === 'w' ? 'b' : 'w';
  for (const m of orderMoves(board, legal)) {
    const exec = executeBoardMove(board, castling, enPassantTarget, m);
    const val = -negamax(exec.board, opp, exec.castling, exec.enPassantTarget, depth - 1, -beta, -alpha);
    if (val > best) best = val;
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
  }
  return best;
}

export function getBotMove(state: ChessState, botId: string, difficulty: Difficulty): ChessMove {
  const botColor: PieceColor = botId === state.playerIds[0] ? 'w' : 'b';
  const legal = getLegalMoves(state.board, botColor, state.castling, state.enPassantTarget);
  if (legal.length === 0) return { from: 0, to: 0 };

  if (difficulty === 'easy') {
    // Score depth-1 + substantial random noise so it spots obvious captures sometimes but plays casually
    let chosen = legal[0];
    let bestScore = -Infinity;
    for (const m of legal) {
      const exec = executeBoardMove(state.board, state.castling, state.enPassantTarget, m);
      const val = evaluateBoard(exec.board, botColor) + (Math.random() - 0.5) * 180;
      if (val > bestScore) {
        bestScore = val;
        chosen = m;
      }
    }
    return chosen;
  }

  const depth = difficulty === 'medium' ? 2 : 3;
  const opp: PieceColor = botColor === 'w' ? 'b' : 'w';
  let bestMove = legal[0];
  let bestVal = -Infinity;

  for (const m of orderMoves(state.board, legal)) {
    const exec = executeBoardMove(state.board, state.castling, state.enPassantTarget, m);
    const raw = -negamax(exec.board, opp, exec.castling, exec.enPassantTarget, depth - 1, -Infinity, Infinity);
    const jitter = difficulty === 'medium' ? (Math.random() - 0.5) * 28 : (Math.random() - 0.5) * 4;
    if (raw + jitter > bestVal) {
      bestVal = raw + jitter;
      bestMove = m;
    }
  }
  return bestMove;
}
