import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/snakes-and-ladders/rules.js';

export const snakesAndLaddersServerGame: ServerGameModule<any, any> = {
  id: 'snakes-and-ladders',
  name: 'Snakes & Ladders',
  minPlayers: 2,
  maxPlayers: 4,
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
