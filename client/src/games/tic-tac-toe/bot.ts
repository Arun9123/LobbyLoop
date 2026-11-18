import type { Difficulty } from '../../types/room';
import { applyMove, evaluateOutcome, type TicTacToeMove, type TicTacToeState } from './rules.ts';

function getAvailableMoves(state: TicTacToeState): number[] {
  const moves: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (state.board[i] === null) {
      moves.push(i);
    }
  }
  return moves;
}

function minimax(
  state: TicTacToeState,
  botPlayerId: string,
  depth: number,
  maxDepth: number,
  isMaximizing: boolean
): number {
  const outcome = evaluateOutcome(state);
  if (outcome.status === 'won') {
    return outcome.winnerId === botPlayerId ? 10 - depth : depth - 10;
  }
  if (outcome.status === 'draw' || depth >= maxDepth) {
    return 0;
  }

  const available = getAvailableMoves(state);
  const activePlayer = state.currentPlayerId;

  if (isMaximizing) {
    let best = -Infinity;
    for (const idx of available) {
      const next = applyMove(state, activePlayer, { index: idx });
      if (next.ok) {
        best = Math.max(best, minimax(next.state, botPlayerId, depth + 1, maxDepth, false));
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (const idx of available) {
      const next = applyMove(state, activePlayer, { index: idx });
      if (next.ok) {
        best = Math.min(best, minimax(next.state, botPlayerId, depth + 1, maxDepth, true));
      }
    }
    return best;
  }
}

function getBestMoveMinimax(state: TicTacToeState, botPlayerId: string, maxDepth: number): number {
  const available = getAvailableMoves(state);
  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const idx of available) {
    const next = applyMove(state, botPlayerId, { index: idx });
    if (!next.ok) continue;
    const score = minimax(next.state, botPlayerId, 0, maxDepth, false);
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? available[0];
}

export function getBotMove(
  state: TicTacToeState,
  botPlayerId: string,
  difficulty: Difficulty
): TicTacToeMove {
  const available = getAvailableMoves(state);
  if (available.length === 0) {
    return { index: 0 };
  }

  if (difficulty === 'easy') {
    // Mostly random (80% random, 20% depth-2)
    if (Math.random() < 0.8) {
      return { index: available[Math.floor(Math.random() * available.length)] };
    }
    return { index: getBestMoveMinimax(state, botPlayerId, 2) };
  }

  if (difficulty === 'medium') {
    // Depth-limited + occasional mistake (30% random)
    if (Math.random() < 0.3) {
      return { index: available[Math.floor(Math.random() * available.length)] };
    }
    return { index: getBestMoveMinimax(state, botPlayerId, 3) };
  }

  // Hard: unbeatable Minimax
  if (state.moveCount === 0) {
    const openings = [0, 2, 4, 6, 8];
    return { index: openings[Math.floor(Math.random() * openings.length)] };
  }
  return { index: getBestMoveMinimax(state, botPlayerId, 9) };
}
