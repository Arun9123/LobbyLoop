import type { GameModule } from '../../types/game';
import { MancalaCardArt } from './Art';
import { MancalaBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  P1_STORE,
  P2_STORE,
  type MancalaMove,
  type MancalaState,
} from './rules';
import { mancalaTutorial } from './Tutorial';

export const mancalaGame: GameModule<MancalaState, MancalaMove> = {
  id: 'mancala',
  name: 'Mancala',
  tagline: 'Sow stones, chain extra turns, and capture opposite pits!',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: mancalaTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    const isP1 = state.playerIds[0] === playerId;
    const storeCount = state.pits[isP1 ? P1_STORE : P2_STORE];
    return {
      dotClass: isP1 ? 'bg-indigo-600' : 'bg-rose-500',
      metric: `${storeCount} stones`,
    };
  },
  Board: MancalaBoard,
  CardArt: MancalaCardArt,
};
