import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/dots-and-boxes/rules.js';

export const dotsAndBoxesServerGame: ServerGameModule<any, any> = {
  id: 'dots-and-boxes',
  name: 'Dots & Boxes',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
