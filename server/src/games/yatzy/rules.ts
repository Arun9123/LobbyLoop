import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export type YatzyColor = 'blue' | 'red' | 'emerald' | 'amber';
const PALETTE: YatzyColor[] = ['blue', 'red', 'emerald', 'amber'];

export type YatzyCategory =
  | 'ones'
  | 'twos'
  | 'threes'
  | 'fours'
  | 'fives'
  | 'sixes'
  | 'threeKind'
  | 'fourKind'
  | 'fullHouse'
  | 'smallStraight'
  | 'largeStraight'
  | 'yatzy'
  | 'chance';

export const UPPER_CATEGORIES: ReadonlyArray<YatzyCategory> = [
  'ones',
  'twos',
  'threes',
  'fours',
  'fives',
  'sixes',
];

export const LOWER_CATEGORIES: ReadonlyArray<YatzyCategory> = [
  'threeKind',
  'fourKind',
  'fullHouse',
  'smallStraight',
  'largeStraight',
  'yatzy',
  'chance',
];

export const ALL_CATEGORIES: ReadonlyArray<YatzyCategory> = [
  ...UPPER_CATEGORIES,
  ...LOWER_CATEGORIES,
];

export const CATEGORY_LABELS: Record<YatzyCategory, string> = {
  ones: 'Ones',
  twos: 'Twos',
  threes: 'Threes',
  fours: 'Fours',
  fives: 'Fives',
  sixes: 'Sixes',
  threeKind: '3 of a Kind',
  fourKind: '4 of a Kind',
  fullHouse: 'Full House',
  smallStraight: 'Sm. Straight',
  largeStraight: 'Lg. Straight',
  yatzy: 'Yatzy',
  chance: 'Chance',
};

export interface PlayerScorecard {
  scores: Partial<Record<YatzyCategory, number>>;
  yatzyBonus: number;
}

export interface YatzyState {
  playerIds: string[];
  colors: Record<string, YatzyColor>;
  scorecards: Record<string, PlayerScorecard>;
  currentPlayerId: string;
  dice: [number, number, number, number, number];
  held: [boolean, boolean, boolean, boolean, boolean];
  rollsLeft: number; // 3 = fresh turn, 0 = must score
  winnerId: string | null;
  isDraw: boolean;
  statusNote: string;
}

export type YatzyMove =
  | { type: 'roll'; forcedDice?: number[] }
  | { type: 'toggle_hold'; index: number }
  | { type: 'score'; category: YatzyCategory };

function countFaces(dice: ReadonlyArray<number>): number[] {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) {
    if (d >= 1 && d <= 6) counts[d]++;
  }
  return counts;
}

export function isYatzy(dice: ReadonlyArray<number>): boolean {
  const counts = countFaces(dice);
  return counts.some((c) => c === 5);
}

export function calculateCategoryScore(dice: ReadonlyArray<number>, category: YatzyCategory): number {
  const counts = countFaces(dice);
  const sum = dice.reduce((a, b) => a + b, 0);

  switch (category) {
    case 'ones':
      return counts[1] * 1;
    case 'twos':
      return counts[2] * 2;
    case 'threes':
      return counts[3] * 3;
    case 'fours':
      return counts[4] * 4;
    case 'fives':
      return counts[5] * 5;
    case 'sixes':
      return counts[6] * 6;
    case 'threeKind':
      return counts.some((c) => c >= 3) ? sum : 0;
    case 'fourKind':
      return counts.some((c) => c >= 4) ? sum : 0;
    case 'fullHouse': {
      const has3 = counts.some((c) => c === 3);
      const has2 = counts.some((c) => c === 2);
      const has5 = counts.some((c) => c === 5);
      return (has3 && has2) || has5 ? 25 : 0;
    }
    case 'smallStraight': {
      const has = (v: number) => counts[v] > 0;
      return (has(1) && has(2) && has(3) && has(4)) ||
        (has(2) && has(3) && has(4) && has(5)) ||
        (has(3) && has(4) && has(5) && has(6))
        ? 30
        : 0;
    }
    case 'largeStraight': {
      const has = (v: number) => counts[v] > 0;
      return (has(1) && has(2) && has(3) && has(4) && has(5)) ||
        (has(2) && has(3) && has(4) && has(5) && has(6))
        ? 40
        : 0;
    }
    case 'yatzy':
      return isYatzy(dice) ? 50 : 0;
    case 'chance':
      return sum;
  }
}

export function getUpperSum(card: PlayerScorecard): number {
  return UPPER_CATEGORIES.reduce((acc, cat) => acc + (card.scores[cat] ?? 0), 0);
}

export function getTotalScore(card: PlayerScorecard): number {
  const upper = getUpperSum(card);
  const bonus = upper >= 63 ? 35 : 0;
  const lower = LOWER_CATEGORIES.reduce((acc, cat) => acc + (card.scores[cat] ?? 0), 0);
  return upper + bonus + lower + card.yatzyBonus;
}

export function isScorecardComplete(card: PlayerScorecard): boolean {
  return ALL_CATEGORIES.every((cat) => card.scores[cat] !== undefined);
}

export function createInitialState(players: PlayerInfo[]): YatzyState {
  const playerIds = players.map((p) => p.id);
  const colors: Record<string, YatzyColor> = {};
  const scorecards: Record<string, PlayerScorecard> = {};

  players.forEach((p, idx) => {
    colors[p.id] = PALETTE[idx % PALETTE.length];
    scorecards[p.id] = { scores: {}, yatzyBonus: 0 };
  });

  return {
    playerIds,
    colors,
    scorecards,
    currentPlayerId: playerIds[0] ?? 'p1',
    dice: [1, 2, 3, 4, 5],
    held: [false, false, false, false, false],
    rollsLeft: 3,
    winnerId: null,
    isDraw: false,
    statusNote: 'Roll the dice! Up to 3 rolls per turn.',
  };
}

export function applyMove(
  state: YatzyState,
  playerId: string,
  move: YatzyMove
): MoveResult<YatzyState> {
  if (state.winnerId || state.isDraw) {
    return { ok: false, error: 'Game has already ended.' };
  }
  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }

  if (move.type === 'toggle_hold') {
    if (state.rollsLeft === 3 || state.rollsLeft === 0) {
      return { ok: false, error: 'Roll first before holding dice.' };
    }
    const { index } = move;
    if (!Number.isInteger(index) || index < 0 || index >= 5) {
      return { ok: false, error: 'Invalid die index.' };
    }
    const held: [boolean, boolean, boolean, boolean, boolean] = [...state.held];
    held[index] = !held[index];
    return {
      ok: true,
      state: { ...state, held },
    };
  }

  if (move.type === 'roll') {
    if (state.rollsLeft <= 0) {
      return { ok: false, error: 'No rolls left — choose a category to score.' };
    }
    const nextDice: [number, number, number, number, number] = [
      state.dice[0],
      state.dice[1],
      state.dice[2],
      state.dice[3],
      state.dice[4],
    ];
    for (let i = 0; i < 5; i++) {
      if (state.rollsLeft === 3 || !state.held[i]) {
        const forced = move.forcedDice?.[i];
        nextDice[i] =
          forced !== undefined && forced >= 1 && forced <= 6
            ? forced
            : Math.floor(Math.random() * 6) + 1;
      }
    }
    const rollsLeft = state.rollsLeft - 1;
    return {
      ok: true,
      state: {
        ...state,
        dice: nextDice,
        rollsLeft,
        statusNote:
          rollsLeft === 0
            ? 'Final roll! Pick a category on your scorecard.'
            : `${rollsLeft} roll${rollsLeft > 1 ? 's' : ''} left — tap dice to keep or pick a score!`,
      },
    };
  }

  // score
  if (state.rollsLeft === 3) {
    return { ok: false, error: 'Roll at least once before scoring.' };
  }
  const card = state.scorecards[playerId];
  if (!card) return { ok: false, error: 'Player scorecard not found.' };
  if (!ALL_CATEGORIES.includes(move.category)) {
    return { ok: false, error: 'Invalid category.' };
  }
  if (card.scores[move.category] !== undefined) {
    return { ok: false, error: 'Category already scored.' };
  }

  const pts = calculateCategoryScore(state.dice, move.category);
  const bonus = isYatzy(state.dice) && card.scores.yatzy === 50 ? 100 : 0;

  const nextCard: PlayerScorecard = {
    scores: { ...card.scores, [move.category]: pts },
    yatzyBonus: card.yatzyBonus + bonus,
  };
  const nextCards = { ...state.scorecards, [playerId]: nextCard };

  const allDone = state.playerIds.every((pid) => isScorecardComplete(nextCards[pid]));
  let winnerId: string | null = null;
  let isDraw = false;
  let statusNote = `Scored ${pts} in ${CATEGORY_LABELS[move.category]}${bonus ? ' (+100 Yatzy bonus!)' : ''}!`;

  if (allDone) {
    let best = -Infinity;
    let leaders: string[] = [];
    for (const pid of state.playerIds) {
      const total = getTotalScore(nextCards[pid]);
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

  const nextIdx = (state.playerIds.indexOf(playerId) + 1) % state.playerIds.length;
  const nextPlayerId = winnerId || isDraw ? playerId : state.playerIds[nextIdx];

  return {
    ok: true,
    state: {
      ...state,
      scorecards: nextCards,
      currentPlayerId: nextPlayerId,
      held: [false, false, false, false, false],
      rollsLeft: 3,
      winnerId,
      isDraw,
      statusNote,
    },
  };
}

export function evaluateOutcome(state: YatzyState): GameOutcome {
  if (state.winnerId) return { status: 'won', winnerId: state.winnerId };
  if (state.isDraw) return { status: 'draw' };
  return { status: 'ongoing' };
}

export const yatzyServerGame: ServerGameModule<YatzyState, YatzyMove> = {
  id: 'yatzy',
  name: 'Yatzy',
  minPlayers: 2,
  maxPlayers: 4,
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move.type === 'roll' ? { type: 'roll' } : move),
  evaluateOutcome,
};
