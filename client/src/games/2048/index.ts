import type { GameModule } from '../../types/game';
import { Game2048CardArt } from './Art';
import { Game2048Board } from './Board';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type Game2048Move,
  type Game2048State,
} from './rules';
import { game2048Tutorial } from './Tutorial';

export const game2048: GameModule<Game2048State, Game2048Move> = {
  id: '2048',
  name: '2048',
  tagline: 'Slide tiles to merge powers of 2 and reach 2048.',
  minPlayers: 1,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: false,
  supportsRoom: true,
  uiConfig: {
    singlePlayerSubtitle: 'Play solo — classic 4×4 sliding puzzle',
    showBotDifficulty: false,
    simultaneousInRoom: true,
  },
  tutorial: game2048Tutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  Board: Game2048Board,
  CardArt: Game2048CardArt,
};
