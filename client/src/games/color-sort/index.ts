import type { GameModule } from '../../types/game';
import { ColorSortCardArt } from './Art';
import { ColorSortBoard } from './Board';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type ColorSortMove,
  type ColorSortState,
} from './rules';
import { colorSortTutorial } from './Tutorial';

export const colorSortGame: GameModule<ColorSortState, ColorSortMove> = {
  id: 'color-sort',
  name: 'Color Sort',
  tagline: 'Sort 6 vibrant ball colors into pure test tubes.',
  minPlayers: 2,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: false,
  supportsRoom: true,
  uiConfig: {
    singlePlayerSubtitle: 'Play solo — 6-color ball sort puzzle',
    showBotDifficulty: false,
    simultaneousInRoom: true,
  },
  tutorial: colorSortTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  Board: ColorSortBoard,
  CardArt: ColorSortCardArt,
};
