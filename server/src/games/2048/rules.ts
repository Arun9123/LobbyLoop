import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/2048/rules.js';

export const game2048ServerGame: ServerGameModule<any, any> = {
  id: '2048',
  name: '2048',
  minPlayers: 1,
  maxPlayers: 4,
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
