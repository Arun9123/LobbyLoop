import type { GameModule } from '../../types/game';
import { MemoryCardArt } from './Art';
import { MemoryBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type MemoryMove,
  type MemoryState,
} from './rules';
import { memoryTutorial } from './Tutorial';

export const memoryGame: GameModule<MemoryState, MemoryMove> = {
  id: 'memory',
  name: 'Memory',
  tagline: 'Flip, recall, and match all 11 icon pairs—matches earn bonus turns!',
  minPlayers: 2,
  maxPlayers: 2,
  supportsSinglePlayer: true,
  supportsPassAndPlay: true,
  supportsRoom: true,
  tutorial: memoryTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    return {
      dotClass: state.colors[playerId] === 'blue' ? 'bg-indigo-600' : 'bg-rose-500',
      metric: `${state.scores[playerId] ?? 0} pairs`,
    };
  },
  Board: MemoryBoard,
  CardArt: MemoryCardArt,
};
