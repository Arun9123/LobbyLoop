import type { Difficulty } from '../../types/room';
import {
  applyMove,
  getLegalMoves,
  getPipCount,
  type BackgammonMove,
  type BackgammonState,
  type BgColor,
} from './rules.ts';

function evaluatePosition(state: BackgammonState, color: BgColor): number {
  const opp: BgColor = color === 'blue' ? 'red' : 'blue';
  const sign = color === 'blue' ? 1 : -1;

  let score = state.borneOff[color] * 55 - state.borneOff[opp] * 55;
  score += (getPipCount(state, opp) - getPipCount(state, color)) * 1.1;
  score += state.bar[opp] * 35 - state.bar[color] * 40;

  for (let i = 0; i < 24; i++) {
    const v = state.points[i];
    if (v === sign) {
      // Exposed blot penalty (stronger in opponent's home)
      const danger = color === 'blue' ? (i > 12 ? 18 : 10) : i < 11 ? 18 : 10;
      score -= danger;
    } else if (sign * v >= 2) {
      // Made point bonus (prime & home board)
      const inHome = color === 'blue' ? i <= 5 : i >= 18;
      score += inHome ? 14 : 9;
    }
  }
  return score;
}

export function getBotMove(
  state: BackgammonState,
  botPlayerId: string,
  difficulty: Difficulty
): BackgammonMove {
  if (state.phase === 'roll') {
    return { type: 'roll' };
  }

  const legal = getLegalMoves(state);
  if (legal.length === 0) return { type: 'roll' };
  if (legal.length === 1) return { type: 'move', ...legal[0] };

  if (difficulty === 'easy' && Math.random() < 0.7) {
    const m = legal[Math.floor(Math.random() * legal.length)];
    return { type: 'move', ...m };
  }

  const color = state.turn;
  let bestScore = -Infinity;
  let bestSteps = [legal[0]];

  for (const step of legal) {
    const res = applyMove(state, botPlayerId, { type: 'move', ...step });
    if (!res.ok) continue;
    let val = evaluatePosition(res.state, color);
    if (res.state.winnerId === botPlayerId) val = 100000;
    if (step.to === 'off') val += 30;
    if (res.state.lastStep?.hit) val += difficulty === 'hard' ? 28 : 18;

    if (val > bestScore) {
      bestScore = val;
      bestSteps = [step];
    } else if (val === bestScore) {
      bestSteps.push(step);
    }
  }

  const pick = bestSteps[Math.floor(Math.random() * bestSteps.length)];
  return { type: 'move', ...pick };
}
