import type { Difficulty } from '../../types/room';
import { applyMove, getFlips, getValidMoves, SIZE, type OthelloMove, type OthelloState } from './rules.ts';

const WEIGHTS = [
  [100, -20, 10, 5, 5, 10, -20, 100],
  [-20, -40, -2, -2, -2, -2, -40, -20],
  [10, -2, 5, 2, 2, 5, -2, 10],
  [5, -2, 2, 1, 1, 2, -2, 5],
  [5, -2, 2, 1, 1, 2, -2, 5],
  [10, -2, 5, 2, 2, 5, -2, 10],
  [-20, -40, -2, -2, -2, -2, -40, -20],
  [100, -20, 10, 5, 5, 10, -20, 100],
];

function evaluateHeuristic(state: OthelloState, botId: string): number {
  const oppId = state.players[0] === botId ? state.players[1] : state.players[0];
  let score = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (state.board[r][c] === botId) score += WEIGHTS[r][c];
      else if (state.board[r][c] === oppId) score -= WEIGHTS[r][c];
    }
  }
  return score;
}

function alphabeta(
  state: OthelloState,
  botId: string,
  depth: number,
  alpha: number,
  beta: number
): number {
  if (state.gameOver || depth === 0) {
    if (state.gameOver) {
      const oppId = state.players[0] === botId ? state.players[1] : state.players[0];
      const diff = (state.scores[botId] ?? 0) - (state.scores[oppId] ?? 0);
      return diff > 0 ? 10000 + diff : diff < 0 ? -10000 + diff : 0;
    }
    return evaluateHeuristic(state, botId);
  }

  const active = state.currentPlayerId;
  const opp = state.players[0] === active ? state.players[1] : state.players[0];
  const moves = getValidMoves(state.board, active, opp);
  const isMax = active === botId;

  if (isMax) {
    let best = -Infinity;
    for (const move of moves) {
      const res = applyMove(state, active, move);
      if (!res.ok) continue;
      best = Math.max(best, alphabeta(res.state, botId, depth - 1, alpha, beta));
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      const res = applyMove(state, active, move);
      if (!res.ok) continue;
      best = Math.min(best, alphabeta(res.state, botId, depth - 1, alpha, beta));
      beta = Math.min(beta, best);
      if (alpha >= beta) break;
    }
    return best;
  }
}

export function getBotMove(
  state: OthelloState,
  botPlayerId: string,
  difficulty: Difficulty
): OthelloMove {
  const oppId = state.players[0] === botPlayerId ? state.players[1] : state.players[0];
  const moves = getValidMoves(state.board, botPlayerId, oppId);
  if (moves.length === 0) return { r: 0, c: 0 };

  if (difficulty === 'easy') {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  if (difficulty === 'medium') {
    let bestMove = moves[0];
    let bestVal = -Infinity;
    for (const m of moves) {
      const flips = getFlips(state.board, m.r, m.c, botPlayerId, oppId).length;
      const val = flips + WEIGHTS[m.r][m.c] * 0.2;
      if (val > bestVal) {
        bestVal = val;
        bestMove = m;
      }
    }
    return bestMove;
  }

  // Hard: depth-4 alpha-beta
  let bestMove = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    const res = applyMove(state, botPlayerId, m);
    if (!res.ok) continue;
    const score = alphabeta(res.state, botPlayerId, 3, -Infinity, Infinity);
    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }
  return bestMove;
}
