import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/cannon-duels/rules.js';

export const cannonDuelsServerGame: ServerGameModule<any, any> = {
  id: 'cannon-duels',
  name: 'Cannon Duels',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
