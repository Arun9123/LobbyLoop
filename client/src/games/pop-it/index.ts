import type { GameModule } from '../../types/game';
import { PopItCardArt } from './Art';
import { PopItBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type PopItMove,
  type PopItState,
} from './rules';
import { popItTutorial } from './Tutorial';

export const popItGame: GameModule<PopItState, PopItMove> = {
  id: 'pop-it',
  name: 'Pop It',
  tagline: 'Pop connected rainbow bubbles—force your rival to pop the last one!',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: popItTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    const popped = state.poppedCount[playerId] ?? 0;
    return {
      dotClass: state.colors[playerId] === 'blue' ? 'bg-indigo-600' : 'bg-rose-500',
      metric: `${popped} popped`,
    };
  },
  Board: PopItBoard,
  CardArt: PopItCardArt,
};
