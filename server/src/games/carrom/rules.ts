import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/carrom/rules.js';

export const carromServerGame: ServerGameModule<any, any> = {
  id: 'carrom',
  name: 'Carrom',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
