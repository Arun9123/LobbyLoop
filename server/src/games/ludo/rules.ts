import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/ludo/rules.js';

export const ludoServerGame: ServerGameModule<any, any> = {
  id: 'ludo',
  name: 'Ludo',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
