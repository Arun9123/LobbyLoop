import type { GameModule } from '../../types/game.ts';
import { ChessCardArt, renderCapturedPiecesNode } from './Art.tsx';
import { ChessBoard } from './Board.tsx';
import { getBotMove } from './bot.ts';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type ChessMove,
  type ChessState,
} from './rules.ts';
import { chessTutorial } from './Tutorial.tsx';

export const chessGame: GameModule<ChessState, ChessMove> = {
  id: 'chess',
  name: 'Chess',
  tagline: 'Classic 8×8 strategy with castling, en passant, and promotion.',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  CardArt: ChessCardArt,
  tutorial: chessTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId, { isTurn }) {
    const isWhite = playerId === state.playerIds[0];
    return {
      dotClass: isWhite ? 'bg-white border border-slate-400' : 'bg-slate-900',
      extraNode: renderCapturedPiecesNode(state.board, isWhite ? 'b' : 'w', Boolean(state.inCheck && isTurn)),
    };
  },
  Board: ChessBoard,
};
