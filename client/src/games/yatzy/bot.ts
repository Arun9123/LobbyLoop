import type { Difficulty } from '../../types/room';
import {
  ALL_CATEGORIES,
  calculateCategoryScore,
  type YatzyCategory,
  type YatzyMove,
  type YatzyState,
} from './rules.ts';

function pickBestCategory(state: YatzyState, botId: string, difficulty: Difficulty): YatzyCategory {
  const card = state.scorecards[botId];
  const open = ALL_CATEGORIES.filter((c) => card.scores[c] === undefined);

  if (difficulty === 'easy' && Math.random() < 0.45) {
    return open[Math.floor(Math.random() * open.length)];
  }

  const orderPenalty: Partial<Record<YatzyCategory, number>> = {
    yatzy: 25,
    largeStraight: 15,
    fourKind: 10,
    sixes: 6,
    fives: 5,
    chance: 18,
  };

  let bestCat = open[0];
  let bestVal = -Infinity;

  for (const cat of open) {
    const score = calculateCategoryScore(state.dice, cat);
    // Prefer taking high-value scores and avoid wasting big slots on 0
    let val = score;
    if (score === 0) {
      val = -(orderPenalty[cat] ?? 4);
      if (cat === 'ones') val = -1;
      if (cat === 'twos') val = -2;
    } else if (cat === 'chance' && score < 20) {
      val -= 10;
    } else if (cat === 'yatzy') {
      val += 30;
    } else if (cat === 'largeStraight' || cat === 'smallStraight' || cat === 'fullHouse') {
      val += 6;
    }
    if (val > bestVal) {
      bestVal = val;
      bestCat = cat;
    }
  }

  return bestCat;
}

export function getBotMove(
  state: YatzyState,
  botPlayerId: string,
  difficulty: Difficulty
): YatzyMove {
  if (state.rollsLeft === 3) {
    return { type: 'roll' };
  }

  const card = state.scorecards[botPlayerId];
  const bestScore = Math.max(
    ...ALL_CATEGORIES.filter((c) => card.scores[c] === undefined).map((c) =>
      calculateCategoryScore(state.dice, c)
    )
  );

  // Stop early on great hands
  if (
    state.rollsLeft === 0 ||
    (card.scores.yatzy === undefined && calculateCategoryScore(state.dice, 'yatzy') === 50) ||
    (card.scores.largeStraight === undefined && calculateCategoryScore(state.dice, 'largeStraight') === 40) ||
    (difficulty !== 'easy' && bestScore >= 25 && state.rollsLeft === 1 && Math.random() < 0.6)
  ) {
    return { type: 'score', category: pickBestCategory(state, botPlayerId, difficulty) };
  }

  // Decide which dice to hold (most frequent face)
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const d of state.dice) counts[d]++;
  let targetFace = 6;
  let maxCount = 0;
  for (let f = 1; f <= 6; f++) {
    if (counts[f] > maxCount || (counts[f] === maxCount && f > targetFace)) {
      maxCount = counts[f];
      targetFace = f;
    }
  }

  for (let i = 0; i < 5; i++) {
    const shouldHold = maxCount >= 2 ? state.dice[i] === targetFace : state.dice[i] >= 5;
    if (state.held[i] !== shouldHold) {
      return { type: 'toggle_hold', index: i };
    }
  }

  return { type: 'roll' };
}
