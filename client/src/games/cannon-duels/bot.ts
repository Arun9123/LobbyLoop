import type { Difficulty } from '../../types/room.ts';
import {
  BLAST_R,
  getTankBounds,
  getTerrainY,
  simulateProjectile,
  type CannonDuelsState,
  type CannonMove,
} from './rules.ts';

export function getBotMove(
  state: CannonDuelsState,
  botId: string,
  difficulty: Difficulty
): CannonMove {
  const botTank = state.tanks[botId];
  const oppId = state.playerIds[0] === botId ? state.playerIds[1] : state.playerIds[0];
  const opp = state.tanks[oppId];
  const oppY = getTerrainY(state.terrain, opp.x) - 4;

  // Occasionally roll a few pixels when fuel allows so movement is part of bot play too
  if (botTank && botTank.fuelLeft >= 14 && state.shotSeq > 0 && Math.random() < 0.35) {
    const { minX, maxX } = getTankBounds(state.playerIds, botId);
    const shift = (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 10);
    const targetX = Math.max(minX, Math.min(maxX, botTank.x + shift));
    if (Math.abs(targetX - botTank.x) >= 6) {
      return { type: 'move', toX: Math.round(targetX) };
    }
  }

  let bestAngle = 45;
  let bestPower = 65;
  let bestScore = -Infinity;

  for (let angle = 20; angle <= 75; angle += 5) {
    for (let power = 25; power <= 95; power += 5) {
      const sim = simulateProjectile(
        state.terrain,
        state.tanks,
        state.playerIds,
        botId,
        angle,
        power
      );
      if (sim.outOfBounds) continue;
      const d = Math.hypot(sim.impactX - opp.x, sim.impactY - oppY);
      let score = -d;
      if (d <= BLAST_R) score += 120;
      const selfY = getTerrainY(state.terrain, botTank.x) - 4;
      if (Math.hypot(sim.impactX - botTank.x, sim.impactY - selfY) <= BLAST_R) score -= 200;

      if (score > bestScore) {
        bestScore = score;
        bestAngle = angle;
        bestPower = power;
      }
    }
  }

  const angleErr =
    difficulty === 'easy'
      ? (Math.random() - 0.5) * 20
      : difficulty === 'medium'
      ? (Math.random() - 0.5) * 9
      : (Math.random() - 0.5) * 2.5;
  const powerErr =
    difficulty === 'easy'
      ? (Math.random() - 0.5) * 22
      : difficulty === 'medium'
      ? (Math.random() - 0.5) * 9
      : (Math.random() - 0.5) * 2.5;

  return {
    type: 'fire',
    angleDeg: Math.max(5, Math.min(85, Math.round(bestAngle + angleErr))),
    power: Math.max(15, Math.min(100, Math.round(bestPower + powerErr))),
  };
}
