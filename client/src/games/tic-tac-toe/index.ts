import type { GameModule } from '../../types/game';
import { TicTacToeCardArt } from './Art';
import { TicTacToeBoard } from './Board';
import { getBotMove } from './bot';
import { applyMove, createInitialState, evaluateOutcome, type TicTacToeMove, type TicTacToeState } from './rules';

export const ticTacToeGame: GameModule<TicTacToeState, TicTacToeMove> = {
  id: 'tic-tac-toe',
  name: 'Tic-Tac-Toe',
  tagline: 'Quick 3×3 rounds - line up three in a row to win.',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  Board: TicTacToeBoard,
  CardArt: TicTacToeCardArt,
};
