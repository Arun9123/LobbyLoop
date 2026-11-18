import type { GameModule } from '../../types/game';
import { TicTacToeCardArt } from './Art';
import { TicTacToeBoard } from './Board';
import { getBotMove } from './bot';
import { applyMove, createInitialState, evaluateOutcome, type TicTacToeMove, type TicTacToeState } from './rules';

export const ticTacToeGame: GameModule<TicTacToeState, TicTacToeMove> = {
  id: 'tic-tac-toe',
  name: 'Tic-Tac-Toe',
  tagline: 'Classic 3×3 tactics with a sharp Minimax bot.',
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
