import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/2048/rules.js';

export const game2048ServerGame: ServerGameModule<any, any> = {
  id: '2048',
  name: '2048',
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

    let winnerId = state.winnerId;
    let isDraw = state.isDraw;
    if (!winnerId && !isDraw && nextIds.length >= 1 && nextIds.every((id: string) => nextBoards[id]?.gameOver)) {
      let bestScore = -1;
      let leaders: string[] = [];
      for (const id of nextIds) {
        const sc = nextBoards[id].score;
        if (sc > bestScore) {
          bestScore = sc;
          leaders = [id];
        } else if (sc === bestScore) {
          leaders.push(id);
        }
      }
      if (leaders.length === 1) winnerId = leaders[0];
      else isDraw = true;
    }

    return {
      ...state,
      playerIds: nextIds,
      boards: nextBoards,
      playerStatuses: nextStatuses,
      currentPlayerId: nextCurrent,
      winnerId,
      isDraw,
    };
  },
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
