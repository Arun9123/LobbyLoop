import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  getTotalScore,
  isScorecardComplete,
} from '../../../../shared/dist/games/yatzy/rules.js';

export const yatzyServerGame: ServerGameModule<any, any> = {
  id: 'yatzy',
  name: 'Yatzy',
  minPlayers: 2,
  maxPlayers: 4,
  disconnectPolicy: 'eliminate',
  removePlayer: (state, playerId) => {
    const idx = state.playerIds.indexOf(playerId);
    if (idx === -1) return state;
    const nextIds = state.playerIds.filter((id: string) => id !== playerId);
    const nextScorecards = { ...state.scorecards };
    delete nextScorecards[playerId];
    const nextColors = { ...state.colors };
    delete nextColors[playerId];
    const nextCurrent =
      state.currentPlayerId === playerId && nextIds.length > 0
        ? nextIds[idx % nextIds.length]
        : state.currentPlayerId;

    let winnerId = state.winnerId;
    let isDraw = state.isDraw;
    let statusNote = state.statusNote;
    if (!winnerId && !isDraw && nextIds.length >= 1 && nextIds.every((id: string) => isScorecardComplete(nextScorecards[id]))) {
      let best = -Infinity;
      let leaders: string[] = [];
      for (const pid of nextIds) {
        const total = getTotalScore(nextScorecards[pid]);
        if (total > best) {
          best = total;
          leaders = [pid];
        } else if (total === best) {
          leaders.push(pid);
        }
      }
      if (leaders.length === 1) {
        winnerId = leaders[0];
        statusNote = `Game over! Winning score: ${best}`;
      } else {
        isDraw = true;
        statusNote = `Tie game at ${best} points!`;
      }
    }

    return {
      ...state,
      playerIds: nextIds,
      scorecards: nextScorecards,
      colors: nextColors,
      currentPlayerId: nextCurrent,
      winnerId,
      isDraw,
      statusNote,
      ...(state.currentPlayerId === playerId ? { rollsLeft: 3, held: [false, false, false, false, false] } : {}),
    };
  },
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
