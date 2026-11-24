import type { GameModule } from '../../types/game';
import { DotsAndBoxesCardArt } from './Art';
import { DotsAndBoxesBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type DotsAndBoxesMove,
  type DotsAndBoxesState,
} from './rules';

export const dotsAndBoxesGame: GameModule<DotsAndBoxesState, DotsAndBoxesMove> = {
  id: 'dots-and-boxes',
  name: 'Dots & Boxes',
  tagline: 'Connect dots, claim boxes, and chain extra turns.',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  Board: DotsAndBoxesBoard,
  CardArt: DotsAndBoxesCardArt,
};
