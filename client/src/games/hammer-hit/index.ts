import type { GameModule } from '../../types/game';
import { HammerHitCardArt } from './Art';
import { HammerHitBoard } from './Board';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type HammerHitMove,
  type HammerHitState,
} from './rules';
import { hammerHitTutorial } from './Tutorial';

export const hammerHitGame: GameModule<HammerHitState, HammerHitMove> = {
  id: 'hammer-hit',
  name: 'Hammer Hit',
  tagline: 'Smash moles & golden helmets, dodge bombs, and build ×3 combos!',
  minPlayers: 1,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: false,
  supportsRoom: true,
  uiConfig: {
    singlePlayerSubtitle: 'Play solo — 20-wave arcade reflex blitz',
    showBotDifficulty: true,
    simultaneousInRoom: true,
  },
  tutorial: hammerHitTutorial,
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
  Board: HammerHitBoard,
  CardArt: HammerHitCardArt,
};
