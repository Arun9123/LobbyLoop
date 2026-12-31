import type { GameModule } from '../../types/game';
import { EscapeRoomBoard } from './Board';
import { EscapeRoomCardArt } from './CardArt';
import {
  applyEscapeRoomMove,
  createInitialEscapeRoomState,
  evaluateEscapeRoomOutcome,
} from './engine';
import type { EscapeRoomMove, EscapeRoomState } from './types';

export const escapeRoomGame: GameModule<EscapeRoomState, EscapeRoomMove> = {
  id: 'escape-room',
  name: 'Escape Room',
  tagline: 'Solve puzzles, uncover clues, and beat the clock.',
  minPlayers: 1,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: false,
  supportsRoom: true,
  uiConfig: {
    singlePlayerSubtitle: 'Play solo — solve the room at your own pace',
    showBotDifficulty: false,
    hideScoreboardCards: true,
  },
  createInitialState: createInitialEscapeRoomState,
  applyMove: applyEscapeRoomMove,
  evaluateOutcome: evaluateEscapeRoomOutcome,
  Board: EscapeRoomBoard,
  CardArt: EscapeRoomCardArt,
};
