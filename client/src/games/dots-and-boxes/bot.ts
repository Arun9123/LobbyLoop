import type { Difficulty } from '../../types/room';
import { applyMove, BOX_SIZE, type DotsAndBoxesMove, type DotsAndBoxesState } from './rules.ts';

function getAvailableMoves(state: DotsAndBoxesState): DotsAndBoxesMove[] {
  const moves: DotsAndBoxesMove[] = [];
  for (let r = 0; r <= BOX_SIZE; r++) {
    for (let c = 0; c < BOX_SIZE; c++) {
      if (state.hEdges[r][c] === null) moves.push({ type: 'h', r, c });
    }
  }
  for (let r = 0; r < BOX_SIZE; r++) {
    for (let c = 0; c <= BOX_SIZE; c++) {
      if (state.vEdges[r][c] === null) moves.push({ type: 'v', r, c });
    }
  }
  return moves;
}

function countBoxSides(state: DotsAndBoxesState, br: number, bc: number): number {
  let count = 0;
  if (state.hEdges[br][bc] !== null) count++;
  if (state.hEdges[br + 1][bc] !== null) count++;
  if (state.vEdges[br][bc] !== null) count++;
  if (state.vEdges[br][bc + 1] !== null) count++;
  return count;
}

function countThreeSidedBoxes(state: DotsAndBoxesState): number {
  let count = 0;
  for (let br = 0; br < BOX_SIZE; br++) {
    for (let bc = 0; bc < BOX_SIZE; bc++) {
      if (state.boxes[br][bc] === null && countBoxSides(state, br, bc) === 3) {
        count++;
      }
    }
  }
  return count;
}

export function getBotMove(
  state: DotsAndBoxesState,
  botPlayerId: string,
  difficulty: Difficulty
): DotsAndBoxesMove {
  const available = getAvailableMoves(state);
  if (available.length === 0) return { type: 'h', r: 0, c: 0 };

  if (difficulty === 'easy') {
    return available[Math.floor(Math.random() * available.length)];
  }

  // Find moves that immediately complete at least one box
  const scoringMoves: DotsAndBoxesMove[] = [];
  const botScoreBefore = state.scores[botPlayerId] ?? 0;

  for (const move of available) {
    const res = applyMove(state, botPlayerId, move);
    if (res.ok && (res.state.scores[botPlayerId] ?? 0) > botScoreBefore) {
      scoringMoves.push(move);
    }
  }

  if (scoringMoves.length > 0) {
    return scoringMoves[Math.floor(Math.random() * scoringMoves.length)];
  }

  if (difficulty === 'medium') {
    return available[Math.floor(Math.random() * available.length)];
  }

  // Hard: prefer safe moves that don't create 3-sided boxes for the opponent
  const safeMoves: DotsAndBoxesMove[] = [];
  let bestFallback: DotsAndBoxesMove = available[0];
  let minThreeSided = Infinity;

  for (const move of available) {
    const res = applyMove(state, botPlayerId, move);
    if (!res.ok) continue;
    const threeSided = countThreeSidedBoxes(res.state);
    if (threeSided === 0) {
      safeMoves.push(move);
    }
    if (threeSided < minThreeSided) {
      minThreeSided = threeSided;
      bestFallback = move;
    }
  }

  if (safeMoves.length > 0) {
    return safeMoves[Math.floor(Math.random() * safeMoves.length)];
  }

  return bestFallback;
}
