import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';
import { generateCrosswordLayout, type WordPlacement } from './layout.js';
import { WORD_CROSS_SETS } from './wordSets.js';

export type { WordPlacement };

export interface WordCrossPuzzle {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard';
  letters: string[];
  rows: number;
  cols: number;
  words: WordPlacement[];
}

export interface WordCrossPlayerBoard {
  foundWords: string[];
  revealedCells: string[];
  hintsUsed: number;
  attempts: number;
}

export interface WordCrossState {
  phase: 'simultaneous';
  seed: number;
  difficulty: 'easy' | 'medium' | 'hard';
  puzzle: WordCrossPuzzle;
  playerIds: string[];
  boards: Record<string, WordCrossPlayerBoard>;
  winnerId: string | null;
  playerStatuses: Record<string, string>;
  currentPlayerId: string;
}

export type WordCrossMove =
  | { type: 'submit_word'; word: string }
  | { type: 'hint' };

const MAX_HINTS = 2;

function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

function getWordCells(p: WordPlacement): Array<{ row: number; col: number; ch: string }> {
  const cells: Array<{ row: number; col: number; ch: string }> = [];
  for (let i = 0; i < p.word.length; i++) {
    cells.push({
      row: p.dir === 'H' ? p.row : p.row + i,
      col: p.dir === 'H' ? p.col + i : p.col,
      ch: p.word[i],
    });
  }
  return cells;
}

function getAllPuzzleCells(puzzle: WordCrossPuzzle): Map<string, string> {
  const map = new Map<string, string>();
  for (const w of puzzle.words) {
    for (const c of getWordCells(w)) {
      map.set(cellKey(c.row, c.col), c.ch);
    }
  }
  return map;
}

function buildStatuses(
  puzzle: WordCrossPuzzle,
  playerIds: string[],
  boards: Record<string, WordCrossPlayerBoard>
): Record<string, string> {
  const total = puzzle.words.length;
  const statuses: Record<string, string> = {};
  for (const pid of playerIds) {
    const b = boards[pid];
    if (!b) continue;
    statuses[pid] =
      b.foundWords.length === total
        ? `Solved! (${b.attempts} tries)`
        : `${b.foundWords.length}/${total} words`;
  }
  return statuses;
}

export const wordCrossServerGame: ServerGameModule<WordCrossState, WordCrossMove> = {
  id: 'word-cross',
  name: 'Word Cross',
  minPlayers: 1,
  maxPlayers: 4,
  createInitialState: (players: PlayerInfo[]): WordCrossState => {
    const seed = Math.floor(Math.random() * 1_000_000_000) + 1;
    const pool = WORD_CROSS_SETS.filter((p) => p.difficulty === 'medium');
    const wordSet = pool[seed % pool.length];
    const layout = generateCrosswordLayout(wordSet.words, seed);
    const puzzle: WordCrossPuzzle = {
      id: wordSet.id,
      difficulty: wordSet.difficulty,
      letters: wordSet.letters,
      rows: layout.rows,
      cols: layout.cols,
      words: layout.words,
    };
    const playerIds = players.map((p) => p.id);
    const boards: Record<string, WordCrossPlayerBoard> = {};
    for (const pid of playerIds) {
      boards[pid] = {
        foundWords: [],
        revealedCells: [],
        hintsUsed: 0,
        attempts: 0,
      };
    }
    return {
      phase: 'simultaneous',
      seed,
      difficulty: 'medium',
      puzzle,
      playerIds,
      boards,
      winnerId: null,
      playerStatuses: buildStatuses(puzzle, playerIds, boards),
      currentPlayerId: playerIds[0] ?? '',
    };
  },
  applyMove: (state, playerId, move): MoveResult<WordCrossState> => {
    if (state.winnerId) {
      return { ok: false, error: 'Puzzle already finished.' };
    }
    const board = state.boards[playerId];
    if (!board) {
      return { ok: false, error: 'Player board not found.' };
    }

    if (move.type === 'hint') {
      if (board.hintsUsed >= MAX_HINTS) {
        return { ok: false, error: 'No hints left for this puzzle.' };
      }
      const allCells = getAllPuzzleCells(state.puzzle);
      const revealedSet = new Set(board.revealedCells);
      const unrevealed = Array.from(allCells.keys()).filter((k) => !revealedSet.has(k));
      if (unrevealed.length === 0) {
        return { ok: false, error: 'All letters are already revealed.' };
      }
      const pick =
        unrevealed[(state.seed + board.hintsUsed * 7 + board.attempts) % unrevealed.length];
      const nextRevealed = [...board.revealedCells, pick];
      const nextRevealedSet = new Set(nextRevealed);
      const nextFound = [...board.foundWords];
      for (const wp of state.puzzle.words) {
        if (nextFound.includes(wp.word)) continue;
        if (getWordCells(wp).every((c) => nextRevealedSet.has(cellKey(c.row, c.col)))) {
          nextFound.push(wp.word);
        }
      }
      const solved = nextFound.length === state.puzzle.words.length;
      const nextBoards = {
        ...state.boards,
        [playerId]: {
          ...board,
          foundWords: nextFound,
          revealedCells: nextRevealed,
          hintsUsed: board.hintsUsed + 1,
        },
      };
      return {
        ok: true,
        state: {
          ...state,
          boards: nextBoards,
          winnerId: solved ? playerId : null,
          playerStatuses: buildStatuses(state.puzzle, state.playerIds, nextBoards),
        },
      };
    }

    if (move.type !== 'submit_word') {
      return { ok: false, error: 'Invalid move.' };
    }

    const guess = move.word.trim().toUpperCase();
    if (guess.length < 3) {
      return { ok: false, error: 'Word must be at least 3 letters.' };
    }

    const placement = state.puzzle.words.find((w) => w.word === guess);
    if (!placement) {
      return { ok: false, error: `"${guess}" is not in this crossword.` };
    }
    if (board.foundWords.includes(guess)) {
      return { ok: false, error: `"${guess}" was already found.` };
    }

    const revealedSet = new Set(board.revealedCells);
    for (const c of getWordCells(placement)) {
      revealedSet.add(cellKey(c.row, c.col));
    }

    const nextFound = [...board.foundWords, guess];
    const solved = nextFound.length === state.puzzle.words.length;
    const nextBoards = {
      ...state.boards,
      [playerId]: {
        ...board,
        foundWords: nextFound,
        revealedCells: Array.from(revealedSet),
        attempts: board.attempts + 1,
      },
    };

    return {
      ok: true,
      state: {
        ...state,
        boards: nextBoards,
        winnerId: solved ? playerId : null,
        playerStatuses: buildStatuses(state.puzzle, state.playerIds, nextBoards),
      },
    };
  },
  evaluateOutcome: (state): GameOutcome => {
    if (state.winnerId) {
      return { status: 'won', winnerId: state.winnerId };
    }
    return { status: 'ongoing' };
  },
};
