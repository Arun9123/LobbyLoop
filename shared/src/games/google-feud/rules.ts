import type { GameOutcome, MoveResult } from '../../types.ts';
import type { Player } from '../../types.ts';
import { FEUD_PROMPTS, type FeudPrompt } from './prompts.ts';

export const TOTAL_ROUNDS = 3;
export const MAX_STRIKES = 3;

export interface RevealedAnswer {
  rank: number; // 1..10
  text: string;
  points: number;
  foundBy: string;
}

export interface GoogleFeudState {
  phase: 'guessing' | 'round_summary' | 'finished';
  seed: number;
  roundNumber: number; // 1..3
  promptIds: string[];
  currentPrompt: FeudPrompt;
  revealed: RevealedAnswer[];
  strikes: Record<string, number>;
  scores: Record<string, number>;
  playerIds: string[];
  currentPlayerId: string;
  wrongGuesses?: string[];
  lastGuess: {
    playerId: string;
    guess: string;
    correct: boolean;
    points: number;
    rank?: number;
  } | null;
  winnerId: string | null;
  isDraw: boolean;
  playerStatuses: Record<string, string>;
}

export type GoogleFeudMove =
  | { type: 'guess'; text: string }
  | { type: 'next_round' };

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeGuess(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokensOverlapMatch(guessNorm: string, targetNorm: string): boolean {
  if (guessNorm === targetNorm) return true;
  if (guessNorm.length >= 4 && targetNorm.includes(guessNorm)) return true;
  if (targetNorm.length >= 4 && guessNorm.includes(targetNorm)) return true;
  return false;
}

export function matchAnswer(
  prompt: FeudPrompt,
  rawGuess: string,
  revealedRanks: Set<number>
): { rank: number; text: string; points: number } | null {
  const guessNorm = normalizeGuess(rawGuess);
  if (!guessNorm || guessNorm.length < 2) return null;

  for (let i = 0; i < prompt.answers.length; i++) {
    const rank = i + 1;
    if (revealedRanks.has(rank)) continue;
    const ans = prompt.answers[i];
    const candidates = [ans.text, ...(ans.aliases ?? [])];
    for (const cand of candidates) {
      if (tokensOverlapMatch(guessNorm, normalizeGuess(cand))) {
        return {
          rank,
          text: ans.text,
          points: (11 - rank) * 1000,
        };
      }
    }
  }
  return null;
}

function pickPrompts(seed: number, recentPromptIds?: string[]): string[] {
  const rng = mulberry32(seed);
  const recentSet = new Set(recentPromptIds ?? []);
  const fresh = FEUD_PROMPTS.filter((p) => !recentSet.has(p.id));
  const pool = fresh.length >= TOTAL_ROUNDS ? fresh : [...FEUD_PROMPTS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, TOTAL_ROUNDS).map((p) => p.id);
}

function getPromptById(id: string): FeudPrompt {
  return FEUD_PROMPTS.find((p) => p.id === id) ?? FEUD_PROMPTS[0];
}

function buildStatuses(
  playerIds: string[],
  scores: Record<string, number>,
  strikes: Record<string, number>,
  phase: GoogleFeudState['phase']
): Record<string, string> {
  const statuses: Record<string, string> = {};
  for (const pid of playerIds) {
    const sc = scores[pid] ?? 0;
    const st = strikes[pid] ?? 0;
    if (phase === 'finished') {
      statuses[pid] = `${sc.toLocaleString()} pts`;
    } else if (st >= MAX_STRIKES) {
      statuses[pid] = `${sc.toLocaleString()} pts · Out (3✗)`;
    } else {
      statuses[pid] = `${sc.toLocaleString()} pts · ${'✗'.repeat(st) || 'No strikes'}`;
    }
  }
  return statuses;
}

function findNextActivePlayer(
  playerIds: string[],
  currentPlayerId: string,
  strikes: Record<string, number>
): string | null {
  const idx = playerIds.indexOf(currentPlayerId);
  for (let offset = 1; offset <= playerIds.length; offset++) {
    const cand = playerIds[(idx + offset) % playerIds.length];
    if ((strikes[cand] ?? 0) < MAX_STRIKES) {
      return cand;
    }
  }
  return null;
}

export function createInitialState(
  players: Player[],
  _difficulty?: unknown,
  customSeed?: number,
  recentPromptIds?: string[]
): GoogleFeudState {
  const seed = customSeed ?? Math.floor(Math.random() * 1_000_000_000) + 1;
  const promptIds = pickPrompts(seed, recentPromptIds);
  const playerIds = players.map((p) => p.id);
  const strikes: Record<string, number> = {};
  const scores: Record<string, number> = {};
  for (const pid of playerIds) {
    strikes[pid] = 0;
    scores[pid] = 0;
  }

  return {
    phase: 'guessing',
    seed,
    roundNumber: 1,
    promptIds,
    currentPrompt: getPromptById(promptIds[0]),
    revealed: [],
    strikes,
    scores,
    playerIds,
    currentPlayerId: playerIds[0] ?? '',
    wrongGuesses: [],
    lastGuess: null,
    winnerId: null,
    isDraw: false,
    playerStatuses: buildStatuses(playerIds, scores, strikes, 'guessing'),
  };
}

export function applyMove(
  state: GoogleFeudState,
  playerId: string,
  move: GoogleFeudMove
): MoveResult<GoogleFeudState> {
  if (state.phase === 'finished') {
    return { ok: false, error: 'Match already finished.' };
  }

  if (move.type === 'next_round') {
    if (state.phase !== 'round_summary') {
      return { ok: false, error: 'Current round is still active.' };
    }
    const nextRound = state.roundNumber + 1;
    const freshStrikes: Record<string, number> = {};
    for (const pid of state.playerIds) freshStrikes[pid] = 0;
    const starter = state.playerIds[(nextRound - 1) % state.playerIds.length] ?? state.playerIds[0];

    return {
      ok: true,
      state: {
        ...state,
        phase: 'guessing',
        roundNumber: nextRound,
        currentPrompt: getPromptById(state.promptIds[nextRound - 1]),
        revealed: [],
        strikes: freshStrikes,
        currentPlayerId: starter,
        wrongGuesses: [],
        lastGuess: null,
        playerStatuses: buildStatuses(state.playerIds, state.scores, freshStrikes, 'guessing'),
      },
    };
  }

  if (move.type !== 'guess') {
    return { ok: false, error: 'Invalid move.' };
  }
  if (state.phase !== 'guessing') {
    return { ok: false, error: 'Round has ended.' };
  }
  if (playerId !== state.currentPlayerId) {
    return { ok: false, error: 'Wait for your turn.' };
  }
  if ((state.strikes[playerId] ?? 0) >= MAX_STRIKES) {
    return { ok: false, error: 'You are out for this round (3 strikes).' };
  }

  const guessText = move.text.trim();
  if (!guessText) {
    return { ok: false, error: 'Enter a guess first.' };
  }

  const revealedRanks = new Set(state.revealed.map((r) => r.rank));
  const hit = matchAnswer(state.currentPrompt, guessText, revealedRanks);

  const nextScores = { ...state.scores };
  const nextStrikes = { ...state.strikes };
  let nextRevealed = state.revealed;
  let nextWrongGuesses = state.wrongGuesses ?? [];

  if (hit) {
    nextScores[playerId] = (nextScores[playerId] ?? 0) + hit.points;
    nextRevealed = [
      ...state.revealed,
      { rank: hit.rank, text: hit.text, points: hit.points, foundBy: playerId },
    ];
  } else {
    nextStrikes[playerId] = (nextStrikes[playerId] ?? 0) + 1;
    const norm = normalizeGuess(guessText);
    if (norm && !nextWrongGuesses.includes(norm)) {
      nextWrongGuesses = [...nextWrongGuesses, norm];
    }
  }

  const allFound = nextRevealed.length === state.currentPrompt.answers.length;
  const nextActive = findNextActivePlayer(state.playerIds, playerId, nextStrikes);
  const roundEnded = allFound || nextActive === null;

  let nextPhase: GoogleFeudState['phase'] = 'guessing';
  let winnerId: string | null = null;
  let isDraw = false;
  let nextCurrentPlayerId = nextActive ?? state.playerIds[0];

  if (roundEnded) {
    if (state.roundNumber >= TOTAL_ROUNDS) {
      nextPhase = 'finished';
      let best = -1;
      let leaders: string[] = [];
      for (const pid of state.playerIds) {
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
      // Keep human in control during summary so bot doesn't auto-advance
      nextCurrentPlayerId = state.playerIds[0] ?? playerId;
    }
  }

  return {
    ok: true,
    state: {
      ...state,
      phase: nextPhase,
      revealed: nextRevealed,
      strikes: nextStrikes,
      scores: nextScores,
      currentPlayerId: nextCurrentPlayerId,
      wrongGuesses: nextWrongGuesses,
      lastGuess: {
        playerId,
        guess: guessText,
        correct: Boolean(hit),
        points: hit?.points ?? 0,
        rank: hit?.rank,
      },
      winnerId,
      isDraw,
      playerStatuses: buildStatuses(state.playerIds, nextScores, nextStrikes, nextPhase),
    },
  };
}

export function evaluateOutcome(state: GoogleFeudState): GameOutcome {
  if (state.phase === 'finished') {
    if (state.winnerId) {
      return { status: 'won', winnerId: state.winnerId };
    }
    if (state.isDraw) {
      return { status: 'draw' };
    }
  }
  return { status: 'ongoing' };
}
