import type { Difficulty } from '../../types/room';
import { TOTAL_CARDS, type MemoryMove, type MemoryState } from './rules.ts';

export function getBotMove(
  state: MemoryState,
  _botPlayerId: string,
  difficulty: Difficulty
): MemoryMove {
  if (state.mismatchPair) {
    return { type: 'resolve' };
  }

  const rememberProb = difficulty === 'easy' ? 0.25 : difficulty === 'medium' ? 0.6 : 0.92;
  const unmatched: number[] = [];
  for (let i = 0; i < TOTAL_CARDS; i++) {
    if (state.matchedBy[i] === null && i !== state.firstPick) {
      unmatched.push(i);
    }
  }
  if (unmatched.length === 0) {
    return { type: 'flip', index: 0 };
  }

  // Build remembered subset of unmatched seen cards
  const remembered = state.seenIndices.filter(
    (idx) => state.matchedBy[idx] === null && Math.random() < rememberProb
  );

  // If picking the second card, look for a match in remembered cards
  if (state.firstPick !== null) {
    const targetSym = state.deck[state.firstPick];
    const match = remembered.find(
      (idx) => idx !== state.firstPick && state.deck[idx] === targetSym
    );
    if (match !== undefined) {
      return { type: 'flip', index: match };
    }
    // Prefer an unseen card to learn new info
    const unseen = unmatched.filter((idx) => !state.seenIndices.includes(idx));
    const pool = unseen.length > 0 ? unseen : unmatched;
    return { type: 'flip', index: pool[Math.floor(Math.random() * pool.length)] };
  }

  // Picking first card: check if we remember any complete pair
  const bySym = new Map<number, number[]>();
  for (const idx of remembered) {
    const sym = state.deck[idx];
    const list = bySym.get(sym) ?? [];
    list.push(idx);
    bySym.set(sym, list);
  }
  for (const list of bySym.values()) {
    if (list.length >= 2) {
      return { type: 'flip', index: list[0] };
    }
  }

  // Otherwise flip a random unseen card (or any unmatched card)
  const unseen = unmatched.filter((idx) => !state.seenIndices.includes(idx));
  const pool = unseen.length > 0 ? unseen : unmatched;
  return { type: 'flip', index: pool[Math.floor(Math.random() * pool.length)] };
}
