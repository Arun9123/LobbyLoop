import type { Difficulty } from '../../types/room';
import {
  applyMove,
  getLegalPits,
  P1_STORE,
  P2_STORE,
  type MancalaMove,
  type MancalaState,
} from './rules.ts';

function evaluate(state: MancalaState, botId: string): number {
  const isP1 = state.playerIds[0] === botId;
  const myStore = isP1 ? P1_STORE : P2_STORE;
  const oppStore = isP1 ? P2_STORE : P1_STORE;
  const mySide = isP1 ? state.pits.slice(0, 6) : state.pits.slice(7, 13);
  const oppSide = isP1 ? state.pits.slice(7, 13) : state.pits.slice(0, 6);

  if (state.winnerId === botId) return 1000 + (state.pits[myStore] - state.pits[oppStore]);
  if (state.winnerId && state.winnerId !== botId) return -1000 + (state.pits[myStore] - state.pits[oppStore]);
  if (state.isDraw) return 0;

  const mySum = mySide.reduce((a, b) => a + b, 0);
  const oppSum = oppSide.reduce((a, b) => a + b, 0);
  return (state.pits[myStore] - state.pits[oppStore]) * 4 + (mySum - oppSum) * 0.5;
}

function minimax(
  state: MancalaState,
  botId: string,
  depth: number,
  alpha: number,
  beta: number
): number {
  if (depth === 0 || state.winnerId || state.isDraw) {
    return evaluate(state, botId);
  }
  const cur = state.currentPlayerId;
  const moves = getLegalPits(state, cur);
  if (moves.length === 0) return evaluate(state, botId);

  const maximizing = cur === botId;
  if (maximizing) {
    let best = -Infinity;
    for (const pit of moves) {
      const res = applyMove(state, cur, { pit });
      if (!res.ok) continue;
      const val = minimax(res.state, botId, depth - 1, alpha, beta);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const pit of moves) {
      const res = applyMove(state, cur, { pit });
      if (!res.ok) continue;
      const val = minimax(res.state, botId, depth - 1, alpha, beta);
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function getBotMove(
  state: MancalaState,
  botPlayerId: string,
  difficulty: Difficulty
): MancalaMove {
  const legal = getLegalPits(state, botPlayerId);
  if (legal.length === 0) return { pit: 0 };

  if (difficulty === 'easy') {
    if (Math.random() < 0.7) {
      return { pit: legal[Math.floor(Math.random() * legal.length)] };
    }
  }

  const depth = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 3 : 5;
  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const pit of legal) {
    const res = applyMove(state, botPlayerId, { pit });
    if (!res.ok) continue;
    const score = minimax(res.state, botPlayerId, depth - 1, -Infinity, Infinity);
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [pit];
    } else if (score === bestScore) {
      bestMoves.push(pit);
    }
  }

  const pick = bestMoves.length > 0 ? bestMoves : legal;
  return { pit: pick[Math.floor(Math.random() * pick.length)] };
}
