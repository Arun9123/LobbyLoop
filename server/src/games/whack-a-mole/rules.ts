import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/whack-a-mole/rules.js';

export const whackAMoleServerGame: ServerGameModule<any, any> = {
  id: 'whack-a-mole',
  name: 'Whack-A-Mole',
  minPlayers: 2,
  maxPlayers: 4,
  simultaneousInRoom: true,
  disconnectPolicy: 'continue',
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
