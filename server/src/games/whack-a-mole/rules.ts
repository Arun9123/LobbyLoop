import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/whack-a-mole/rules.js';

export const whackAMoleServerGame: ServerGameModule<any, any> = {
  id: 'whack-a-mole',
  name: 'Whack-A-Mole',
  minPlayers: 1,
  maxPlayers: 4,
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
