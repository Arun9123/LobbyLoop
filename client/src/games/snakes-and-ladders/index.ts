import type { GameModule } from '../../types/game';
import { SnakesAndLaddersCardArt } from './Art';
import { SnakesAndLaddersBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type SnakesAndLaddersMove,
  type SnakesAndLaddersState,
} from './rules';
import { snakesAndLaddersTutorial } from './Tutorial';

const DOT_MAP: Record<string, string> = {
  blue: 'bg-indigo-600',
  red: 'bg-rose-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-400',
};

export const snakesAndLaddersGame: GameModule<SnakesAndLaddersState, SnakesAndLaddersMove> = {
  id: 'snakes-and-ladders',
  name: 'Snakes & Ladders',
  tagline: 'Climb ladders, dodge snakes, and race to exact 100!',
  minPlayers: 2,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: snakesAndLaddersTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    const pos = state.positions[playerId] ?? 0;
    const colorClass = DOT_MAP[state.colors[playerId] ?? 'blue'] ?? 'bg-indigo-600';
    return {
      dotClass: colorClass,
      progressBarClass: colorClass,
      metric: `Sq ${pos}/100`,
      progressPct: pos,
    };
  },
  Board: SnakesAndLaddersBoard,
  CardArt: SnakesAndLaddersCardArt,
};
