import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export type FeudCategory = 'Questions' | 'Everyday' | 'Culture' | 'People';

export interface FeudAnswer {
  text: string;
  aliases?: string[];
}

export interface FeudPrompt {
  id: string;
  category: FeudCategory;
  prefix: string;
  answers: FeudAnswer[];
}

export const TOTAL_ROUNDS = 3;
export const MAX_STRIKES = 3;

const FEUD_PROMPTS: FeudPrompt[] = [
  {
    id: 'q-how-do-i',
    category: 'Questions',
    prefix: 'How do I...',
    answers: [
      { text: 'screenshot on windows', aliases: ['screenshot', 'take a screenshot'] },
      { text: 'tie a tie', aliases: ['tie a necktie'] },
      { text: 'lose weight fast', aliases: ['lose weight'] },
      { text: 'fall asleep fast', aliases: ['fall asleep', 'sleep faster'] },
      { text: 'cook rice', aliases: ['make rice', 'boil rice'] },
      { text: 'delete my account', aliases: ['delete account'] },
      { text: 'boil an egg', aliases: ['boil eggs', 'hard boil an egg'] },
      { text: 'make pancakes', aliases: ['cook pancakes'] },
      { text: 'check my ip address', aliases: ['find my ip', 'check ip'] },
      { text: 'fold a fitted sheet', aliases: ['fold fitted sheet'] },
    ],
  },
  {
    id: 'q-why-is-my-dog',
    category: 'Everyday',
    prefix: 'Why is my dog...',
    answers: [
      { text: 'shaking', aliases: ['trembling', 'shivering'] },
      { text: 'throwing up', aliases: ['vomiting', 'puking'] },
      { text: 'licking its paws', aliases: ['licking paws', 'chewing paws'] },
      { text: 'eating grass', aliases: ['eat grass'] },
      { text: 'staring at me', aliases: ['staring'] },
      { text: 'breathing fast', aliases: ['panting', 'panting so much'] },
      { text: 'sneezing', aliases: ['sneezing so much'] },
      { text: 'sleeping so much', aliases: ['always sleeping'] },
      { text: 'limping', aliases: ['limping on back leg'] },
      { text: 'barking at nothing', aliases: ['barking at the wall'] },
    ],
  },
  {
    id: 'q-is-it-illegal-to',
    category: 'Questions',
    prefix: 'Is it illegal to...',
    answers: [
      { text: 'drive barefoot', aliases: ['drive without shoes'] },
      { text: 'record someone', aliases: ['record someone without consent'] },
      { text: 'own a raccoon', aliases: ['have a pet raccoon'] },
      { text: 'sleep in your car', aliases: ['sleep in car'] },
      { text: 'collect rainwater', aliases: ['harvest rainwater'] },
      { text: 'count cards', aliases: ['count cards in blackjack'] },
      { text: 'hang things from rearview mirror', aliases: ['hang air freshener'] },
      { text: 'drive with interior light on', aliases: ['turn on dome light'] },
      { text: 'burn leaves', aliases: ['burn trash'] },
      { text: 'own a monkey', aliases: ['have a pet monkey'] },
    ],
  },
  {
    id: 'q-why-do-cats',
    category: 'Everyday',
    prefix: 'Why do cats...',
    answers: [
      { text: 'purr', aliases: ['purring'] },
      { text: 'knead', aliases: ['make biscuits', 'knead blankets'] },
      { text: 'hate water', aliases: ['dislike water'] },
      { text: 'sleep so much', aliases: ['sleep all day'] },
      { text: 'knock things over', aliases: ['push things off tables'] },
      { text: 'stare at nothing', aliases: ['stare at walls'] },
      { text: 'lick plastic', aliases: ['chew plastic'] },
      { text: 'love boxes', aliases: ['sit in boxes'] },
      { text: 'bring dead mice', aliases: ['bring gifts', 'bring mice'] },
      { text: 'zoom around at night', aliases: ['get zoomies', 'run at 3am'] },
    ],
  },
  {
    id: 'c-best-movie',
    category: 'Culture',
    prefix: 'Best movie to watch...',
    answers: [
      { text: 'on netflix', aliases: ['netflix'] },
      { text: 'when bored', aliases: ['when you are bored'] },
      { text: 'on a date', aliases: ['date night'] },
      { text: 'with friends', aliases: ['with the boys'] },
      { text: 'when sick', aliases: ['while sick'] },
      { text: 'on a rainy day', aliases: ['rainy day'] },
      { text: 'with family', aliases: ['family movie night'] },
      { text: 'when sad', aliases: ['to cry to'] },
      { text: 'on halloween', aliases: ['halloween'] },
      { text: 'on christmas', aliases: ['christmas'] },
    ],
  },
  {
    id: 'p-celebrities-who',
    category: 'People',
    prefix: 'Celebrities who...',
    answers: [
      { text: 'look alike', aliases: ['look the same'] },
      { text: 'are vegan', aliases: ['went vegan'] },
      { text: 'are surprisingly tall', aliases: ['are tall'] },
      { text: 'are left handed', aliases: ['left handed'] },
      { text: 'went to harvard', aliases: ['graduated from harvard'] },
      { text: 'speak multiple languages', aliases: ['are bilingual'] },
      { text: 'donated their fortune', aliases: ['give to charity'] },
      { text: 'are twin siblings', aliases: ['have twins', 'are twins'] },
      { text: 'quit acting', aliases: ['retired from acting'] },
      { text: 'did their own stunts', aliases: ['do own stunts'] },
    ],
  },
  {
    id: 'e-never-put-in',
    category: 'Everyday',
    prefix: 'Never put ... in the microwave',
    answers: [
      { text: 'foil', aliases: ['aluminum foil', 'tin foil'] },
      { text: 'metal', aliases: ['metal spoon', 'spoon', 'fork'] },
      { text: 'eggs', aliases: ['an egg', 'hard boiled egg'] },
      { text: 'grapes', aliases: ['a grape'] },
      { text: 'plastic', aliases: ['plastic bags', 'tupperware'] },
      { text: 'styrofoam', aliases: ['foam'] },
      { text: 'hot peppers', aliases: ['chili peppers'] },
      { text: 'water', aliases: ['plain water'] },
      { text: 'paper bags', aliases: ['brown paper bag'] },
      { text: 'travel mug', aliases: ['stainless steel mug'] },
    ],
  },
  {
    id: 'q-what-happens-if',
    category: 'Questions',
    prefix: 'What happens if you...',
    answers: [
      { text: 'swallow gum', aliases: ['swallow chewing gum'] },
      { text: 'drink salt water', aliases: ['drink ocean water'] },
      { text: 'crack your knuckles', aliases: ['pop your knuckles'] },
      { text: 'dont sleep', aliases: ['never sleep', 'stay awake'] },
      { text: 'eat mold', aliases: ['eat moldy bread'] },
      { text: 'eat too much sugar', aliases: ['eat too much salt'] },
      { text: 'hold in a sneeze', aliases: ['hold a sneeze'] },
      { text: 'look at the sun', aliases: ['stare at the sun'] },
      { text: 'swallow a watermelon seed', aliases: ['swallow apple seeds'] },
      { text: 'drink expired milk', aliases: ['drink sour milk'] },
    ],
  },
  {
    id: 'c-things-to-do',
    category: 'Culture',
    prefix: 'Things to do when...',
    answers: [
      { text: 'bored', aliases: ['you are bored'] },
      { text: 'bored at work', aliases: ['at work'] },
      { text: 'cant sleep', aliases: ['you cant sleep', 'awake at night'] },
      { text: 'stressed', aliases: ['anxious', 'overwhelmed'] },
      { text: 'alone', aliases: ['home alone'] },
      { text: 'power goes out', aliases: ['the power is out'] },
      { text: 'raining', aliases: ['its raining'] },
      { text: 'on a road trip', aliases: ['on a long car ride'] },
      { text: 'sick in bed', aliases: ['sick'] },
      { text: 'retired', aliases: ['you retire'] },
    ],
  },
  {
    id: 'p-why-do-people',
    category: 'People',
    prefix: 'Why do people...',
    answers: [
      { text: 'snore', aliases: ['snore when sleeping'] },
      { text: 'yawn', aliases: ['yawn when others yawn'] },
      { text: 'talk in their sleep', aliases: ['sleep talk'] },
      { text: 'bite their nails', aliases: ['chew nails'] },
      { text: 'ghost', aliases: ['ghost each other'] },
      { text: 'procrastinate', aliases: ['put things off'] },
      { text: 'clap when the plane lands', aliases: ['clap on planes'] },
      { text: 'hate cilantro', aliases: ['think cilantro tastes like soap'] },
      { text: 'like spicy food', aliases: ['eat spicy food'] },
      { text: 'get hiccups', aliases: ['have hiccups'] },
    ],
  },
  {
    id: 'e-how-long-does',
    category: 'Everyday',
    prefix: 'How long does it take to...',
    answers: [
      { text: 'boil an egg', aliases: ['hard boil eggs'] },
      { text: 'get a passport', aliases: ['renew a passport'] },
      { text: 'bake a potato', aliases: ['cook a baked potato'] },
      { text: 'learn guitar', aliases: ['play guitar'] },
      { text: 'build a habit', aliases: ['form a habit'] },
      { text: 'digest food', aliases: ['digest a meal'] },
      { text: 'fly to japan', aliases: ['fly to london'] },
      { text: 'charge an electric car', aliases: ['charge an ev'] },
      { text: 'cook chicken breast', aliases: ['bake chicken'] },
      { text: 'get over a cold', aliases: ['recover from a cold'] },
    ],
  },
  {
    id: 'c-worst-gift',
    category: 'Culture',
    prefix: 'Worst gift to give...',
    answers: [
      { text: 'your boss', aliases: ['a boss'] },
      { text: 'a girlfriend', aliases: ['your wife', 'a partner'] },
      { text: 'a boyfriend', aliases: ['your husband'] },
      { text: 'a teacher', aliases: ['teachers'] },
      { text: 'a coworker', aliases: ['secret santa'] },
      { text: 'someone on a diet', aliases: ['a diabetic'] },
      { text: 'a bride', aliases: ['at a wedding'] },
      { text: 'a new mom', aliases: ['a pregnant friend'] },
      { text: 'a kid', aliases: ['a toddler'] },
      { text: 'on a first date', aliases: ['first date'] },
    ],
  },
];

export interface RevealedAnswer {
  rank: number;
  text: string;
  points: number;
  foundBy: string;
}

export interface GoogleFeudState {
  phase: 'guessing' | 'round_summary' | 'finished';
  seed: number;
  roundNumber: number;
  promptIds: string[];
  currentPrompt: FeudPrompt;
  revealed: RevealedAnswer[];
  strikes: Record<string, number>;
  scores: Record<string, number>;
  playerIds: string[];
  currentPlayerId: string;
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

function normalizeGuess(raw: string): string {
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

function matchAnswer(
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

function pickPrompts(seed: number): string[] {
  const rng = mulberry32(seed);
  const pool = [...FEUD_PROMPTS];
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

export const googleFeudServerGame: ServerGameModule<GoogleFeudState, GoogleFeudMove> = {
  id: 'google-feud',
  name: 'Google Feud',
  minPlayers: 2,
  maxPlayers: 4,
  createInitialState: (players: PlayerInfo[]): GoogleFeudState => {
    const seed = Math.floor(Math.random() * 1_000_000_000) + 1;
    const promptIds = pickPrompts(seed);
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
      lastGuess: null,
      winnerId: null,
      isDraw: false,
      playerStatuses: buildStatuses(playerIds, scores, strikes, 'guessing'),
    };
  },
  applyMove: (state, playerId, move): MoveResult<GoogleFeudState> => {
    if (state.phase === 'finished') {
      return { ok: false, error: 'Match already finished.' };
    }

    if (move.type === 'next_round') {
      if (state.phase !== 'round_summary') {
        return { ok: false, error: 'Current round is still active.' };
      }
      if (playerId !== state.currentPlayerId) {
        return { ok: false, error: 'Only the active round controller can advance.' };
      }
      const nextRound = state.roundNumber + 1;
      const freshStrikes: Record<string, number> = {};
      for (const pid of state.playerIds) freshStrikes[pid] = 0;
      const starter =
        state.playerIds[(nextRound - 1) % state.playerIds.length] ?? state.playerIds[0];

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
          lastGuess: null,
          playerStatuses: buildStatuses(
            state.playerIds,
            state.scores,
            freshStrikes,
            'guessing'
          ),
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

    const guessText = move.text.trim();
    if (!guessText) {
      return { ok: false, error: 'Enter a guess first.' };
    }

    const revealedRanks = new Set(state.revealed.map((r) => r.rank));
    const hit = matchAnswer(state.currentPrompt, guessText, revealedRanks);

    const nextScores = { ...state.scores };
    const nextStrikes = { ...state.strikes };
    let nextRevealed = state.revealed;

    if (hit) {
      nextScores[playerId] = (nextScores[playerId] ?? 0) + hit.points;
      nextRevealed = [
        ...state.revealed,
        { rank: hit.rank, text: hit.text, points: hit.points, foundBy: playerId },
      ];
    } else {
      nextStrikes[playerId] = (nextStrikes[playerId] ?? 0) + 1;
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
  },
  evaluateOutcome: (state): GameOutcome => {
    if (state.phase === 'finished') {
      if (state.winnerId) {
        return { status: 'won', winnerId: state.winnerId };
      }
      if (state.isDraw) {
        return { status: 'draw' };
      }
    }
    return { status: 'ongoing' };
  },
};
