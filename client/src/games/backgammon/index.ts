import type { GameModule } from '../../types/game';
import { BackgammonCardArt } from './Art';
import { BackgammonBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type BackgammonMove,
  type BackgammonState,
} from './rules';
import { backgammonTutorial } from './Tutorial';

export const backgammonGame: GameModule<BackgammonState, BackgammonMove> = {
  id: 'backgammon',
  name: 'Backgammon',
  tagline: 'Hit blots, block points, and bear off all 15 checkers first!',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: backgammonTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    const color = state.colors[playerId] ?? 'blue';
    const off = state.borneOff[color] ?? 0;
    return {
      dotClass: color === 'blue' ? 'bg-indigo-600' : 'bg-rose-500',
      metric: `${off}/15 off`,
    };
  },
  Board: BackgammonBoard,
  CardArt: BackgammonCardArt,
};
