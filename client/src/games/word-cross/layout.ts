export interface WordPlacement {
  word: string;
  row: number;
  col: number;
  dir: 'H' | 'V';
}

function createRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function key(r: number, c: number): string {
  return `${r},${c}`;
}

function canPlace(
  grid: Map<string, string>,
  word: string,
  row: number,
  col: number,
  dir: 'H' | 'V'
): { valid: boolean; intersections: number } {
  const dr = dir === 'V' ? 1 : 0;
  const dc = dir === 'H' ? 1 : 0;

  // Cell immediately before start and after end must be empty
  if (grid.has(key(row - dr, col - dc))) return { valid: false, intersections: 0 };
  if (grid.has(key(row + dr * word.length, col + dc * word.length))) {
    return { valid: false, intersections: 0 };
  }

  let intersections = 0;

  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i;
    const c = col + dc * i;
    const existing = grid.get(key(r, c));

    if (existing !== undefined) {
      if (existing !== word[i]) {
        return { valid: false, intersections: 0 };
      }
      intersections++;
    } else {
      // Non-intersecting cell: perpendicular neighbors must be empty so parallel words don't touch
      const pr = dir === 'H' ? 1 : 0;
      const pc = dir === 'V' ? 1 : 0;
      if (grid.has(key(r + pr, c + pc)) || grid.has(key(r - pr, c - pc))) {
        return { valid: false, intersections: 0 };
      }
    }
  }

  return { valid: intersections > 0, intersections };
}

function placeWord(
  grid: Map<string, string>,
  word: string,
  row: number,
  col: number,
  dir: 'H' | 'V'
): void {
  const dr = dir === 'V' ? 1 : 0;
  const dc = dir === 'H' ? 1 : 0;
  for (let i = 0; i < word.length; i++) {
    grid.set(key(row + dr * i, col + dc * i), word[i]);
  }
}

function tryGenerateLayout(
  rawWords: string[],
  seed: number
): { rows: number; cols: number; words: WordPlacement[] } {
  const rng = createRng(seed);
  const words = rawWords.map((w) => w.toUpperCase());
  for (let i = words.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [words[i], words[j]] = [words[j], words[i]];
  }
  words.sort((a, b) => b.length - a.length);

  if (words.length === 0) {
    return { rows: 1, cols: 1, words: [] };
  }

  const grid = new Map<string, string>();
  const placements: WordPlacement[] = [];

  // Place longest word horizontally at (0, 0)
  placeWord(grid, words[0], 0, 0, 'H');
  placements.push({ word: words[0], row: 0, col: 0, dir: 'H' });

  let minR = 0;
  let maxR = 0;
  let minC = 0;
  let maxC = words[0].length - 1;

  const remaining = words.slice(1);
  // Multiple passes in case a word couldn't intersect yet on an earlier pass
  for (let pass = 0; pass < 3 && remaining.length > 0; pass++) {
    for (let idx = 0; idx < remaining.length; ) {
      const word = remaining[idx];
      let best: {
        row: number;
        col: number;
        dir: 'H' | 'V';
        score: number;
      } | null = null;

      for (const [cellKey, ch] of grid.entries()) {
        const [rStr, cStr] = cellKey.split(',');
        const gr = Number(rStr);
        const gc = Number(cStr);

        for (let i = 0; i < word.length; i++) {
          if (word[i] !== ch) continue;

          for (const dir of ['H', 'V'] as const) {
            const row = dir === 'V' ? gr - i : gr;
            const col = dir === 'H' ? gc - i : gc;
            const check = canPlace(grid, word, row, col, dir);
            if (!check.valid) continue;

            const endR = row + (dir === 'V' ? word.length - 1 : 0);
            const endC = col + (dir === 'H' ? word.length - 1 : 0);
            const nMinR = Math.min(minR, row);
            const nMaxR = Math.max(maxR, endR);
            const nMinC = Math.min(minC, col);
            const nMaxC = Math.max(maxC, endC);
            const area = (nMaxR - nMinR + 1) * (nMaxC - nMinC + 1);
            const score = area - check.intersections * 3;

            if (!best || score < best.score) {
              best = { row, col, dir, score };
            }
          }
        }
      }

      if (best) {
        placeWord(grid, word, best.row, best.col, best.dir);
        placements.push({ word, row: best.row, col: best.col, dir: best.dir });
        const endR = best.row + (best.dir === 'V' ? word.length - 1 : 0);
        const endC = best.col + (best.dir === 'H' ? word.length - 1 : 0);
        minR = Math.min(minR, best.row);
        maxR = Math.max(maxR, endR);
        minC = Math.min(minC, best.col);
        maxC = Math.max(maxC, endC);
        remaining.splice(idx, 1);
      } else {
        idx++;
      }
    }
  }

  // Normalize coordinates so top-left is (0, 0)
  const normalized = placements.map((p) => ({
    ...p,
    row: p.row - minR,
    col: p.col - minC,
  }));

  return {
    rows: maxR - minR + 1,
    cols: maxC - minC + 1,
    words: normalized,
  };
}

export function generateCrosswordLayout(
  rawWords: string[],
  baseSeed: number
): { rows: number; cols: number; words: WordPlacement[] } {
  let best = tryGenerateLayout(rawWords, baseSeed);
  if (best.words.length === rawWords.length) {
    return best;
  }

  for (let attempt = 1; attempt < 20; attempt++) {
    const layout = tryGenerateLayout(rawWords, baseSeed + attempt);
    if (layout.words.length === rawWords.length) {
      return layout;
    }
    if (layout.words.length > best.words.length) {
      best = layout;
    }
  }

  return best;
}
