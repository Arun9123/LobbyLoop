import type { GameModule } from '../../types/game';
import { GoogleFeudCardArt } from './Art';
import { GoogleFeudBoard } from './Board';
import { getBotMove } from './bot';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  MAX_STRIKES,
  type GoogleFeudMove,
  type GoogleFeudState,
} from './rules';
import { googleFeudTutorial } from './Tutorial';

const RECENT_PROMPTS_KEY = 'lobbyloop_feud_recent_v1';
const MAX_RECENT_PROMPTS = 30;

function getRecentPromptIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_PROMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function saveRecentPromptIds(promptIds: string[]): void {
  try {
    const prev = getRecentPromptIds();
    const merged = [...promptIds, ...prev.filter((id) => !promptIds.includes(id))].slice(0, MAX_RECENT_PROMPTS);
    localStorage.setItem(RECENT_PROMPTS_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
}

export const googleFeudGame: GameModule<GoogleFeudState, GoogleFeudMove> = {
  id: 'google-feud',
  name: 'Google Feud',
  tagline: 'Guess the top autocomplete searches across 3 rounds.',
  minPlayers: 2,
  maxPlayers: 4,
  supportsSinglePlayer: true,
  supportsPassAndPlay: false,
  supportsRoom: true,
  tutorial: googleFeudTutorial,
  createInitialState: (players, difficulty) => {
    const recent = getRecentPromptIds();
    const state = createInitialState(players, difficulty, undefined, recent);
    saveRecentPromptIds(state.promptIds);
    return state;
  },
  applyMove,
  evaluateOutcome,
  getBotMove,
  getPlayerCardDisplay(state, playerId) {
    const pts = state.scores[playerId] ?? 0;
    const strikes = state.strikes[playerId] ?? 0;
    return {
      metric: `${pts.toLocaleString()} pts`,
      subtitle:
        state.phase === 'round_summary'
          ? 'Round ended'
          : `${strikes}/${MAX_STRIKES} strikes`,
    };
  },
  Board: GoogleFeudBoard,
  CardArt: GoogleFeudCardArt,
};
