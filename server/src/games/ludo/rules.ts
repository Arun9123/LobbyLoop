import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
} from '../../../../shared/dist/games/ludo/rules.js';

export const ludoServerGame: ServerGameModule<any, any> = {
  id: 'ludo',
  name: 'Ludo',
  minPlayers: 2,
  maxPlayers: 4,
  disconnectPolicy: 'eliminate',
  removePlayer: (state, playerId) => {
    const idx = state.players.indexOf(playerId);
    if (idx === -1) return state;
    const nextPlayers = state.players.filter((id: string) => id !== playerId);
    const nextTokens = { ...state.tokens };
    delete nextTokens[playerId];
    const nextCurrent =
      state.currentPlayerId === playerId && nextPlayers.length > 0
        ? nextPlayers[idx % nextPlayers.length]
        : state.currentPlayerId;
    return {
      ...state,
      players: nextPlayers,
      tokens: nextTokens,
      currentPlayerId: nextCurrent,
      ...(state.currentPlayerId === playerId ? { dice: null, phase: 'roll' } : {}),
    };
  },
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move),
  evaluateOutcome,
};
