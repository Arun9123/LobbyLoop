import type { Difficulty } from '../../types/room';
import { getSegments, type PopItMove, type PopItState } from './rules.ts';

function getAllLegalMoves(state: PopItState): PopItMove[] {
  const moves: PopItMove[] = [];
  for (let r = 0; r < state.rows.length; r++) {
    const segs = getSegments(state.rows[r]);
    for (const seg of segs) {
      for (let s = seg.start; s <= seg.end; s++) {
        for (let e = s; e <= seg.end; e++) {
          moves.push({ row: r, startCol: s, endCol: e });
        }
      }
    }
  }
  return moves;
}

/**
 * Splits a segment of length L by popping [start..end] and returns resulting sub-segment lengths.
 */
function resultingLengths(state: PopItState, move: PopItMove): number[] {
  const lengths: number[] = [];
  for (let r = 0; r < state.rows.length; r++) {
    const rowCopy = state.rows[r].map((popped, c) =>
      r === move.row && c >= move.startCol && c <= move.endCol ? true : popped
    );
    for (const seg of getSegments(rowCopy)) {
      lengths.push(seg.length);
    }
  }
  return lengths;
}

function isLosingForNextPlayer(lengths: number[]): boolean {
  if (lengths.length === 0) return false; // current player popped last -> current loses
  const bigCount = lengths.filter((l) => l >= 2).length;
  if (bigCount === 0) {
    // Only 1-bubble segments remain: odd count means next player is forced to take the last bubble
    return lengths.length % 2 === 1;
  }
  // Normal play xor-sum == 0 is winning when >= 2 big heaps exist.
  // For exact single-row/segment misère Nim approximation (Kayles-lite splits are handled via check):
  let xor = 0;
  for (const l of lengths) xor ^= l;
  return bigCount >= 2 ? xor === 0 : false;
}

export function getBotMove(
  state: PopItState,
  _botPlayerId: string,
  difficulty: Difficulty
): PopItMove {
  const moves = getAllLegalMoves(state);
  if (moves.length === 0) {
    return { row: 0, startCol: 0, endCol: 0 };
  }

  // Filter out suicide moves (leaving 0 bubbles) if any safe move exists
  const safeMoves = moves.filter((m) => resultingLengths(state, m).length > 0);
  const pool = safeMoves.length > 0 ? safeMoves : moves;

  if (difficulty === 'easy') {
    if (Math.random() < 0.75) {
      return pool[Math.floor(Math.random() * pool.length)];
    }
  }

  if (difficulty === 'medium' && Math.random() < 0.4) {
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // Look for moves leaving an endgame trap (1 big segment -> leave odd total 1s)
  const endgameWin = pool.find((m) => {
    const lens = resultingLengths(state, m);
    const bigs = lens.filter((l) => l >= 2).length;
    return bigs === 0 && lens.length % 2 === 1;
  });
  if (endgameWin) return endgameWin;

  // Avoid leaving opponent an immediate endgame win (even number of 1s or single big segment)
  const winning = pool.filter((m) => isLosingForNextPlayer(resultingLengths(state, m)));
  if (winning.length > 0) {
    return winning[Math.floor(Math.random() * winning.length)];
  }

  // Otherwise prefer leaving 1 bubble left or popping smaller chunks
  const avoidingOneBig = pool.filter((m) => {
    const lens = resultingLengths(state, m);
    return !(lens.length === 1 && lens[0] >= 2);
  });
  const fallback = avoidingOneBig.length > 0 ? avoidingOneBig : pool;
  return fallback[Math.floor(Math.random() * fallback.length)];
}
