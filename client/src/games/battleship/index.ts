import type { GameModule } from '../../types/game';
import { BattleshipCardArt } from './Art';
import { BattleshipBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  isShipSunk,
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
  getPlayerCardDisplay(state, playerId) {
    if (state.phase === 'placement') {
      return {
        subtitle: state.ready[playerId] ? 'Ready' : 'Placing...',
      };
    }
    const board = state.boards[playerId];
    if (!board) return undefined;
    const alive = board.ships.filter((s) => !isShipSunk(s, board.shots)).length;
    return {
      metric: `${alive}/5 ships`,
    };
  },
  Board: BattleshipBoard,
  CardArt: BattleshipCardArt,
};
