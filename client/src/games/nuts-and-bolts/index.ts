import type { GameModule } from '../../types/game';
import { NutsAndBoltsCardArt } from './Art';
import { NutsAndBoltsBoard } from './Board';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type NutsAndBoltsMove,
  type NutsAndBoltsState,
} from './rules';
import { nutsAndBoltsTutorial } from './Tutorial';

export const nutsAndBoltsGame: GameModule<NutsAndBoltsState, NutsAndBoltsMove> = {
  id: 'nuts-and-bolts',
  name: 'Nuts & Bolts',
  tagline: 'Unscrew bolts and drop every overlapping plank.',
  minPlayers: 1,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: false,
  supportsRoom: true,
  uiConfig: {
    singlePlayerSubtitle: 'Play solo — unscrew overlapping planks',
    showBotDifficulty: true,
    simultaneousInRoom: true,
  },
  tutorial: nutsAndBoltsTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  Board: NutsAndBoltsBoard,
  CardArt: NutsAndBoltsCardArt,
};
