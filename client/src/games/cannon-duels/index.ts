import type { GameModule } from '../../types/game.ts';
import { CannonDuelsCardArt } from './Art.tsx';
import { CannonDuelsBoard } from './Board.tsx';
import { getBotMove } from './bot.ts';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type CannonDuelsState,
  type CannonMove,
} from './rules.ts';
import { cannonDuelsTutorial } from './Tutorial.tsx';

export const cannonDuelsGame: GameModule<CannonDuelsState, CannonMove> = {
  id: 'cannon-duels',
  name: 'Cannon Duels',
  tagline: 'Dial in angle and power to blast through destructible hills.',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  CardArt: CannonDuelsCardArt,
  tutorial: cannonDuelsTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    const isP1 = playerId === state.playerIds[0];
    const hp = state.tanks[playerId]?.hp ?? 0;
    return {
      dotClass: isP1 ? 'bg-indigo-600' : 'bg-rose-500',
      metric: `${hp} HP`,
      progressPct: hp,
      progressBarClass: isP1 ? 'bg-indigo-600' : 'bg-rose-500',
    };
  },
  Board: CannonDuelsBoard,
};
