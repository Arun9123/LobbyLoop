import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/yatzy/rules.js';

export const yatzyServerGame: ServerGameModule<any, any> = {
  id: 'yatzy',
  name: 'Yatzy',
  minPlayers: 2,
  maxPlayers: 4,
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
