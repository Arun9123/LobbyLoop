import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/maze/rules.js';

export const mazeServerGame: ServerGameModule<any, any> = {
  id: 'maze',
  name: 'Maze',
  minPlayers: 1,
  maxPlayers: 4,
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
