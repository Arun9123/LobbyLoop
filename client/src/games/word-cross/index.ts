import type { GameModule } from '../../types/game';
import { WordCrossCardArt } from './Art';
import { WordCrossBoard } from './Board';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type WordCrossMove,
  type WordCrossState,
} from './rules';
import { wordCrossTutorial } from './Tutorial';

export const wordCrossGame: GameModule<WordCrossState, WordCrossMove> = {
  id: 'word-cross',
  name: 'Word Cross',
  tagline: 'Connect wheel letters to complete intersecting crosswords.',
  minPlayers: 1,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: false,
  supportsRoom: true,
  uiConfig: {
    singlePlayerSubtitle: 'Play solo — drag or type words to fill the grid',
    showBotDifficulty: true,
    simultaneousInRoom: true,
  },
  tutorial: wordCrossTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  Board: WordCrossBoard,
  CardArt: WordCrossCardArt,
};
