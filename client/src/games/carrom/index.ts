import type { GameModule } from '../../types/game.ts';
import { CarromCardArt } from './Art.tsx';
import { CarromBoard } from './Board.tsx';
import { getBotMove } from './bot.ts';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type CarromMove,
  type CarromState,
} from './rules.ts';
import { carromTutorial } from './Tutorial.tsx';

export const carromGame: GameModule<CarromState, CarromMove> = {
  id: 'carrom',
  name: 'Carrom',
  tagline: 'Pocket all 9 coins and cover the Red Queen to claim the board.',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  CardArt: CarromCardArt,
  tutorial: carromTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    const isWhite = playerId === state.playerIds[0];
    const color = isWhite ? 'white' : 'black';
    const left = state.coins.filter((c) => c.color === color && !c.pocketed).length;
    const queenTag =
      state.queenOwnerId === playerId
        ? state.queenStatus === 'pending_cover'
          ? ' 👑?'
          : ' 👑'
        : '';
    return {
      dotClass: isWhite ? 'bg-white border border-slate-400' : 'bg-slate-900',
      metric: `${left} left${queenTag}`,
    };
  },
  Board: CarromBoard,
};
