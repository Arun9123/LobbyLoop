import type { GameModule } from '../../types/game';
import { HexDuelsCardArt } from './Art';
import { HexDuelsBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type HexDuelsMove,
  type HexDuelsState,
} from './rules';
import { hexDuelsTutorial } from './Tutorial';

export const hexDuelsGame: GameModule<HexDuelsState, HexDuelsMove> = {
  id: 'hex-duels',
  name: 'Hex Duels',
  tagline: 'Connect opposite sides on a 9×9 hex board—no draws possible.',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: hexDuelsTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    const isBlue = state.colors[playerId] === 'blue';
    return {
      dotClass: isBlue ? 'bg-indigo-600' : 'bg-rose-500',
      subtitle: isBlue ? 'Top ↔ Bottom' : 'Left ↔ Right',
    };
  },
  Board: HexDuelsBoard,
  CardArt: HexDuelsCardArt,
};
