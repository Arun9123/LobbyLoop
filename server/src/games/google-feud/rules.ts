import type { ServerGameModule } from '../../types.js';
import {
  MAX_STRIKES,
  TOTAL_ROUNDS,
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
  const { plausibleMisses: _omitted, ...promptBase } = state.currentPrompt;
  return {
    ...state,
    currentPrompt: {
      ...promptBase,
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
    const nextStrikes = { ...state.strikes };
    delete nextStrikes[playerId];
    const nextScores = { ...state.scores };
    delete nextScores[playerId];
    const nextStatuses = { ...state.playerStatuses };
    delete nextStatuses[playerId];

    let nextPhase = state.phase;
    let nextCurrent =
      state.currentPlayerId === playerId && nextIds.length > 0
        ? nextIds[idx % nextIds.length]
        : state.currentPlayerId;
    let winnerId = state.winnerId;
    let isDraw = state.isDraw;

    if (state.phase === 'guessing' && nextIds.length >= 1) {
      let nextActive: string | null = null;
      for (let offset = 0; offset < nextIds.length; offset++) {
        const cand = nextIds[(idx + offset) % nextIds.length];
        if ((nextStrikes[cand] ?? 0) < MAX_STRIKES) {
          nextActive = cand;
          break;
        }
      }
      if (nextActive === null) {
        if (state.roundNumber >= TOTAL_ROUNDS) {
          nextPhase = 'finished';
          let best = -1;
          let leaders: string[] = [];
          for (const pid of nextIds) {
            const sc = nextScores[pid] ?? 0;
            if (sc > best) {
              best = sc;
              leaders = [pid];
            } else if (sc === best) {
              leaders.push(pid);
            }
          }
          if (leaders.length === 1) winnerId = leaders[0];
          else isDraw = true;
        } else {
          nextPhase = 'round_summary';
          nextCurrent = nextIds[0];
        }
      } else if (state.currentPlayerId === playerId || (nextStrikes[nextCurrent] ?? 0) >= MAX_STRIKES) {
        nextCurrent = nextActive;
      }
    }

    return {
      ...state,
      phase: nextPhase,
      playerIds: nextIds,
      strikes: nextStrikes,
      scores: nextScores,
      playerStatuses: nextStatuses,
      currentPlayerId: nextCurrent,
      winnerId,
      isDraw,
    };
  },
  projectStateForPlayer,
  createInitialState: (players) => createInitialState(players),
  applyMove,
  evaluateOutcome,
};
