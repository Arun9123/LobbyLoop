import type { Difficulty } from '../../types/room';
import {
  applyMove,
  getHexNeighbors,
  HEX_SIZE,
  type HexColor,
  type HexDuelsMove,
  type HexDuelsState,
} from './rules.ts';

/**
 * 0-1 BFS computing minimum empty hexes needed for `color` to connect its two opposite edges.
 */
function shortestConnectionCost(
  board: Array<HexColor | null>,
  color: HexColor,
  size: number = HEX_SIZE
): number {
  const total = size * size;
  const dist = new Int16Array(total).fill(9999);
  const deque: number[] = [];

  for (let i = 0; i < size; i++) {
    const idx = color === 'blue' ? i : i * size;
    const cell = board[idx];
    if (cell === color) {
      dist[idx] = 0;
      deque.unshift(idx);
    } else if (cell === null) {
      dist[idx] = 1;
      deque.push(idx);
    }
  }

  while (deque.length > 0) {
    const cur = deque.shift()!;
    const d = dist[cur];
    const r = Math.floor(cur / size);
    const c = cur % size;
    if ((color === 'blue' && r === size - 1) || (color === 'red' && c === size - 1)) {
      return d;
    }

    for (const nxt of getHexNeighbors(cur, size)) {
      const cell = board[nxt];
      if (cell !== null && cell !== color) continue;
      const stepCost = cell === color ? 0 : 1;
      const nd = d + stepCost;
      if (nd < dist[nxt]) {
        dist[nxt] = nd;
        if (stepCost === 0) deque.unshift(nxt);
        else deque.push(nxt);
      }
    }
  }

  return 9999;
}

function evaluateBoard(
  board: Array<HexColor | null>,
  myColor: HexColor,
  oppColor: HexColor,
  size: number
): number {
  const myCost = shortestConnectionCost(board, myColor, size);
  const oppCost = shortestConnectionCost(board, oppColor, size);
  if (myCost === 0) return 10000;
  if (oppCost === 0) return -10000;
  return oppCost * 12 - myCost * 14;
}

export function getBotMove(
  state: HexDuelsState,
  botPlayerId: string,
  difficulty: Difficulty
): HexDuelsMove {
  const size = state.size;
  const myColor = state.colors[botPlayerId];
  const oppColor: HexColor = myColor === 'blue' ? 'red' : 'blue';

  // Pie swap check on turn 2 for medium/hard if opening move was strong/central
  if (state.moveCount === 1 && !state.swapped && state.lastMoveIndex !== null) {
    const r = Math.floor(state.lastMoveIndex / size);
    const c = state.lastMoveIndex % size;
    const isCentral = r >= 2 && r <= size - 3 && c >= 2 && c <= size - 3;
    if (isCentral && (difficulty === 'hard' || (difficulty === 'medium' && Math.random() < 0.6))) {
      return { type: 'swap' };
    }
  }

  const empty: number[] = [];
  for (let i = 0; i < state.board.length; i++) {
    if (state.board[i] === null) empty.push(i);
  }

  if (difficulty === 'easy') {
    // Mix of center preference and light heuristic
    const scored = empty.map((idx) => {
      const r = Math.floor(idx / size);
      const c = idx % size;
      const centerBonus = -(Math.abs(r - (size - 1) / 2) + Math.abs(c - (size - 1) / 2));
      return { idx, score: centerBonus + Math.random() * 5 };
    });
    scored.sort((a, b) => b.score - a.score);
    const pool = scored.slice(0, Math.min(8, scored.length));
    return { type: 'place', index: pool[Math.floor(Math.random() * pool.length)].idx };
  }

  const scoredMoves: Array<{ idx: number; score: number }> = [];
  const mid = (size - 1) / 2;

  for (const idx of empty) {
    const res = applyMove(state, botPlayerId, { type: 'place', index: idx });
    if (!res.ok) continue;
    if (res.state.winnerId === botPlayerId) {
      return { type: 'place', index: idx };
    }

    const r = Math.floor(idx / size);
    const c = idx % size;
    const centerBias = -(Math.abs(r - mid) + Math.abs(c - mid)) * 0.4;
    const friendlyAdj = getHexNeighbors(idx, size).filter(
      (n) => state.board[n] === myColor
    ).length;

    const baseScore =
      evaluateBoard(res.state.board, myColor, oppColor, size) +
      centerBias +
      friendlyAdj * 1.1;
    scoredMoves.push({ idx, score: baseScore });
  }

  scoredMoves.sort((a, b) => b.score - a.score);

  if (difficulty === 'medium' || scoredMoves.length <= 2) {
    const top = scoredMoves.slice(0, Math.min(2, scoredMoves.length));
    return { type: 'place', index: top[Math.floor(Math.random() * top.length)].idx };
  }

  // Hard: 2-ply lookahead over top 10 candidate moves
  const candidates = scoredMoves.slice(0, Math.min(10, scoredMoves.length));
  const oppId = state.playerIds.find((id) => id !== botPlayerId) ?? botPlayerId;
  let bestIdx = candidates[0].idx;
  let bestWorstCase = -Infinity;

  for (const cand of candidates) {
    const afterBot = applyMove(state, botPlayerId, { type: 'place', index: cand.idx });
    if (!afterBot.ok) continue;

    // Evaluate strongest opponent replies (near opponent's shortest path / bot move)
    let worst = Infinity;
    const oppEmpties: Array<{ idx: number; s: number }> = [];
    for (let i = 0; i < afterBot.state.board.length; i++) {
      if (afterBot.state.board[i] !== null) continue;
      const adj = getHexNeighbors(i, size).some((n) => afterBot.state.board[n] !== null);
      if (adj) oppEmpties.push({ idx: i, s: 0 });
    }
    const checkList = oppEmpties.slice(0, 14);
    if (checkList.length === 0) {
      worst = cand.score;
    } else {
      for (const oppM of checkList) {
        const afterOpp = applyMove(afterBot.state, oppId, {
          type: 'place',
          index: oppM.idx,
        });
        if (!afterOpp.ok) continue;
        if (afterOpp.state.winnerId === oppId) {
          worst = -10000;
          break;
        }
        const val = evaluateBoard(afterOpp.state.board, myColor, oppColor, size);
        if (val < worst) worst = val;
      }
    }

    if (worst > bestWorstCase) {
      bestWorstCase = worst;
      bestIdx = cand.idx;
    }
  }

  return { type: 'place', index: bestIdx };
}
