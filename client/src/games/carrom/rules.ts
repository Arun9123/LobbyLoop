import type { GameOutcome, MoveResult } from '../../types/game.ts';
import type { Player } from '../../types/player.ts';

export const CARROM_SIZE = 200;
export const BOARD_PAD = 14;
export const PLAY_MIN = BOARD_PAD;
export const PLAY_MAX = CARROM_SIZE - BOARD_PAD;
export const COIN_R = 4.6;
export const STRIKER_R = 6.2;
export const CARROM_POCKET_R = 9.5;
export const BASELINE_MIN_X = 44;
export const BASELINE_MAX_X = 156;
export const P1_BASELINE_Y = 166;
export const P2_BASELINE_Y = 34;

export const CARROM_POCKETS: ReadonlyArray<{ x: number; y: number }> = [
  { x: PLAY_MIN + 7, y: PLAY_MIN + 7 },
  { x: PLAY_MAX - 7, y: PLAY_MIN + 7 },
  { x: PLAY_MIN + 7, y: PLAY_MAX - 7 },
  { x: PLAY_MAX - 7, y: PLAY_MAX - 7 },
];

export type CoinColor = 'white' | 'black' | 'queen';

export interface CarromCoin {
  id: string;
  color: CoinColor;
  x: number;
  y: number;
  pocketed: boolean;
}

export interface CarromShotRecord {
  seq: number;
  playerId: string;
  strikerX: number;
  strikerY: number;
  angle: number;
  power: number;
  startCoins: CarromCoin[];
  animDurationMs: number;
  pocketedIds: string[];
  strikerPocketed: boolean;
}

export interface CarromState {
  playerIds: [string, string]; // [whitePlayerId, blackPlayerId]
  currentPlayerId: string;
  coins: CarromCoin[];
  queenStatus: 'on_board' | 'pending_cover' | 'covered';
  queenOwnerId: string | null;
  shotSeq: number;
  lastShot: CarromShotRecord | null;
  winnerId: string | null;
  statusNote: string;
}

export type CarromMove = {
  type: 'strike';
  strikerX: number;
  angle: number;
  power: number;
};

function createInitialCoins(): CarromCoin[] {
  const coins: CarromCoin[] = [{ id: 'queen', color: 'queen', x: 100, y: 100, pocketed: false }];
  const r1 = COIN_R * 2.08;
  const r2 = COIN_R * 4.12;
  let wCount = 0;
  let bCount = 0;

  // Inner ring: 6 alternating coins
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const color: CoinColor = i % 2 === 0 ? 'white' : 'black';
    const id = color === 'white' ? `w-${++wCount}` : `b-${++bCount}`;
    coins.push({
      id,
      color,
      x: 100 + Math.cos(a) * r1,
      y: 100 + Math.sin(a) * r1,
      pocketed: false,
    });
  }

  // Outer ring: 12 coins (3 white corners, alternating with black)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const color: CoinColor = i % 2 === 0 ? 'white' : 'black';
    const id = color === 'white' ? `w-${++wCount}` : `b-${++bCount}`;
    coins.push({
      id,
      color,
      x: 100 + Math.cos(a) * r2,
      y: 100 + Math.sin(a) * r2,
      pocketed: false,
    });
  }

  return coins;
}

export function getBaselineY(state: CarromState, playerId: string): number {
  return playerId === state.playerIds[0] ? P1_BASELINE_Y : P2_BASELINE_Y;
}

export function isValidStrikerX(coins: CarromCoin[], x: number, y: number): boolean {
  if (x < BASELINE_MIN_X || x > BASELINE_MAX_X) return false;
  const minDistSq = (STRIKER_R + COIN_R + 0.6) * (STRIKER_R + COIN_R + 0.6);
  for (const c of coins) {
    if (c.pocketed) continue;
    const dx = x - c.x;
    const dy = y - c.y;
    if (dx * dx + dy * dy < minDistSq) return false;
  }
  return true;
}

export function findClosestValidStrikerX(coins: CarromCoin[], preferredX: number, y: number): number {
  const clamped = Math.max(BASELINE_MIN_X, Math.min(BASELINE_MAX_X, preferredX));
  if (isValidStrikerX(coins, clamped, y)) return clamped;
  for (let d = 0.5; d <= BASELINE_MAX_X - BASELINE_MIN_X; d += 0.5) {
    for (const candidate of [clamped + d, clamped - d]) {
      if (candidate >= BASELINE_MIN_X && candidate <= BASELINE_MAX_X && isValidStrikerX(coins, candidate, y)) {
        return candidate;
      }
    }
  }
  return clamped;
}

function findCenterSpot(coins: CarromCoin[]): { x: number; y: number } {
  const minDistSq = (COIN_R * 2 + 0.6) * (COIN_R * 2 + 0.6);
  for (let r = 0; r <= 44; r += 4) {
    const steps = r === 0 ? 1 : 8;
    for (let i = 0; i < steps; i++) {
      const a = (i * Math.PI * 2) / steps;
      const cx = 100 + Math.cos(a) * r;
      const cy = 100 + Math.sin(a) * r;
      let clear = true;
      for (const c of coins) {
        if (c.pocketed) continue;
        const dx = cx - c.x;
        const dy = cy - c.y;
        if (dx * dx + dy * dy < minDistSq) {
          clear = false;
          break;
        }
      }
      if (clear) return { x: cx, y: cy };
    }
  }
  return { x: 100, y: 100 };
}

export function createInitialState(players: Player[]): CarromState {
  const p1 = players[0]?.id ?? 'p1';
  const p2 = players[1]?.id ?? 'p2';
  return {
    playerIds: [p1, p2],
    currentPlayerId: p1,
    coins: createInitialCoins(),
    queenStatus: 'on_board',
    queenOwnerId: null,
    shotSeq: 0,
    lastShot: null,
    winnerId: null,
    statusNote: 'White breaks first from the bottom baseline!',
  };
}

export interface CarromSimBody {
  id: string;
  kind: 'coin' | 'striker';
  color?: CoinColor;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  mass: number;
  pocketed: boolean;
}

export interface CarromSimResult {
  coins: CarromCoin[];
  pocketedIds: string[];
  strikerPocketed: boolean;
  simSteps: number;
  frames: Array<{
    coins: Array<{ id: string; color: CoinColor; x: number; y: number; pocketed: boolean }>;
    striker: { x: number; y: number; pocketed: boolean };
  }>;
}

export function simulateCarromShot(
  initialCoins: CarromCoin[],
  strikerX: number,
  strikerY: number,
  angle: number,
  power: number,
  recordFrames = false
): CarromSimResult {
  const bodies: CarromSimBody[] = [
    ...initialCoins.map((c) => ({
      id: c.id,
      kind: 'coin' as const,
      color: c.color,
      x: c.x,
      y: c.y,
      vx: 0,
      vy: 0,
      r: COIN_R,
      mass: 1,
      pocketed: c.pocketed,
    })),
    {
      id: 'striker',
      kind: 'striker',
      x: strikerX,
      y: strikerY,
      vx: Math.cos(angle) * (1.8 + Math.max(0.1, Math.min(1, power)) * 8.6),
      vy: Math.sin(angle) * (1.8 + Math.max(0.1, Math.min(1, power)) * 8.6),
      r: STRIKER_R,
      mass: 2.1,
      pocketed: false,
    },
  ];

  const pocketedIds: string[] = [];
  let strikerPocketed = false;
  const frames: CarromSimResult['frames'] = [];

  const SUBSTEPS = 3;
  const MAX_STEPS = 320;
  const FRICTION = 0.978;
  const RESTITUTION = 0.9;
  const WALL_RESTITUTION = 0.82;
  let simSteps = 0;

  for (let step = 0; step < MAX_STEPS; step++) {
    simSteps++;
    let anyMoving = false;

    for (let s = 0; s < SUBSTEPS; s++) {
      const dt = 1 / SUBSTEPS;
      for (const b of bodies) {
        if (b.pocketed) continue;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        let sunk = false;
        for (const p of CARROM_POCKETS) {
          const dx = b.x - p.x;
          const dy = b.y - p.y;
          if (dx * dx + dy * dy <= CARROM_POCKET_R * CARROM_POCKET_R) {
            b.pocketed = true;
            b.vx = 0;
            b.vy = 0;
            if (b.kind === 'striker') strikerPocketed = true;
            else pocketedIds.push(b.id);
            sunk = true;
            break;
          }
        }
        if (sunk) continue;

        if (b.x - b.r < PLAY_MIN) { b.x = PLAY_MIN + b.r; b.vx = Math.abs(b.vx) * WALL_RESTITUTION; }
        else if (b.x + b.r > PLAY_MAX) { b.x = PLAY_MAX - b.r; b.vx = -Math.abs(b.vx) * WALL_RESTITUTION; }
        if (b.y - b.r < PLAY_MIN) { b.y = PLAY_MIN + b.r; b.vy = Math.abs(b.vy) * WALL_RESTITUTION; }
        else if (b.y + b.r > PLAY_MAX) { b.y = PLAY_MAX - b.r; b.vy = -Math.abs(b.vy) * WALL_RESTITUTION; }
      }

      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        if (a.pocketed) continue;
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          if (b.pocketed) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minD = a.r + b.r;
          const distSq = dx * dx + dy * dy;
          if (distSq >= minD * minD || distSq < 1e-8) continue;

          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minD - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const rvx = a.vx - b.vx;
          const rvy = a.vy - b.vy;
          const velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal > 0) {
            const jImp = ((1 + RESTITUTION) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
            a.vx -= (jImp / a.mass) * nx;
            a.vy -= (jImp / a.mass) * ny;
            b.vx += (jImp / b.mass) * nx;
            b.vy += (jImp / b.mass) * ny;
          }
        }
      }
    }

    for (const b of bodies) {
      if (b.pocketed) continue;
      b.vx *= FRICTION;
      b.vy *= FRICTION;
      if (b.vx * b.vx + b.vy * b.vy < 0.0014) {
        b.vx = 0;
        b.vy = 0;
      } else {
        anyMoving = true;
      }
    }

    if (recordFrames) {
      const strikerBody = bodies.find((b) => b.kind === 'striker')!;
      frames.push({
        coins: bodies
          .filter((b) => b.kind === 'coin')
          .map((b) => ({ id: b.id, color: b.color!, x: b.x, y: b.y, pocketed: b.pocketed })),
        striker: { x: strikerBody.x, y: strikerBody.y, pocketed: strikerBody.pocketed },
      });
    }
    if (!anyMoving) break;
  }

  return {
    coins: bodies
      .filter((b) => b.kind === 'coin')
      .map((b) => ({ id: b.id, color: b.color!, x: b.x, y: b.y, pocketed: b.pocketed })),
    pocketedIds,
    strikerPocketed,
    simSteps,
    frames,
  };
}

export function applyMove(
  state: CarromState,
  playerId: string,
  move: CarromMove
): MoveResult<CarromState> {
  if (state.winnerId) return { ok: false, error: 'Game has already ended.' };
  if (playerId !== state.currentPlayerId) return { ok: false, error: 'Not your turn.' };
  if (
    !move ||
    move.type !== 'strike' ||
    !Number.isFinite(move.strikerX) ||
    !Number.isFinite(move.angle) ||
    !Number.isFinite(move.power)
  ) {
    return { ok: false, error: 'Invalid strike parameters.' };
  }

  const baselineY = getBaselineY(state, playerId);
  const strikerX = findClosestValidStrikerX(state.coins, move.strikerX, baselineY);
  const startCoins = state.coins.map((c) => ({ ...c }));
  const sim = simulateCarromShot(state.coins, strikerX, baselineY, move.angle, move.power, false);

  const myColor: CoinColor = playerId === state.playerIds[0] ? 'white' : 'black';
  const oppId = state.playerIds[0] === playerId ? state.playerIds[1] : state.playerIds[0];
  const myPocketed = sim.pocketedIds.filter((id) => id.startsWith(myColor === 'white' ? 'w-' : 'b-'));
  const queenPocketedThisShot = sim.pocketedIds.includes('queen');

  const nextCoins = sim.coins.map((c) => ({ ...c }));
  let queenStatus = state.queenStatus;
  let queenOwnerId = state.queenOwnerId;

  const returnCoinToCenter = (coinColor: CoinColor) => {
    const candidate = nextCoins.find((c) => c.color === coinColor && c.pocketed);
    if (!candidate) return;
    const spot = findCenterSpot(nextCoins);
    candidate.pocketed = false;
    candidate.x = spot.x;
    candidate.y = spot.y;
  };

  let statusNote = '';
  let keepTurn = false;

  if (sim.strikerPocketed) {
    // Scratch penalty: return 1 own coin & return any newly/pending queen
    returnCoinToCenter(myColor);
    if (queenStatus === 'pending_cover' || queenPocketedThisShot) {
      returnCoinToCenter('queen');
      queenStatus = 'on_board';
      queenOwnerId = null;
    }
    statusNote = 'Striker pocketed (Foul)! Returned a coin to center.';
  } else {
    if (queenStatus === 'pending_cover') {
      if (myPocketed.length > 0) {
        queenStatus = 'covered';
        queenOwnerId = playerId;
        keepTurn = true;
        statusNote = 'Queen covered!';
      } else {
        returnCoinToCenter('queen');
        queenStatus = 'on_board';
        queenOwnerId = null;
        statusNote = 'Failed to cover Queen — Queen returned to center.';
      }
    } else if (queenPocketedThisShot) {
      if (myPocketed.length > 0) {
        queenStatus = 'covered';
        queenOwnerId = playerId;
        keepTurn = true;
        statusNote = 'Queen pocketed and immediately covered!';
      } else {
        queenStatus = 'pending_cover';
        queenOwnerId = playerId;
        keepTurn = true;
        statusNote = 'Queen pocketed! Pocket one of your coins next shot to cover it.';
      }
    } else if (myPocketed.length > 0) {
      keepTurn = true;
      statusNote = `Pocketed ${myPocketed.length} ${myColor} coin${myPocketed.length > 1 ? 's' : ''} — shoot again!`;
    } else {
      statusNote = 'Turn passes.';
    }
  }

  // Enforce rule: if all of a player's own coins are pocketed while Queen is still on_board (unclaimed), spot 1 coin back
  if (queenStatus === 'on_board') {
    for (const pid of state.playerIds) {
      const cColor: CoinColor = pid === state.playerIds[0] ? 'white' : 'black';
      const left = nextCoins.filter((c) => c.color === cColor && !c.pocketed).length;
      if (left === 0) {
        returnCoinToCenter(cColor);
        keepTurn = false;
        statusNote = 'Queen must be pocketed & covered before your final coin — 1 coin re-spotted!';
      }
    }
  }

  // Determine win (if all own coins are pocketed and Queen is not pending/on_board)
  let winnerId: string | null = null;
  if (queenStatus !== 'pending_cover') {
    const whiteLeft = nextCoins.filter((c) => c.color === 'white' && !c.pocketed).length;
    const blackLeft = nextCoins.filter((c) => c.color === 'black' && !c.pocketed).length;
    if (whiteLeft === 0 && blackLeft === 0) {
      winnerId = playerId;
    } else if (whiteLeft === 0) {
      winnerId = state.playerIds[0];
    } else if (blackLeft === 0) {
      winnerId = state.playerIds[1];
    }
  }

  if (winnerId) {
    statusNote = `All ${winnerId === state.playerIds[0] ? 'White' : 'Black'} coins cleared — Winner!`;
  }

  return {
    ok: true,
    state: {
      ...state,
      currentPlayerId: winnerId ? playerId : keepTurn ? playerId : oppId,
      coins: nextCoins,
      queenStatus,
      queenOwnerId,
      shotSeq: state.shotSeq + 1,
      lastShot: {
        seq: state.shotSeq + 1,
        playerId,
        strikerX,
        strikerY: baselineY,
        angle: move.angle,
        power: move.power,
        startCoins,
        animDurationMs: Math.min(2200, sim.simSteps * 14),
        pocketedIds: sim.pocketedIds,
        strikerPocketed: sim.strikerPocketed,
      },
      winnerId,
      statusNote,
    },
  };
}

export function evaluateOutcome(state: CarromState): GameOutcome {
  return state.winnerId ? { status: 'won', winnerId: state.winnerId } : { status: 'ongoing' };
}
