import type { GameModule } from '../../types/game';
import { YatzyCardArt } from './Art';
import { YatzyBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  getTotalScore,
  type YatzyMove,
  type YatzyState,
} from './rules';
import { yatzyTutorial } from './Tutorial';

const DOT_MAP: Record<string, string> = {
  blue: 'bg-indigo-600',
  red: 'bg-rose-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-400',
};

export const yatzyGame: GameModule<YatzyState, YatzyMove> = {
  id: 'yatzy',
  name: 'Yatzy',
  tagline: 'Roll 5 dice, chase straights & full houses, and chase the 50-pt Yatzy!',
  minPlayers: 2,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: yatzyTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    const card = state.scorecards[playerId];
    if (!card) return undefined;
    const filled = Object.keys(card.scores).length;
    return {
      dotClass: DOT_MAP[state.colors[playerId] ?? 'blue'] ?? 'bg-indigo-600',
      metric: `${getTotalScore(card)} pts`,
      subtitle: `${filled}/13 scored`,
    };
  },
  Board: YatzyBoard,
  CardArt: YatzyCardArt,
};
