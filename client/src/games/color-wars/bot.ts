import type { Difficulty } from '../../types/room';
import { applyMove, CELL_COUNT, GRID_SIZE, type ColorWarsMove, type ColorWarsState } from './rules.ts';

function getLegalIndices(state: ColorWarsState, playerId: string): number[] {
  const isFirst = (state.moveCounts[playerId] ?? 0) === 0;
  const indices: number[] = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    if (isFirst ? state.cells[i].owner === null : state.cells[i].owner === playerId) {
      indices.push(i);
    }
  }
  return indices;
}

function neighborsOf(index: number): number[] {
  const r = Math.floor(index / GRID_SIZE);
  const c = index % GRID_SIZE;
  const list: number[] = [];
  if (r > 0) list.push((r - 1) * GRID_SIZE + c);
  if (r < GRID_SIZE - 1) list.push((r + 1) * GRID_SIZE + c);
  if (c > 0) list.push(r * GRID_SIZE + c - 1);
  if (c < GRID_SIZE - 1) list.push(r * GRID_SIZE + c + 1);
  return list;
}

function scorePosition(state: ColorWarsState, botId: string): number {
  const oppId = state.playerIds[0] === botId ? state.playerIds[1] : state.playerIds[0];
  if (state.winnerId === botId) return 10000;
  if (state.winnerId === oppId) return -10000;

  let score = (state.counts[botId] - state.counts[oppId]) * 4;
  score += (state.cellCounts[botId] - state.cellCounts[oppId]) * 6;

  // Bonus for threatening opponent cells, penalty for sitting next to enemy 3-dot cell with <3 dots
  for (let i = 0; i < CELL_COUNT; i++) {
    const cell = state.cells[i];
    if (!cell.owner) continue;
    const nbs = neighborsOf(i);
    if (cell.owner === botId) {
      for (const nb of nbs) {
        const nc = state.cells[nb];
        if (nc.owner === oppId) {
          if (cell.dots === 3 && nc.dots < 3) score += 5;
          if (nc.dots === 3 && cell.dots < 3) score -= 7;
        }
      }
    }
  }
  return score;
}

export function getBotMove(
  state: ColorWarsState,
  botPlayerId: string,
  difficulty: Difficulty
): ColorWarsMove {
  const legal = getLegalIndices(state, botPlayerId);
  if (legal.length === 0) return { index: 0 };

  // Good opening square: central-ish but not directly adjacent to enemy 3-dot cell
  if ((state.moveCounts[botPlayerId] ?? 0) === 0) {
    const safe = legal.filter((i) => {
      const r = Math.floor(i / GRID_SIZE);
      const c = i % GRID_SIZE;
      const inCenter = r >= 1 && r <= 3 && c >= 1 && c <= 3;
      const adjEnemy = neighborsOf(i).some((nb) => state.cells[nb].owner !== null);
      return inCenter && !adjEnemy;
    });
    const pool = safe.length > 0 ? safe : legal;
    return { index: pool[Math.floor(Math.random() * pool.length)] };
  }

  if (difficulty === 'easy' && Math.random() < 0.65) {
    return { index: legal[Math.floor(Math.random() * legal.length)] };
  }

  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const idx of legal) {
    const res = applyMove(state, botPlayerId, { index: idx });
    if (!res.ok) continue;
    let val = scorePosition(res.state, botPlayerId);
    if (difficulty === 'hard' && !res.state.winnerId) {
      // One-ply opponent reply check
      const oppId = state.playerIds[0] === botPlayerId ? state.playerIds[1] : state.playerIds[0];
      const oppLegal = getLegalIndices(res.state, oppId);
      let worstForBot = Infinity;
      for (const oIdx of oppLegal) {
        const oRes = applyMove(res.state, oppId, { index: oIdx });
        if (!oRes.ok) continue;
        const s = scorePosition(oRes.state, botPlayerId);
        if (s < worstForBot) worstForBot = s;
      }
      if (worstForBot < Infinity) val = worstForBot;
    }

    if (val > bestScore) {
      bestScore = val;
      bestMoves = [idx];
    } else if (val === bestScore) {
      bestMoves.push(idx);
    }
  }

  const pick = bestMoves.length > 0 ? bestMoves : legal;
  return { index: pick[Math.floor(Math.random() * pick.length)] };
}
