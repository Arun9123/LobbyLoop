import type { GameModule } from '../../types/game';
import { OthelloCardArt } from './Art';
import { OthelloBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type OthelloMove,
  type OthelloState,
} from './rules';
import { othelloTutorial } from './Tutorial';

export const othelloGame: GameModule<OthelloState, OthelloMove> = {
  id: 'othello',
  name: 'Othello',
  tagline: 'Flank opponent discs on an 8×8 board to flip them.',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: othelloTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    const isDark = state.colors[playerId] === 'dark';
    return {
      dotClass: isDark ? 'bg-slate-900' : 'bg-emerald-500',
      metric: `${state.scores[playerId] ?? 0} discs`,
    };
  },
  Board: OthelloBoard,
  CardArt: OthelloCardArt,
};
