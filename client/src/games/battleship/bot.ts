import type { Difficulty } from '../../types/room';
import {
  generateRandomFleet,
  getShipCells,
  GRID_SIZE,
  isShipSunk,
  type BattleshipMove,
  type BattleshipState,
} from './rules.ts';

export function getBotMove(
  state: BattleshipState,
  botPlayerId: string,
  difficulty: Difficulty
): BattleshipMove {
  if (state.phase === 'placement') {
    return { type: 'place_fleet', ships: generateRandomFleet() };
  }

  const targetId = state.players[0] === botPlayerId ? state.players[1] : state.players[0];
  const targetBoard = state.boards[targetId];
  const shots = targetBoard.shots;

  const available: Array<[number, number]> = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (shots[r][c] === null) available.push([r, c]);
    }
  }
  if (available.length === 0) return { type: 'fire', r: 0, c: 0 };

  if (difficulty === 'easy') {
    const [r, c] = available[Math.floor(Math.random() * available.length)];
    return { type: 'fire', r, c };
  }

  // Medium & Hard: Hunt/Target adjacent cells around unsunk hits
  const unsunkHitCells = new Set<string>();
  for (const ship of targetBoard.ships) {
    if (!isShipSunk(ship, shots)) {
      for (const [sr, sc] of getShipCells(ship)) {
        if (shots[sr][sc] === 'hit') {
          unsunkHitCells.add(`${sr},${sc}`);
        }
      }
    }
  }

  const targetCandidates: Array<[number, number]> = [];
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  for (const key of unsunkHitCells) {
    const [hr, hc] = key.split(',').map(Number);
    for (const [dr, dc] of dirs) {
      const nr = hr + dr;
      const nc = hc + dc;
      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE && shots[nr][nc] === null) {
        targetCandidates.push([nr, nc]);
      }
    }
  }

  if (targetCandidates.length > 0) {
    const [r, c] = targetCandidates[Math.floor(Math.random() * targetCandidates.length)];
    return { type: 'fire', r, c };
  }

  // Hard: checkerboard parity search
  if (difficulty === 'hard') {
    const parity = available.filter(([r, c]) => (r + c) % 2 === 0);
    if (parity.length > 0) {
      const [r, c] = parity[Math.floor(Math.random() * parity.length)];
      return { type: 'fire', r, c };
    }
  }

  const [r, c] = available[Math.floor(Math.random() * available.length)];
  return { type: 'fire', r, c };
}
