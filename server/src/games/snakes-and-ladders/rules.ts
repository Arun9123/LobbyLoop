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
  disconnectPolicy: 'eliminate',
  removePlayer: (state, playerId) => {
    const idx = state.playerIds.indexOf(playerId);
    if (idx === -1) return state;
    const nextIds = state.playerIds.filter((id: string) => id !== playerId);
    const nextCurrent =
      state.currentPlayerId === playerId && nextIds.length > 0
        ? nextIds[idx % nextIds.length]
        : state.currentPlayerId;
    return {
      ...state,
      playerIds: nextIds,
      currentPlayerId: nextCurrent,
    };
  },
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
