import type { GameModule } from '../../types/game';
import { CheckersCardArt } from './Art';
import { CheckersBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type CheckersMove,
  type CheckersState,
} from './rules';
import { checkersTutorial } from './Tutorial';

export const checkersGame: GameModule<CheckersState, CheckersMove> = {
  id: 'checkers',
  name: 'Checkers',
  tagline: 'Classic 8×8 draughts with mandatory chain jumps and kings.',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: checkersTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    return {
      dotClass: state.colors[playerId] === 'blue' ? 'bg-indigo-600' : 'bg-rose-500',
      metric: `${state.counts[playerId] ?? 0} left`,
    };
  },
  Board: CheckersBoard,
  CardArt: CheckersCardArt,
};
