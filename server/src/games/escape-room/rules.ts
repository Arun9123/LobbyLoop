import type { ServerGameModule } from '../../types.js';
import {
  applyEscapeRoomMove,
  createInitialEscapeRoomState,
  evaluateEscapeRoomOutcome,
  projectStateForPlayer,
} from '../../../../shared/dist/games/escape-room/engine.js';
import type {
  EscapeRoomMove,
  EscapeRoomState,
} from '../../../../shared/dist/games/escape-room/types.js';

export const escapeRoomServerGame: ServerGameModule<EscapeRoomState, EscapeRoomMove> = {
  id: 'escape-room',
  name: 'Escape Room',
  minPlayers: 2,
  maxPlayers: 4,
  simultaneousInRoom: true,
  disconnectPolicy: 'continue',
  allowsPostGameMove: (move) => {
    const t = (move as { type?: string } | null)?.type;
    return t === 'back_to_selector' || t === 'play_again';
  },
  projectStateForPlayer,
  createInitialState: createInitialEscapeRoomState,
  applyMove: applyEscapeRoomMove,
  evaluateOutcome: evaluateEscapeRoomOutcome,
};
