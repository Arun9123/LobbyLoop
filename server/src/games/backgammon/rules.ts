import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export type BgColor = 'blue' | 'red';

export interface BgMoveStep {
  /** 'bar' or point index 0..23 */
  from: number | 'bar';
  /** 'off' or point index 0..23 */
  to: number | 'off';
  die: number;
}

export type BackgammonMove =
  | { type: 'roll'; forcedDice?: [number, number] }
  | { type: 'move'; from: number | 'bar'; to: number | 'off'; die: number };

export interface BackgammonState {
  playerIds: [string, string];
  colors: Record<string, BgColor>;
  /** Length 24: >0 = blue checkers, <0 = red checkers. Blue moves 23->0, Red moves 0->23 */
  points: number[];
  bar: Record<BgColor, number>;
  borneOff: Record<BgColor, number>;
  turn: BgColor;
  currentPlayerId: string;
  phase: 'roll' | 'move';
  lastDice: [number, number] | null;
  remainingDice: number[];
  lastStep: { from: number | 'bar'; to: number | 'off'; hit: boolean } | null;
  winnerId: string | null;
  statusNote: string;
}

function createInitialPoints(): number[] {
  const p = Array<number>(24).fill(0);
  // Blue (+): moves 23 -> 0 (home 0..5)
  p[23] = 2;
  p[12] = 5;
  p[7] = 3;
  p[5] = 5;
  // Red (-): moves 0 -> 23 (home 18..23)
  p[0] = -2;
  p[11] = -5;
  p[16] = -3;
  p[18] = -5;
  return p;
}

export function getPipCount(state: BackgammonState, color: BgColor): number {
  let pips = state.bar[color] * 25;
  for (let i = 0; i < 24; i++) {
    const v = state.points[i];
    if (color === 'blue' && v > 0) pips += v * (i + 1);
    if (color === 'red' && v < 0) pips += -v * (24 - i);
  }
  return pips;
}

function isInHomeBoard(points: ReadonlyArray<number>, bar: Record<BgColor, number>, color: BgColor): boolean {
  if (bar[color] > 0) return false;
  for (let i = 0; i < 24; i++) {
    const v = points[i];
    if (color === 'blue' && v > 0 && i > 5) return false;
    if (color === 'red' && v < 0 && i < 18) return false;
  }
  return true;
}

function isPointOpen(points: ReadonlyArray<number>, idx: number, color: BgColor): boolean {
  const v = points[idx];
  return color === 'blue' ? v >= -1 : v <= 1;
}

function hasCheckerFurtherBack(points: ReadonlyArray<number>, idx: number, color: BgColor): boolean {
  if (color === 'blue') {
    for (let i = idx + 1; i <= 5; i++) {
      if (points[i] > 0) return true;
    }
    return false;
  }
  for (let i = idx - 1; i >= 18; i--) {
    if (points[i] < 0) return true;
  }
  return false;
}

export function getSingleDieMoves(
  points: ReadonlyArray<number>,
  bar: Record<BgColor, number>,
  color: BgColor,
  die: number
): BgMoveStep[] {
  const moves: BgMoveStep[] = [];

  if (bar[color] > 0) {
    const entry = color === 'blue' ? 24 - die : die - 1;
    if (isPointOpen(points, entry, color)) {
      moves.push({ from: 'bar', to: entry, die });
    }
    return moves;
  }

  const canBearOff = isInHomeBoard(points, bar, color);

  for (let i = 0; i < 24; i++) {
    const v = points[i];
    if (color === 'blue' ? v <= 0 : v >= 0) continue;

    const target = color === 'blue' ? i - die : i + die;
    if (target >= 0 && target < 24) {
      if (isPointOpen(points, target, color)) {
        moves.push({ from: i, to: target, die });
      }
    } else if (canBearOff) {
      const exact = color === 'blue' ? i + 1 === die : 24 - i === die;
      const overshoot = color === 'blue' ? die > i + 1 : die > 24 - i;
      if (exact || (overshoot && !hasCheckerFurtherBack(points, i, color))) {
        moves.push({ from: i, to: 'off', die });
      }
    }
  }

  return moves;
}

export function getLegalMoves(state: BackgammonState): BgMoveStep[] {
  if (state.phase !== 'move' || state.remainingDice.length === 0) return [];
  const seen = new Set<string>();
  const all: BgMoveStep[] = [];
  const uniqueDice = Array.from(new Set(state.remainingDice));

  for (const die of uniqueDice) {
    for (const m of getSingleDieMoves(state.points, state.bar, state.turn, die)) {
      const key = `${m.from}-${m.to}-${m.die}`;
      if (!seen.has(key)) {
        seen.add(key);
        all.push(m);
      }
    }
  }

  // If 2 distinct dice remain and only one can be played, keep higher die if any move enables using max dice
  if (uniqueDice.length === 2) {
    const [d1, d2] = uniqueDice;
    const canUseBoth = all.some((m) => {
      const next = simulateStep(state.points, state.bar, state.turn, m);
      const otherDie = m.die === d1 ? d2 : d1;
      return getSingleDieMoves(next.points, next.bar, state.turn, otherDie).length > 0;
    });
    if (canUseBoth) {
      return all.filter((m) => {
        const next = simulateStep(state.points, state.bar, state.turn, m);
        const otherDie = m.die === d1 ? d2 : d1;
        return getSingleDieMoves(next.points, next.bar, state.turn, otherDie).length > 0;
      });
    }
    const maxDie = Math.max(d1, d2);
    const maxMoves = all.filter((m) => m.die === maxDie);
    if (maxMoves.length > 0) return maxMoves;
  }

  return all;
}

function simulateStep(
  points: ReadonlyArray<number>,
  bar: Record<BgColor, number>,
  color: BgColor,
  step: BgMoveStep
): { points: number[]; bar: Record<BgColor, number>; hit: boolean } {
  const nextPoints = [...points];
  const nextBar = { blue: bar.blue, red: bar.red };
  const sign = color === 'blue' ? 1 : -1;
  const opp: BgColor = color === 'blue' ? 'red' : 'blue';
  let hit = false;

  if (step.from === 'bar') {
    nextBar[color] -= 1;
  } else {
    nextPoints[step.from] -= sign;
  }

  if (step.to !== 'off') {
    if (nextPoints[step.to] === -sign) {
      nextPoints[step.to] = 0;
      nextBar[opp] += 1;
      hit = true;
    }
    nextPoints[step.to] += sign;
  }

  return { points: nextPoints, bar: nextBar, hit };
}

export function createInitialState(players: PlayerInfo[]): BackgammonState {
  const p1 = players[0]?.id ?? 'p1';
  const p2 = players[1]?.id ?? 'p2';
  return {
    playerIds: [p1, p2],
    colors: { [p1]: 'blue', [p2]: 'red' },
    points: createInitialPoints(),
    bar: { blue: 0, red: 0 },
    borneOff: { blue: 0, red: 0 },
    turn: 'blue',
    currentPlayerId: p1,
    phase: 'roll',
    lastDice: null,
    remainingDice: [],
    lastStep: null,
    winnerId: null,
    statusNote: 'Roll the dice to start! Doubles give 4 moves.',
  };
}

export function applyMove(
  state: BackgammonState,
  playerId: string,
  move: BackgammonMove
): MoveResult<BackgammonState> {
  if (state.winnerId) {
    return { ok: false, error: 'Game has already ended.' };
  }
  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }

  const [p1, p2] = state.playerIds;
  const color = state.turn;
  const oppColor: BgColor = color === 'blue' ? 'red' : 'blue';
  const opponentId = color === 'blue' ? p2 : p1;

  if (move.type === 'roll') {
    if (state.phase !== 'roll') {
      return { ok: false, error: 'Already rolled — make a move!' };
    }
    const d1 = move.forcedDice?.[0] ?? Math.floor(Math.random() * 6) + 1;
    const d2 = move.forcedDice?.[1] ?? Math.floor(Math.random() * 6) + 1;
    const remainingDice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];

    const rolledState: BackgammonState = {
      ...state,
      phase: 'move',
      lastDice: [d1, d2],
      remainingDice,
    };

    const legal = getLegalMoves(rolledState);
    if (legal.length === 0) {
      return {
        ok: true,
        state: {
          ...state,
          turn: oppColor,
          currentPlayerId: opponentId,
          phase: 'roll',
          lastDice: [d1, d2],
          remainingDice: [],
          lastStep: null,
          statusNote: `Rolled ${d1}-${d2} — no legal moves, turn passed!`,
        },
      };
    }

    return {
      ok: true,
      state: {
        ...rolledState,
        statusNote:
          d1 === d2
            ? `Doubles ${d1}-${d1}! Play 4 moves.`
            : `Rolled ${d1}-${d2} — select a checker to move.`,
      },
    };
  }

  // move
  if (state.phase !== 'move') {
    return { ok: false, error: 'Roll the dice first.' };
  }

  const legal = getLegalMoves(state);
  const chosen = legal.find(
    (m) => m.from === move.from && m.to === move.to && m.die === move.die
  );
  if (!chosen) {
    return { ok: false, error: 'Illegal backgammon move.' };
  }

  const sim = simulateStep(state.points, state.bar, color, chosen);
  const borneOff = {
    blue: state.borneOff.blue + (color === 'blue' && chosen.to === 'off' ? 1 : 0),
    red: state.borneOff.red + (color === 'red' && chosen.to === 'off' ? 1 : 0),
  };

  if (borneOff[color] >= 15) {
    return {
      ok: true,
      state: {
        ...state,
        points: sim.points,
        bar: sim.bar,
        borneOff,
        remainingDice: [],
        lastStep: { from: chosen.from, to: chosen.to, hit: sim.hit },
        winnerId: playerId,
        statusNote: 'All 15 checkers borne off — victory!',
      },
    };
  }

  const remainingDice = [...state.remainingDice];
  const dieIdx = remainingDice.indexOf(chosen.die);
  if (dieIdx !== -1) remainingDice.splice(dieIdx, 1);

  const nextCandidate: BackgammonState = {
    ...state,
    points: sim.points,
    bar: sim.bar,
    borneOff,
    remainingDice,
    lastStep: { from: chosen.from, to: chosen.to, hit: sim.hit },
  };

  if (remainingDice.length === 0) {
    return {
      ok: true,
      state: {
        ...nextCandidate,
        turn: oppColor,
        currentPlayerId: opponentId,
        phase: 'roll',
        statusNote: sim.hit ? 'Hit! Opponent sent to the bar.' : 'Turn complete — opponent rolls.',
      },
    };
  }

  const moreMoves = getLegalMoves(nextCandidate);
  if (moreMoves.length === 0) {
    return {
      ok: true,
      state: {
        ...nextCandidate,
        turn: oppColor,
        currentPlayerId: opponentId,
        phase: 'roll',
        remainingDice: [],
        statusNote: 'No remaining legal moves — turn passed.',
      },
    };
  }

  return {
    ok: true,
    state: {
      ...nextCandidate,
      statusNote: sim.hit
        ? `Hit! ${remainingDice.length} move${remainingDice.length > 1 ? 's' : ''} left.`
        : `${remainingDice.length} move${remainingDice.length > 1 ? 's' : ''} left (${remainingDice.join(', ')}).`,
    },
  };
}

export function evaluateOutcome(state: BackgammonState): GameOutcome {
  if (state.winnerId) {
    return { status: 'won', winnerId: state.winnerId };
  }
  return { status: 'ongoing' };
}

export const backgammonServerGame: ServerGameModule<BackgammonState, BackgammonMove> = {
  id: 'backgammon',
  name: 'Backgammon',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState: (players) => createInitialState(players),
  applyMove: (state, playerId, move) => applyMove(state, playerId, move.type === 'roll' ? { type: 'roll' } : move),
  evaluateOutcome,
};
