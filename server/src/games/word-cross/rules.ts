import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export interface WordPlacement {
  word: string;
  row: number;
  col: number;
  dir: 'H' | 'V';
}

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

const WORD_CROSS_PUZZLES: WordCrossPuzzle[] = [
  {
    id: 'easy-stare',
    difficulty: 'easy',
    letters: ['S', 'T', 'A', 'R', 'E'],
    rows: 5,
    cols: 8,
    words: [
      { word: 'STARE', row: 1, col: 3, dir: 'H' },
      { word: 'STAR', row: 1, col: 3, dir: 'V' },
      { word: 'RATE', row: 0, col: 5, dir: 'V' },
      { word: 'TEAR', row: 0, col: 7, dir: 'V' },
      { word: 'EAST', row: 2, col: 0, dir: 'H' },
    ],
  },
  {
    id: 'easy-plane',
    difficulty: 'easy',
    letters: ['P', 'L', 'A', 'N', 'E'],
    rows: 8,
    cols: 7,
    words: [
      { word: 'PLANE', row: 3, col: 2, dir: 'H' },
      { word: 'PANEL', row: 3, col: 2, dir: 'V' },
      { word: 'PLAN', row: 1, col: 4, dir: 'V' },
      { word: 'PANE', row: 0, col: 6, dir: 'V' },
      { word: 'LANE', row: 5, col: 0, dir: 'H' },
    ],
  },
  {
    id: 'easy-stone',
    difficulty: 'easy',
    letters: ['S', 'T', 'O', 'N', 'E'],
    rows: 8,
    cols: 5,
    words: [
      { word: 'STONE', row: 4, col: 0, dir: 'H' },
      { word: 'TONES', row: 0, col: 0, dir: 'V' },
      { word: 'NOTES', row: 3, col: 2, dir: 'V' },
      { word: 'NOTE', row: 1, col: 4, dir: 'V' },
      { word: 'TONE', row: 0, col: 0, dir: 'H' },
    ],
  },
  {
    id: 'med-stream',
    difficulty: 'medium',
    letters: ['S', 'T', 'R', 'E', 'A', 'M'],
    rows: 9,
    cols: 9,
    words: [
      { word: 'STREAM', row: 5, col: 3, dir: 'H' },
      { word: 'MASTER', row: 3, col: 3, dir: 'V' },
      { word: 'STEAM', row: 3, col: 6, dir: 'V' },
      { word: 'SMART', row: 4, col: 8, dir: 'V' },
      { word: 'TEAMS', row: 3, col: 0, dir: 'H' },
      { word: 'MEATS', row: 0, col: 0, dir: 'V' },
      { word: 'RATES', row: 7, col: 0, dir: 'H' },
    ],
  },
  {
    id: 'med-garden',
    difficulty: 'medium',
    letters: ['G', 'A', 'R', 'D', 'E', 'N'],
    rows: 10,
    cols: 10,
    words: [
      { word: 'GARDEN', row: 4, col: 4, dir: 'H' },
      { word: 'DANGER', row: 1, col: 4, dir: 'V' },
      { word: 'RANGED', row: 4, col: 6, dir: 'V' },
      { word: 'GRADE', row: 0, col: 8, dir: 'V' },
      { word: 'GRAND', row: 1, col: 0, dir: 'H' },
      { word: 'RANGE', row: 5, col: 0, dir: 'H' },
      { word: 'ANGER', row: 8, col: 3, dir: 'H' },
    ],
  },
  {
    id: 'med-planet',
    difficulty: 'medium',
    letters: ['P', 'L', 'A', 'N', 'E', 'T'],
    rows: 7,
    cols: 12,
    words: [
      { word: 'PLANET', row: 2, col: 4, dir: 'H' },
      { word: 'PLATE', row: 2, col: 4, dir: 'V' },
      { word: 'PLANT', row: 0, col: 6, dir: 'V' },
      { word: 'LEAPT', row: 1, col: 8, dir: 'V' },
      { word: 'PLANE', row: 6, col: 0, dir: 'H' },
      { word: 'PANEL', row: 3, col: 0, dir: 'H' },
      { word: 'PANE', row: 4, col: 8, dir: 'H' },
    ],
  },
  {
    id: 'hard-chapter',
    difficulty: 'hard',
    letters: ['C', 'H', 'A', 'P', 'T', 'E', 'R'],
    rows: 11,
    cols: 14,
    words: [
      { word: 'CHAPTER', row: 6, col: 4, dir: 'H' },
      { word: 'TEACHER', row: 3, col: 4, dir: 'V' },
      { word: 'CARPET', row: 5, col: 6, dir: 'V' },
      { word: 'PREACH', row: 4, col: 9, dir: 'V' },
      { word: 'CREATE', row: 3, col: 0, dir: 'H' },
      { word: 'TRACE', row: 8, col: 0, dir: 'H' },
      { word: 'REACT', row: 0, col: 0, dir: 'V' },
      { word: 'HEART', row: 9, col: 9, dir: 'H' },
      { word: 'EARTH', row: 6, col: 1, dir: 'V' },
    ],
  },
  {
    id: 'hard-lantern',
    difficulty: 'hard',
    letters: ['L', 'A', 'N', 'T', 'E', 'R', 'N'],
    rows: 11,
    cols: 11,
    words: [
      { word: 'LANTERN', row: 5, col: 4, dir: 'H' },
      { word: 'RENTAL', row: 0, col: 4, dir: 'V' },
      { word: 'ANTLER', row: 5, col: 5, dir: 'V' },
      { word: 'LEARN', row: 1, col: 6, dir: 'V' },
      { word: 'LATER', row: 2, col: 8, dir: 'V' },
      { word: 'ALERT', row: 0, col: 1, dir: 'H' },
      { word: 'ALTER', row: 7, col: 3, dir: 'H' },
      { word: 'TREAT', row: 3, col: 0, dir: 'H' },
      { word: 'ENTER', row: 4, col: 10, dir: 'V' },
    ],
  },
];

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
    const pool = WORD_CROSS_PUZZLES.filter((p) => p.difficulty === 'medium');
    const puzzle = pool[seed % pool.length];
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
