import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/maze/rules.js';

export const mazeServerGame: ServerGameModule<any, any> = {
  id: 'maze',
  name: 'Maze',
  minPlayers: 2,
  maxPlayers: 4,
  simultaneousInRoom: true,
  disconnectPolicy: 'continue',
  removePlayer: (state, playerId) => {
    if (!state.playerIds.includes(playerId)) return state;
    const nextIds = state.playerIds.filter((id: string) => id !== playerId);
    const nextProgress = { ...state.progress };
    delete nextProgress[playerId];
    const nextStatuses = { ...state.playerStatuses };
    delete nextStatuses[playerId];
    const nextCurrent =
      state.currentPlayerId === playerId ? (nextIds[0] ?? '') : state.currentPlayerId;
    return {
      ...state,
      playerIds: nextIds,
      progress: nextProgress,
      playerStatuses: nextStatuses,
      currentPlayerId: nextCurrent,
    };
  },
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
