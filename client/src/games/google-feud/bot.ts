import type { Difficulty } from '../../types/room';
import { BOT_WRONG_GUESSES } from './prompts';
import type { GoogleFeudMove, GoogleFeudState } from './rules';

export function getBotMove(
  state: GoogleFeudState,
  _botPlayerId: string,
  difficulty: Difficulty
): GoogleFeudMove {
  if (state.phase === 'round_summary') {
    return { type: 'next_round' };
  }

  const revealedRanks = new Set(state.revealed.map((r) => r.rank));
  const remaining = state.currentPrompt.answers
    .map((a, idx) => ({ rank: idx + 1, text: a.text }))
    .filter((item) => !revealedRanks.has(item.rank));

  const hitChance =
    difficulty === 'easy' ? 0.45 : difficulty === 'medium' ? 0.72 : 0.92;

  if (remaining.length > 0 && Math.random() < hitChance) {
    // Hard bot picks from top remaining answers; easy bot picks lower-ranked ones
    const pool =
      difficulty === 'hard'
        ? remaining.slice(0, Math.min(3, remaining.length))
        : difficulty === 'easy'
        ? remaining.slice(Math.max(0, remaining.length - 4))
        : remaining;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    return { type: 'guess', text: chosen.text };
  }

  const miss =
    BOT_WRONG_GUESSES[Math.floor(Math.random() * BOT_WRONG_GUESSES.length)];
  return { type: 'guess', text: miss };
}
