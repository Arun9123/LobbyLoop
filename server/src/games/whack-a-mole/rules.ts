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
    if (!winnerId && !isDraw && nextIds.length >= 1 && nextIds.every((id: string) => nextBoards[id]?.finished)) {
      if (nextIds.length === 1) {
        winnerId = nextIds[0];
      } else {
        let bestScore = -Infinity;
        let leaders: string[] = [];
        for (const id of nextIds) {
          const s = nextBoards[id].score;
          if (s > bestScore) {
            bestScore = s;
            leaders = [id];
          } else if (s === bestScore) {
            leaders.push(id);
          }
        }
        if (leaders.length === 1) winnerId = leaders[0];
        else isDraw = true;
      }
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
