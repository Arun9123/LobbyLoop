import type { Difficulty } from '../../types/room';
import { BOT_WRONG_GUESSES } from './prompts';
import { normalizeGuess, type GoogleFeudMove, type GoogleFeudState } from './rules';

export function getBotMove(
  state: GoogleFeudState,
  botPlayerId: string,
  difficulty: Difficulty
): GoogleFeudMove {
  if (state.phase === 'round_summary') {
    return { type: 'next_round' };
  }

  const revealedRanks = new Set(state.revealed.map((r) => r.rank));
  const remaining = state.currentPrompt.answers
    .map((a, idx) => ({ rank: idx + 1, text: a.text }))
    .filter((item) => !revealedRanks.has(item.rank));

  // Tuned human-feeling base hit rates (instead of 0.45 / 0.72 / 0.92)
  let hitChance =
    difficulty === 'easy' ? 0.35 : difficulty === 'medium' ? 0.55 : 0.72;

  // Light momentum balancing: reduce hit chance slightly after the bot just scored
  if (state.lastGuess?.playerId === botPlayerId && state.lastGuess.correct) {
    hitChance = Math.max(0.2, hitChance - 0.12);
  }

  if (remaining.length > 0 && Math.random() < hitChance) {
    // Hard leans toward top half (not strictly top 3); easy leans toward lower ranks
    const pool =
      difficulty === 'hard'
        ? remaining.slice(0, Math.max(1, Math.ceil(remaining.length * 0.55)))
        : difficulty === 'easy'
        ? remaining.slice(Math.max(0, Math.floor(remaining.length * 0.45)))
        : remaining;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    return { type: 'guess', text: chosen.text };
  }

  const usedWrong = new Set(state.wrongGuesses ?? []);
  const promptMisses = (state.currentPrompt.plausibleMisses ?? []).filter(
    (m) => !usedWrong.has(normalizeGuess(m))
  );
  const fallbackMisses = BOT_WRONG_GUESSES.filter(
    (m) => !usedWrong.has(normalizeGuess(m))
  );
  const missPool =
    promptMisses.length > 0
      ? promptMisses
      : fallbackMisses.length > 0
      ? fallbackMisses
      : BOT_WRONG_GUESSES;

  const miss = missPool[Math.floor(Math.random() * missPool.length)];
  return { type: 'guess', text: miss };
}
