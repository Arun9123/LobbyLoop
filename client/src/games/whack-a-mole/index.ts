import type { GameModule } from '../../types/game';
import { WhackAMoleCardArt } from './Art';
import { WhackAMoleBoard } from './Board';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type WhackAMoleMove,
  type WhackAMoleState,
} from './rules';
import { whackAMoleTutorial } from './Tutorial';

export const whackAMoleGame: GameModule<WhackAMoleState, WhackAMoleMove> = {
  id: 'whack-a-mole',
  name: 'Whack-A-Mole',
  tagline: 'Smash moles & golden helmets, dodge bombs, and build ×3 combos!',
  minPlayers: 2,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: false,
  supportsRoom: true,
  uiConfig: {
    singlePlayerSubtitle: 'Play solo — 20-wave arcade reflex blitz',
    showBotDifficulty: true,
    simultaneousInRoom: true,
  },
  tutorial: whackAMoleTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getPlayerCardDisplay(state, playerId) {
    const b = state.boards[playerId];
    if (!b) return undefined;
    return {
      metric: `${b.score} pts`,
      subtitle: b.finished ? `Best ×${b.maxCombo}` : `Combo ${b.combo}`,
    };
  },
  Board: WhackAMoleBoard,
  CardArt: WhackAMoleCardArt,
};
