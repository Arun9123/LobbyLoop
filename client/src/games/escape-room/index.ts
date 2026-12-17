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
  tagline: 'Solve randomized co-op puzzles, uncover clues, and beat the clock.',
  minPlayers: 1,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: false,
  supportsRoom: true,
  createInitialState: createInitialEscapeRoomState,
  applyMove: applyEscapeRoomMove,
  evaluateOutcome: evaluateEscapeRoomOutcome,
  Board: EscapeRoomBoard,
  CardArt: EscapeRoomCardArt,
};
