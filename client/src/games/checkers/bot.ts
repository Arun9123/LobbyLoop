import type { Difficulty } from '../../types/room';
import {
  applyMove,
  getLegalMoves,
  type CheckersColor,
  type CheckersMove,
  type CheckersState,
} from './rules.ts';

function evalBoard(state: CheckersState, botColor: CheckersColor): number {
  const botId = botColor === 'blue' ? state.playerIds[0] : state.playerIds[1];
  if (state.winnerId === botId) return 10000;
  if (state.winnerId && state.winnerId !== botId) return -10000;
  if (state.isDraw) return 0;

  let score = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = state.board[sq];
    if (!p) continue;
    const r = Math.floor(sq / 8);
    const c = sq % 8;
    let val = p.king ? 175 : 100;
    if (!p.king) {
      val += p.color === 'blue' ? (7 - r) * 6 : r * 6;
    }
    if (c >= 2 && c <= 5 && r >= 2 && r <= 5) val += 10;
    if (c === 0 || c === 7) val += 5;
    score += p.color === botColor ? val : -val;
  }
  return score;
}

function search(
  state: CheckersState,
  botColor: CheckersColor,
  depth: number,
  alpha: number,
  beta: number
): number {
  if (depth === 0 || state.winnerId || state.isDraw) {
    return evalBoard(state, botColor);
  }
  const { moves } = getLegalMoves(state.board, state.turn, state.forcedFrom);
  if (moves.length === 0) return evalBoard(state, botColor);

  const curId = state.currentPlayerId;
  const maximizing = state.turn === botColor;

  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const res = applyMove(state, curId, m);
      if (!res.ok) continue;
      const val = search(res.state, botColor, depth - 1, alpha, beta);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const res = applyMove(state, curId, m);
      if (!res.ok) continue;
      const val = search(res.state, botColor, depth - 1, alpha, beta);
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function getBotMove(
  state: CheckersState,
  botPlayerId: string,
  difficulty: Difficulty
): CheckersMove {
  const { moves } = getLegalMoves(state.board, state.turn, state.forcedFrom);
  if (moves.length === 0) return { from: 0, to: 0 };
  if (moves.length === 1) return moves[0];

  if (difficulty === 'easy' && Math.random() < 0.7) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const botColor = state.colors[botPlayerId] ?? 'red';
  const depth = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 3 : 4;

  let bestScore = -Infinity;
  let bestMoves: CheckersMove[] = [];

  for (const m of moves) {
    const res = applyMove(state, botPlayerId, m);
    if (!res.ok) continue;
    const val = search(res.state, botColor, depth - 1, -Infinity, Infinity);
    if (val > bestScore) {
      bestScore = val;
      bestMoves = [m];
    } else if (val === bestScore) {
      bestMoves.push(m);
    }
  }

  const pool = bestMoves.length > 0 ? bestMoves : moves;
  return pool[Math.floor(Math.random() * pool.length)];
}
