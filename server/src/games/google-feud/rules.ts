import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type GoogleFeudMove,
  type GoogleFeudState,
} from '../../../../shared/dist/games/google-feud/rules.js';

function projectStateForPlayer(state: GoogleFeudState) {
  if (state.phase === 'round_summary' || state.phase === 'finished') {
    return state;
  }
  const revealedSet = new Set(state.revealed.map((r) => r.rank));
  return {
    ...state,
    currentPrompt: {
      ...state.currentPrompt,
      answers: state.currentPrompt.answers.map((ans, idx) =>
        revealedSet.has(idx + 1) ? { text: ans.text } : { text: '' }
      ),
    },
  };
}

export const googleFeudServerGame: ServerGameModule<GoogleFeudState, GoogleFeudMove> = {
  id: 'google-feud',
  name: 'Google Feud',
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
  projectStateForPlayer,
  createInitialState: (players) => createInitialState(players),
  applyMove,
  evaluateOutcome,
};
