import type { GameModule } from '../../types/game';
import { ConnectFourCardArt } from './Art';
import { ConnectFourBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type ConnectFourMove,
  type ConnectFourState,
} from './rules';
import { connectFourTutorial } from './Tutorial';

export const connectFourGame: GameModule<ConnectFourState, ConnectFourMove> = {
  id: 'connect-four',
  name: 'Connect 4',
  tagline: 'Drop discs into the 7×6 grid and line up four.',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: connectFourTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  Board: ConnectFourBoard,
  CardArt: ConnectFourCardArt,
};
