import type { Difficulty } from '../../types/room.ts';
import {
  BASELINE_MAX_X,
  BASELINE_MIN_X,
  CARROM_POCKETS,
  findClosestValidStrikerX,
  getBaselineY,
  simulateCarromShot,
  type CarromMove,
  type CarromState,
  type CoinColor,
} from './rules.ts';

export function getBotMove(
  state: CarromState,
  botId: string,
  difficulty: Difficulty
): CarromMove {
  const myColor: CoinColor = botId === state.playerIds[0] ? 'white' : 'black';
  const baselineY = getBaselineY(state, botId);

  const ownCoins = state.coins.filter((c) => c.color === myColor && !c.pocketed);
  const queen = state.coins.find((c) => c.id === 'queen' && !c.pocketed);
  const targets =
    state.queenStatus === 'pending_cover'
      ? ownCoins
      : queen && ownCoins.length <= 3
      ? [queen, ...ownCoins]
      : ownCoins;

  let bestStrikerX = 100;
  let bestAngle = botId === state.playerIds[0] ? -Math.PI / 2 : Math.PI / 2;
  let bestPower = 0.72;
  let bestScore = -Infinity;

  const strikerCandidates = [52, 76, 100, 124, 148].map((px) =>
    findClosestValidStrikerX(state.coins, px, baselineY)
  );

  for (const sx of strikerCandidates) {
    for (const coin of targets.slice(0, 5)) {
      for (const pocket of CARROM_POCKETS) {
        const dx = pocket.x - coin.x;
        const dy = pocket.y - coin.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 1) continue;
        const gx = coin.x - (dx / dist) * 10.6;
        const gy = coin.y - (dy / dist) * 10.6;
        const angle = Math.atan2(gy - baselineY, gx - sx);
        const power = Math.min(0.92, Math.max(0.45, 0.4 + (Math.hypot(gx - sx, gy - baselineY) + dist) / 300));

        const sim = simulateCarromShot(state.coins, sx, baselineY, angle, power, false);
        let score = 0;
        if (sim.strikerPocketed) score -= 500;
        for (const pid of sim.pocketedIds) {
          if (pid.startsWith(myColor === 'white' ? 'w-' : 'b-')) score += 200;
          else if (pid === 'queen') score += 160;
          else score -= 30;
        }
        if (score > bestScore) {
          bestScore = score;
          bestStrikerX = sx;
          bestAngle = angle;
          bestPower = power;
        }
      }
    }
  }

  if (bestScore < 0 && ownCoins.length > 0) {
    const sx = findClosestValidStrikerX(state.coins, 100, baselineY);
    const coin = ownCoins[0];
    bestStrikerX = sx;
    bestAngle = Math.atan2(coin.y - baselineY, coin.x - sx);
    bestPower = 0.78;
  }

  const angleJitter =
    difficulty === 'easy'
      ? (Math.random() - 0.5) * 0.28
      : difficulty === 'medium'
      ? (Math.random() - 0.5) * 0.1
      : (Math.random() - 0.5) * 0.02;

  return {
    type: 'strike',
    strikerX: Math.max(BASELINE_MIN_X, Math.min(BASELINE_MAX_X, bestStrikerX)),
    angle: bestAngle + angleJitter,
    power: bestPower,
  };
}
