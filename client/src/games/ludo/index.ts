import type { GameModule } from '../../types/game';
import { LudoCardArt } from './Art';
import { LudoBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type LudoMove,
  type LudoState,
} from './rules';
import { ludoTutorial } from './Tutorial';

export const ludoGame: GameModule<LudoState, LudoMove> = {
  id: 'ludo',
  name: 'Ludo',
  tagline: 'Classic 2-player dice race to bring all 4 tokens home.',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: ludoTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    const tokens = state.tokens[playerId] ?? [];
    const finished = tokens.filter((t) => t === 56).length;
    return {
      metric: `${finished}/4 home`,
    };
  },
  Board: LudoBoard,
  CardArt: LudoCardArt,
};
