import type { Difficulty } from '../../types/room';
import { applyMove, COLS, evaluateOutcome, ROWS, type ConnectFourMove, type ConnectFourState } from './rules.ts';

// Center-first column ordering improves alpha-beta pruning & positional play
const COLUMN_ORDER = [3, 2, 4, 1, 5, 0, 6];

function getValidColumns(state: ConnectFourState): number[] {
  return COLUMN_ORDER.filter((col) => state.board[0][col] === null);
}

function scoreWindow(window: Array<string | null>, botId: string, oppId: string): number {
  let botCount = 0;
  let oppCount = 0;
  let emptyCount = 0;

  for (const cell of window) {
    if (cell === botId) botCount++;
    else if (cell === oppId) oppCount++;
    else emptyCount++;
  }

  if (botCount === 4) return 10000;
  if (oppCount === 4) return -10000;
  if (botCount === 3 && emptyCount === 1) return 14;
  if (botCount === 2 && emptyCount === 2) return 3;
  if (oppCount === 3 && emptyCount === 1) return -16;
  if (oppCount === 2 && emptyCount === 2) return -2;

  return 0;
}

function evaluateBoardHeuristic(state: ConnectFourState, botId: string): number {
  const oppId = state.players[0] === botId ? state.players[1] : state.players[0];
  const { board } = state;
  let score = 0;

  // Center column preference
  const centerCol = Math.floor(COLS / 2);
  let centerCount = 0;
  for (let r = 0; r < ROWS; r++) {
    if (board[r][centerCol] === botId) centerCount++;
  }
  score += centerCount * 4;

  // Horizontal windows
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += scoreWindow(
        [board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]],
        botId,
        oppId
      );
    }
  }

  // Vertical windows
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - 4; r++) {
      score += scoreWindow(
        [board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]],
        botId,
        oppId
      );
    }
  }

  // Positive slope diagonals
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += scoreWindow(
        [board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]],
        botId,
        oppId
      );
    }
  }

  // Negative slope diagonals
  for (let r = 3; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += scoreWindow(
        [board[r][c], board[r - 1][c + 1], board[r - 2][c + 2], board[r - 3][c + 3]],
        botId,
        oppId
      );
    }
  }

  return score;
}

function minimaxAlphaBeta(
  state: ConnectFourState,
  botId: string,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean
): number {
  const outcome = evaluateOutcome(state);
  if (outcome.status === 'won') {
    return outcome.winnerId === botId ? 100000 + depth : -100000 - depth;
  }
  if (outcome.status === 'draw') {
    return 0;
  }
  if (depth === 0) {
    return evaluateBoardHeuristic(state, botId);
  }

  const validCols = getValidColumns(state);
  const activePlayer = state.currentPlayerId;

  if (isMaximizing) {
    let value = -Infinity;
    for (const col of validCols) {
      const next = applyMove(state, activePlayer, { col });
      if (!next.ok) continue;
      value = Math.max(
        value,
        minimaxAlphaBeta(next.state, botId, depth - 1, alpha, beta, false)
      );
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return value;
  } else {
    let value = Infinity;
    for (const col of validCols) {
      const next = applyMove(state, activePlayer, { col });
      if (!next.ok) continue;
      value = Math.min(
        value,
        minimaxAlphaBeta(next.state, botId, depth - 1, alpha, beta, true)
      );
      beta = Math.min(beta, value);
      if (alpha >= beta) break;
    }
    return value;
  }
}

function rankColumns(
  state: ConnectFourState,
  botId: string,
  depth: number
): Array<{ col: number; score: number }> {
  const validCols = getValidColumns(state);
  const scored: Array<{ col: number; score: number }> = [];

  for (const col of validCols) {
    const next = applyMove(state, botId, { col });
    if (!next.ok) continue;
    const score = minimaxAlphaBeta(next.state, botId, depth - 1, -Infinity, Infinity, false);
    scored.push({ col, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

export function getBotMove(
  state: ConnectFourState,
  botPlayerId: string,
  difficulty: Difficulty
): ConnectFourMove {
  const validCols = getValidColumns(state);
  if (validCols.length === 0) {
    return { col: 0 };
  }

  if (difficulty === 'easy') {
    if (Math.random() < 0.65) {
      return { col: validCols[Math.floor(Math.random() * validCols.length)] };
    }
    const ranked = rankColumns(state, botPlayerId, 1);
    return { col: ranked[0]?.col ?? validCols[0] };
  }

  if (difficulty === 'medium') {
    const ranked = rankColumns(state, botPlayerId, 3);
    if (ranked.length > 1 && Math.random() < 0.25 && ranked[0].score < 50000) {
      return { col: ranked[1].col };
    }
    return { col: ranked[0]?.col ?? validCols[0] };
  }

  // Hard: depth-5 alpha-beta pruning Minimax
  const ranked = rankColumns(state, botPlayerId, 5);
  return { col: ranked[0]?.col ?? validCols[0] };
}
