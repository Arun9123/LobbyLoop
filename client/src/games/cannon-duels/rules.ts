import type { GameOutcome, MoveResult } from '../../types/game.ts';
import type { Player } from '../../types/player.ts';
import type { Difficulty } from '../../types/room.ts';

export const BATTLE_W = 280;
export const BATTLE_H = 160;
export const TANK_R = 9;
export const BLAST_R = 22;
export const CRATER_R = 14;
export const TOTAL_FUEL = 100;
export const FUEL_PER_PX = 1.25;
export const GRAVITY = 0.21;

export interface TankState {
  x: number;
  hp: number;
  angleDeg: number; // 5..85 relative to forward horizontal direction
  power: number; // 15..100
  fuelLeft: number; // 0..100 total match fuel
}

export interface CannonShotRecord {
  seq: number;
  playerId: string;
  startX: number;
  startY: number;
  vx: number;
  vy: number;
  angleDeg: number;
  power: number;
  impactX: number;
  impactY: number;
  animDurationMs: number;
  damageDealt: Record<string, number>;
}

export interface CannonDuelsState {
  playerIds: [string, string];
  currentPlayerId: string;
  terrain: number[];
  tanks: Record<string, TankState>;
  seed: number;
  shotSeq: number;
  lastShot: CannonShotRecord | null;
  winnerId: string | null;
  isDraw: boolean;
  statusNote: string;
}

export type CannonMove =
  | { type: 'move'; toX: number }
  | { type: 'fire'; angleDeg: number; power: number };

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateTerrain(seed: number): number[] {
  const rng = mulberry32(seed + 419);
  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const p3 = rng() * Math.PI * 2;
  const ridgeBoost = 16 + rng() * 14;
  const arr: number[] = [];
  for (let x = 0; x <= BATTLE_W; x++) {
    const nx = x / BATTLE_W;
    const centerBell = Math.exp(-Math.pow((nx - 0.5) / 0.2, 2)) * ridgeBoost;
    const h =
      118 -
      centerBell +
      Math.sin(nx * Math.PI * 2.4 + p1) * 12 +
      Math.sin(nx * Math.PI * 5.2 + p2) * 5 +
      Math.sin(nx * Math.PI * 9.5 + p3) * 2;
    arr.push(Math.max(58, Math.min(BATTLE_H - 14, h)));
  }
  return arr;
}

export function getTerrainY(terrain: number[], x: number): number {
  const xi = Math.max(0, Math.min(BATTLE_W, Math.round(x)));
  return terrain[xi] ?? 120;
}

export function getTankBounds(playerIds: [string, string], playerId: string): { minX: number; maxX: number } {
  const isP1 = playerId === playerIds[0];
  return {
    minX: isP1 ? 16 : Math.floor(BATTLE_W * 0.56),
    maxX: isP1 ? Math.floor(BATTLE_W * 0.44) : BATTLE_W - 16,
  };
}

export function createInitialState(
  players: Player[],
  _difficulty?: Difficulty,
  seed = Date.now() % 100000
): CannonDuelsState {
  const p1 = players[0]?.id ?? 'p1';
  const p2 = players[1]?.id ?? 'p2';
  const terrain = generateTerrain(seed);
  return {
    playerIds: [p1, p2],
    currentPlayerId: p1,
    terrain,
    tanks: {
      [p1]: { x: 42, hp: 100, angleDeg: 45, power: 62, fuelLeft: TOTAL_FUEL },
      [p2]: { x: BATTLE_W - 42, hp: 100, angleDeg: 45, power: 62, fuelLeft: TOTAL_FUEL },
    },
    seed,
    shotSeq: 0,
    lastShot: null,
    winnerId: null,
    isDraw: false,
    statusNote: 'Drive with Fuel or press & stretch tank to fire!',
  };
}

export function simulateProjectile(
  terrain: number[],
  tanks: Record<string, TankState>,
  playerIds: [string, string],
  shooterId: string,
  angleDeg: number,
  power: number
) {
  const shooter = tanks[shooterId];
  const facing = shooterId === playerIds[0] ? 1 : -1;
  const clampedAngle = Math.max(5, Math.min(85, angleDeg));
  const clampedPower = Math.max(15, Math.min(100, power));
  const rad = (clampedAngle * Math.PI) / 180;
  const speed = 2.6 + (clampedPower / 100) * 6.4;

  const baseY = getTerrainY(terrain, shooter.x) - 5;
  let x = shooter.x + facing * Math.cos(rad) * 11;
  let y = baseY - Math.sin(rad) * 11;
  const vx = facing * Math.cos(rad) * speed;
  let vy = -Math.sin(rad) * speed;

  const path: Array<{ x: number; y: number }> = [{ x, y }];
  let impactX = x;
  let impactY = y;
  let outOfBounds = false;

  for (let step = 0; step < 320; step++) {
    vy += GRAVITY;
    x += vx;
    y += vy;
    path.push({ x, y });

    if (x < -10 || x > BATTLE_W + 10 || y > BATTLE_H + 10) {
      outOfBounds = true;
      impactX = Math.max(0, Math.min(BATTLE_W, x));
      impactY = Math.min(BATTLE_H, y);
      break;
    }

    if (step >= 2) {
      let hitTank = false;
      for (const pid of playerIds) {
        const t = tanks[pid];
        const ty = getTerrainY(terrain, t.x) - 4;
        if (Math.hypot(x - t.x, y - ty) <= TANK_R) {
          impactX = x;
          impactY = y;
          hitTank = true;
          break;
        }
      }
      if (hitTank) break;
    }

    if (x >= 0 && x <= BATTLE_W && y >= getTerrainY(terrain, x)) {
      impactX = x;
      impactY = getTerrainY(terrain, x);
      break;
    }
  }

  return {
    startX: shooter.x + facing * Math.cos(rad) * 11,
    startY: baseY - Math.sin(rad) * 11,
    vx,
    vy: -Math.sin(rad) * speed,
    impactX,
    impactY,
    outOfBounds,
    path,
  };
}

export function applyMove(
  state: CannonDuelsState,
  playerId: string,
  move: CannonMove
): MoveResult<CannonDuelsState> {
  if (state.winnerId || state.isDraw) return { ok: false, error: 'Game has ended.' };
  if (playerId !== state.currentPlayerId) return { ok: false, error: 'Not your turn.' };

  const tank = state.tanks[playerId];
  if (!tank) return { ok: false, error: 'Invalid player.' };

  if (move.type === 'move') {
    if (!Number.isFinite(move.toX)) return { ok: false, error: 'Invalid move position.' };
    if (tank.fuelLeft <= 0) return { ok: false, error: 'No fuel left.' };
    const { minX, maxX } = getTankBounds(state.playerIds, playerId);
    const desiredX = Math.max(minX, Math.min(maxX, move.toX));
    const maxReach = tank.fuelLeft / FUEL_PER_PX;
    const delta = desiredX - tank.x;
    const clampedDelta = Math.sign(delta) * Math.min(Math.abs(delta), maxReach);
    const nextX = Math.round((tank.x + clampedDelta) * 10) / 10;
    const fuelCost = Math.abs(nextX - tank.x) * FUEL_PER_PX;
    if (Math.abs(nextX - tank.x) < 0.2) {
      return { ok: false, error: 'No movement applied.' };
    }
    const nextFuel = Math.max(0, Math.round((tank.fuelLeft - fuelCost) * 10) / 10);
    return {
      ok: true,
      state: {
        ...state,
        tanks: {
          ...state.tanks,
          [playerId]: { ...tank, x: nextX, fuelLeft: nextFuel },
        },
        statusNote: `Fuel: ${Math.round(nextFuel)}/${TOTAL_FUEL} remaining.`,
      },
    };
  }

  if (move.type !== 'fire' || !Number.isFinite(move.angleDeg) || !Number.isFinite(move.power)) {
    return { ok: false, error: 'Invalid fire parameters.' };
  }

  const clampedAngle = Math.max(5, Math.min(85, Math.round(move.angleDeg)));
  const clampedPower = Math.max(15, Math.min(100, Math.round(move.power)));
  const sim = simulateProjectile(
    state.terrain,
    state.tanks,
    state.playerIds,
    playerId,
    clampedAngle,
    clampedPower
  );

  const nextTerrain = [...state.terrain];
  const damageDealt: Record<string, number> = {
    [state.playerIds[0]]: 0,
    [state.playerIds[1]]: 0,
  };

  if (!sim.outOfBounds) {
    const cx = Math.round(sim.impactX);
    const cy = sim.impactY;
    for (let x = Math.max(0, cx - CRATER_R); x <= Math.min(BATTLE_W, cx + CRATER_R); x++) {
      const dx = x - cx;
      const depth = Math.sqrt(Math.max(0, CRATER_R * CRATER_R - dx * dx));
      nextTerrain[x] = Math.min(BATTLE_H - 8, Math.max(nextTerrain[x], cy + depth * 0.85));
    }

    for (const pid of state.playerIds) {
      const t = state.tanks[pid];
      const ty = getTerrainY(state.terrain, t.x) - 4;
      const dist = Math.hypot(t.x - sim.impactX, ty - sim.impactY);
      if (dist <= BLAST_R) {
        const dmg = Math.round(40 - (dist / BLAST_R) * 30);
        damageDealt[pid] = Math.max(10, dmg);
      }
    }
  }

  const oppId = state.playerIds[0] === playerId ? state.playerIds[1] : state.playerIds[0];
  const nextTanks: Record<string, TankState> = {
    [state.playerIds[0]]: {
      ...state.tanks[state.playerIds[0]],
      hp: Math.max(0, state.tanks[state.playerIds[0]].hp - damageDealt[state.playerIds[0]]),
      ...(state.playerIds[0] === playerId ? { angleDeg: clampedAngle, power: clampedPower } : {}),
    },
    [state.playerIds[1]]: {
      ...state.tanks[state.playerIds[1]],
      hp: Math.max(0, state.tanks[state.playerIds[1]].hp - damageDealt[state.playerIds[1]]),
      ...(state.playerIds[1] === playerId ? { angleDeg: clampedAngle, power: clampedPower } : {}),
    },
  };

  const p0Dead = nextTanks[state.playerIds[0]].hp <= 0;
  const p1Dead = nextTanks[state.playerIds[1]].hp <= 0;
  let winnerId: string | null = null;
  let isDraw = false;
  if (p0Dead && p1Dead) isDraw = true;
  else if (p0Dead) winnerId = state.playerIds[1];
  else if (p1Dead) winnerId = state.playerIds[0];

  const nextShotSeq = state.shotSeq + 1;
  const dmgToOpp = damageDealt[oppId];
  const dmgToSelf = damageDealt[playerId];
  const statusNote = winnerId
    ? 'Direct hit — enemy tank destroyed!'
    : isDraw
    ? 'Mutual destruction — match is a draw!'
    : sim.outOfBounds
    ? 'Shell sailed off the battlefield!'
    : dmgToOpp > 0
    ? `Hit opponent for ${dmgToOpp} HP${dmgToSelf > 0 ? ` (self ${dmgToSelf} HP)` : ''}!`
    : dmgToSelf > 0
    ? `Splash damaged yourself for ${dmgToSelf} HP!`
    : 'Terrain cratered — missed target.';

  return {
    ok: true,
    state: {
      ...state,
      currentPlayerId: winnerId || isDraw ? playerId : oppId,
      terrain: nextTerrain,
      tanks: nextTanks,
      shotSeq: nextShotSeq,
      lastShot: {
        seq: nextShotSeq,
        playerId,
        startX: sim.startX,
        startY: sim.startY,
        vx: sim.vx,
        vy: sim.vy,
        angleDeg: clampedAngle,
        power: clampedPower,
        impactX: sim.impactX,
        impactY: sim.impactY,
        animDurationMs: Math.min(1800, sim.path.length * 12 + 380),
        damageDealt,
      },
      winnerId,
      isDraw,
      statusNote,
    },
  };
}

export function evaluateOutcome(state: CannonDuelsState): GameOutcome {
  if (state.winnerId) return { status: 'won', winnerId: state.winnerId };
  if (state.isDraw) return { status: 'draw' };
  return { status: 'ongoing' };
}
