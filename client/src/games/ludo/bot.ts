import type { Difficulty } from '../../types/room';
import {
  getMovableTokens,
  SAFE_GLOBAL_TILES,
  toGlobalTrackIndex,
  type LudoMove,
  type LudoState,
} from './rules.ts';

export function getBotMove(
  state: LudoState,
  botPlayerId: string,
  difficulty: Difficulty
): LudoMove {
  if (state.phase === 'roll' || state.dice === null) {
    return { type: 'roll' };
  }

  const movable = getMovableTokens(state.tokens[botPlayerId], state.dice);
  if (movable.length === 0) return { type: 'roll' };

  if (difficulty === 'easy') {
    return { type: 'move', tokenIndex: movable[Math.floor(Math.random() * movable.length)] };
  }

  const myColor = state.colors[botPlayerId];
  let bestToken = movable[0];
  let bestScore = -Infinity;

  for (const idx of movable) {
    const cur = state.tokens[botPlayerId][idx];
    const nextPos = cur === -1 ? 0 : cur + state.dice;
    let score = nextPos;

    if (nextPos === 56) score += 200;
    if (cur === -1) score += 60;

    const globalIdx = toGlobalTrackIndex(myColor, nextPos);
    if (globalIdx !== null) {
      if (SAFE_GLOBAL_TILES.has(globalIdx)) score += 30;
      if (!SAFE_GLOBAL_TILES.has(globalIdx)) {
        for (const oppId of state.players) {
          if (oppId === botPlayerId) continue;
          const oppColor = state.colors[oppId];
          for (let i = 0; i < 4; i++) {
            if (toGlobalTrackIndex(oppColor, state.tokens[oppId][i]) === globalIdx) {
              score += 150;
            }
          }
        }
      }
    }

    if (difficulty === 'medium') {
      score += Math.random() * 25;
    }

    if (score > bestScore) {
      bestScore = score;
      bestToken = idx;
    }
  }

  return { type: 'move', tokenIndex: bestToken };
}
