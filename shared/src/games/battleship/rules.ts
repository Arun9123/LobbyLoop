import type { GameOutcome, MoveResult } from '../../types.ts';
import type { Player } from '../../types.ts';

export const GRID_SIZE = 10;

export interface FleetShipDef {
  id: 'carrier' | 'battleship' | 'cruiser' | 'submarine' | 'destroyer';
  name: string;
  length: number;
}

export const FLEET: ReadonlyArray<FleetShipDef> = [
  { id: 'carrier', name: 'Carrier', length: 5 },
  { id: 'battleship', name: 'Battleship', length: 4 },
  { id: 'cruiser', name: 'Cruiser', length: 3 },
  { id: 'submarine', name: 'Submarine', length: 3 },
  { id: 'destroyer', name: 'Destroyer', length: 2 },
];

export interface ShipPlacement {
  id: FleetShipDef['id'];
  r: number;
  c: number;
  horizontal: boolean;
}

export type ShotResult = 'hit' | 'miss' | null;

export interface PlayerBoardState {
  ships: ShipPlacement[];
  shots: Array<Array<ShotResult>>;
}

export interface BattleshipState {
  phase: 'placement' | 'battle';
  players: [string, string];
  colors: Record<string, 'blue' | 'red'>;
  boards: Record<string, PlayerBoardState>;
  ready: Record<string, boolean>;
  currentPlayerId: string;
  shipsRemaining?: Record<string, number>;
  lastShot: {
    shooterId: string;
    targetId: string;
    r: number;
    c: number;
    result: 'hit' | 'miss';
    sunkShipId?: string;
  } | null;
}

export type BattleshipMove =
  | { type: 'place_fleet'; ships: ShipPlacement[] }
  | { type: 'fire'; r: number; c: number };

export function getShipCells(ship: ShipPlacement): Array<[number, number]> {
  const def = FLEET.find((f) => f.id === ship.id);
  if (!def) return [];
  const cells: Array<[number, number]> = [];
  for (let i = 0; i < def.length; i++) {
    cells.push([
      ship.horizontal ? ship.r : ship.r + i,
      ship.horizontal ? ship.c + i : ship.c,
    ]);
  }
  return cells;
}

export function validateFleet(ships: ShipPlacement[]): boolean {
  if (!Array.isArray(ships) || ships.length !== FLEET.length) return false;
  const seenIds = new Set<string>();
  const occupied = new Set<string>();

  for (const ship of ships) {
    if (seenIds.has(ship.id)) return false;
    seenIds.add(ship.id);
    const cells = getShipCells(ship);
    if (cells.length === 0) return false;
    for (const [r, c] of cells) {
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return false;
      const key = `${r},${c}`;
      if (occupied.has(key)) return false;
      occupied.add(key);
    }
  }
  return seenIds.size === FLEET.length;
}

export function generateRandomFleet(): ShipPlacement[] {
  const occupied = new Set<string>();
  const placements: ShipPlacement[] = [];

  for (const def of FLEET) {
    let placed = false;
    for (let attempt = 0; attempt < 200; attempt++) {
      const horizontal = Math.random() < 0.5;
      const r = Math.floor(Math.random() * (horizontal ? GRID_SIZE : GRID_SIZE - def.length + 1));
      const c = Math.floor(Math.random() * (horizontal ? GRID_SIZE - def.length + 1 : GRID_SIZE));
      const candidate: ShipPlacement = { id: def.id, r, c, horizontal };
      const cells = getShipCells(candidate);
      if (cells.every(([cr, cc]) => !occupied.has(`${cr},${cc}`))) {
        for (const [cr, cc] of cells) occupied.add(`${cr},${cc}`);
        placements.push(candidate);
        placed = true;
        break;
      }
    }
    if (!placed) {
      return generateRandomFleet();
    }
  }

  return placements;
}

export function isShipSunk(ship: ShipPlacement, shots: Array<Array<ShotResult>>): boolean {
  return getShipCells(ship).every(([r, c]) => shots[r][c] === 'hit');
}

function allShipsSunk(board: PlayerBoardState): boolean {
  return board.ships.length === FLEET.length && board.ships.every((s) => isShipSunk(s, board.shots));
}

function emptyShots(): Array<Array<ShotResult>> {
  return Array.from({ length: GRID_SIZE }, () => Array<ShotResult>(GRID_SIZE).fill(null));
}

export function createInitialState(players: Player[]): BattleshipState {
  const [p1, p2] = players;
  return {
    phase: 'placement',
    players: [p1.id, p2.id],
    colors: {
      [p1.id]: 'blue',
      [p2.id]: 'red',
    },
    boards: {
      [p1.id]: { ships: [], shots: emptyShots() },
      [p2.id]: { ships: [], shots: emptyShots() },
    },
    ready: {
      [p1.id]: false,
      [p2.id]: false,
    },
    currentPlayerId: p1.id,
    lastShot: null,
  };
}

export function evaluateOutcome(state: BattleshipState): GameOutcome {
  if (state.phase !== 'battle') return { status: 'ongoing' };
  const [p1, p2] = state.players;
  if (allShipsSunk(state.boards[p2])) {
    return { status: 'won', winnerId: p1 };
  }
  if (allShipsSunk(state.boards[p1])) {
    return { status: 'won', winnerId: p2 };
  }
  return { status: 'ongoing' };
}

export function applyMove(
  state: BattleshipState,
  playerId: string,
  move: BattleshipMove
): MoveResult<BattleshipState> {
  if (evaluateOutcome(state).status !== 'ongoing') {
    return { ok: false, error: 'Game has already finished.' };
  }

  if (move?.type === 'place_fleet') {
    if (state.phase !== 'placement') {
      return { ok: false, error: 'Placement phase has ended.' };
    }
    if (!validateFleet(move.ships)) {
      return { ok: false, error: 'Invalid fleet placement.' };
    }

    const nextBoards = {
      ...state.boards,
      [playerId]: { ...state.boards[playerId], ships: move.ships },
    };
    const nextReady = { ...state.ready, [playerId]: true };
    const bothReady = state.players.every((pid) => nextReady[pid]);

    return {
      ok: true,
      state: {
        ...state,
        boards: nextBoards,
        ready: nextReady,
        phase: bothReady ? 'battle' : 'placement',
      },
    };
  }

  if (move?.type === 'fire') {
    if (state.phase !== 'battle') {
      return { ok: false, error: 'Waiting for both players to place their fleets.' };
    }
    if (state.currentPlayerId !== playerId) {
      return { ok: false, error: 'Not your turn.' };
    }

    const { r, c } = move;
    if (!Number.isInteger(r) || r < 0 || r >= GRID_SIZE || !Number.isInteger(c) || c < 0 || c >= GRID_SIZE) {
      return { ok: false, error: 'Invalid target coordinates.' };
    }

    const targetId = state.players[0] === playerId ? state.players[1] : state.players[0];
    const targetBoard = state.boards[targetId];
    if (targetBoard.shots[r][c] !== null) {
      return { ok: false, error: 'Cell already targeted.' };
    }

    const hitShip = targetBoard.ships.find((s) =>
      getShipCells(s).some(([sr, sc]) => sr === r && sc === c)
    );
    const result: 'hit' | 'miss' = hitShip ? 'hit' : 'miss';

    const nextShots = targetBoard.shots.map((row, ri) =>
      ri === r ? row.map((cell, ci) => (ci === c ? result : cell)) : row
    );

    const sunkShipId =
      hitShip && isShipSunk(hitShip, nextShots) ? hitShip.id : undefined;

    return {
      ok: true,
      state: {
        ...state,
        boards: {
          ...state.boards,
          [targetId]: { ...targetBoard, shots: nextShots },
        },
        currentPlayerId: targetId,
        lastShot: {
          shooterId: playerId,
          targetId,
          r,
          c,
          result,
          sunkShipId,
        },
      },
    };
  }

  return { ok: false, error: 'Invalid move.' };
}
