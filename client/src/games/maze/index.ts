import type { GameModule } from '../../types/game';
import { MazeCardArt } from './Art';
import { MazeBoard } from './Board';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type MazeMove,
  type MazeState,
} from './rules';
import { mazeTutorial } from './Tutorial';

export const mazeGame: GameModule<MazeState, MazeMove> = {
  id: 'maze',
  name: 'Maze',
  tagline: 'Navigate generated labyrinths and race to the exit.',
  minPlayers: 2,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: false,
  supportsRoom: true,
  uiConfig: {
    singlePlayerSubtitle: 'Play solo — 11×11, 17×17, or 23×23 maze',
    showBotDifficulty: true,
    simultaneousInRoom: true,
  },
  tutorial: mazeTutorial,
  createInitialState,
  applyMove,
  evaluateOutcome,
  Board: MazeBoard,
  CardArt: MazeCardArt,
};
