import type { GameModule } from '../../types/game';
import { LudoCardArt } from './Art';
import { LudoBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type LudoMove,
  type LudoState,
} from './rules';
import { ludoTutorial } from './Tutorial';

export const ludoGame: GameModule<LudoState, LudoMove> = {
  id: 'ludo',
  name: 'Ludo',
  tagline: 'Classic 2-player dice race to bring all 4 tokens home.',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: ludoTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  Board: LudoBoard,
  CardArt: LudoCardArt,
};
