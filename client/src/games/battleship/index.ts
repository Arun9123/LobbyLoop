import type { GameModule } from '../../types/game';
import { BattleshipCardArt } from './Art';
import { BattleshipBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type BattleshipMove,
  type BattleshipState,
} from './rules';
import { battleshipTutorial } from './Tutorial';

export const battleshipGame: GameModule<BattleshipState, BattleshipMove> = {
  id: 'battleship',
  name: 'Battleship',
  tagline: 'Place your 5-ship fleet and sink the enemy.',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: battleshipTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  Board: BattleshipBoard,
  CardArt: BattleshipCardArt,
};
