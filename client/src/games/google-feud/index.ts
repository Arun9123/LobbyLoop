import type { GameModule } from '../../types/game';
import { GoogleFeudCardArt } from './Art';
import { GoogleFeudBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  MAX_STRIKES,
  type GoogleFeudMove,
  type GoogleFeudState,
} from './rules';
import { googleFeudTutorial } from './Tutorial';

export const googleFeudGame: GameModule<GoogleFeudState, GoogleFeudMove> = {
  id: 'google-feud',
  name: 'Google Feud',
  tagline: 'Guess the top autocomplete searches across 3 rounds.',
  minPlayers: 2,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: false,
  supportsRoom: true,
  tutorial: googleFeudTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    const pts = state.scores[playerId] ?? 0;
    const strikes = state.strikes[playerId] ?? 0;
    return {
      metric: `${pts.toLocaleString()} pts`,
      subtitle:
        state.phase === 'round_summary'
          ? 'Round ended'
          : `${strikes}/${MAX_STRIKES} strikes`,
    };
  },
  Board: GoogleFeudBoard,
  CardArt: GoogleFeudCardArt,
};
