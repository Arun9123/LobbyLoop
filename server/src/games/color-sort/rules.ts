import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/color-sort/rules.js';

export const colorSortServerGame: ServerGameModule<any, any> = {
  id: 'color-sort',
  name: 'Color Sort',
  minPlayers: 2,
  maxPlayers: 4,
  simultaneousInRoom: true,
  disconnectPolicy: 'continue',
  removePlayer: (state, playerId) => {
    if (!state.playerIds.includes(playerId)) return state;
    const nextIds = state.playerIds.filter((id: string) => id !== playerId);
    const nextBoards = { ...state.boards };
    delete nextBoards[playerId];
    const nextStatuses = { ...state.playerStatuses };
    delete nextStatuses[playerId];
    const nextCurrent =
      state.currentPlayerId === playerId ? (nextIds[0] ?? '') : state.currentPlayerId;
    return {
      ...state,
      playerIds: nextIds,
      boards: nextBoards,
      playerStatuses: nextStatuses,
      currentPlayerId: nextCurrent,
    };
  },
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
