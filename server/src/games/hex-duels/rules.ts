import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/hex-duels/rules.js';

export const hexDuelsServerGame: ServerGameModule<any, any> = {
  id: 'hex-duels',
  name: 'Hex Duels',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
