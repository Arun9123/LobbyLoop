import type { GameModule } from '../../types/game';
import { ColorWarsCardArt } from './Art';
import { ColorWarsBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type ColorWarsMove,
  type ColorWarsState,
} from './rules';
import { colorWarsTutorial } from './Tutorial';

export const colorWarsGame: GameModule<ColorWarsState, ColorWarsMove> = {
  id: 'color-wars',
  name: 'Color Wars',
  tagline: 'Power up orbs to 4 dots to trigger chain reactions and wipe the board!',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: colorWarsTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    return {
      dotClass: state.colors[playerId] === 'blue' ? 'bg-indigo-600' : 'bg-rose-500',
      metric: `${state.counts[playerId] ?? 0} dots`,
      subtitle: `${state.cellCounts[playerId] ?? 0} cells`,
    };
  },
  Board: ColorWarsBoard,
  CardArt: ColorWarsCardArt,
};
