import { Dices, Star } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import {
  getMovableTokens,
  SAFE_GLOBAL_TILES,
  toGlobalTrackIndex,
  type LudoColor,
  type LudoMove,
  type LudoState,
} from './rules';

// 52 outer track coordinates (r, c) on a 15x15 grid
const TRACK_COORDS: ReadonlyArray<[number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];

const HOME_STRETCH_COORDS: Record<LudoColor, ReadonlyArray<[number, number]>> = {
  blue: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  red: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
};

const BASE_TOKEN_COORDS: Record<LudoColor, ReadonlyArray<[number, number]>> = {
  blue: [[2, 2], [2, 3], [3, 2], [3, 3]],
  red: [[11, 11], [11, 12], [12, 11], [12, 12]],
};

const COLOR_BG: Record<LudoColor, string> = {
  blue: 'bg-indigo-600',
  red: 'bg-rose-500',
};

const COLOR_LIGHT: Record<LudoColor, string> = {
  blue: 'bg-indigo-100',
  red: 'bg-rose-100',
};

export function LudoBoard({
  state,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<LudoState, LudoMove>) {
  const canAct = !disabled && outcome.status === 'ongoing';
  const activeId = state.currentPlayerId;
  const movable =
    state.phase === 'move' && state.dice !== null
      ? getMovableTokens(state.tokens[activeId], state.dice)
      : [];

  // Map (r,c) -> list of tokens on that cell
  const cellTokens = new Map<string, Array<{ pid: string; color: LudoColor; idx: number }>>();
  for (const pid of state.players) {
    const color = state.colors[pid];
    state.tokens[pid].forEach((pos, idx) => {
      let coord: [number, number] | undefined;
      if (pos === -1) {
        coord = BASE_TOKEN_COORDS[color][idx];
      } else if (pos <= 50) {
        const gIdx = toGlobalTrackIndex(color, pos);
        if (gIdx !== null) coord = TRACK_COORDS[gIdx];
      } else if (pos <= 55) {
        coord = HOME_STRETCH_COORDS[color][pos - 51];
      } else {
        coord = [7, 7];
      }
      if (coord) {
        const key = `${coord[0]},${coord[1]}`;
        const list = cellTokens.get(key) ?? [];
        list.push({ pid, color, idx });
        cellTokens.set(key, list);
      }
    });
  }

  return (
    <div className="w-full max-w-[380px] mx-auto space-y-3 select-none">
      {/* 15x15 Ludo Board */}
      <div className="bg-white p-2 rounded-3xl border border-slate-200/80 shadow-sm">
        <div className="grid grid-cols-15 gap-[1px] bg-slate-200 rounded-xl overflow-hidden" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>
          {Array.from({ length: 15 }).map((_, r) =>
            Array.from({ length: 15 }).map((__, c) => {
              const key = `${r},${c}`;
              const tokensHere = cellTokens.get(key) ?? [];

              // Base quadrants (Blue top-left, Red bottom-right, other two blank)
              let bg = 'bg-white';
              if (r < 6 && c < 6) bg = COLOR_LIGHT.blue;
              else if (r < 6 && c > 8) bg = 'bg-slate-100';
              else if (r > 8 && c > 8) bg = COLOR_LIGHT.red;
              else if (r > 8 && c < 6) bg = 'bg-slate-100';
              else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) bg = 'bg-slate-900';
              else if (r === 7 && c >= 1 && c <= 5) bg = COLOR_LIGHT.blue;
              else if (r === 7 && c >= 9 && c <= 13) bg = COLOR_LIGHT.red;

              const trackIdx = TRACK_COORDS.findIndex(([tr, tc]) => tr === r && tc === c);
              const isSafe = trackIdx !== -1 && SAFE_GLOBAL_TILES.has(trackIdx);

              return (
                <div
                  key={key}
                  className={`relative aspect-square flex items-center justify-center ${bg}`}
                >
                  {isSafe && tokensHere.length === 0 && (
                    <Star className="w-2.5 h-2.5 text-slate-400" />
                  )}

                  {tokensHere.map((t) => {
                    const isMovable =
                      canAct &&
                      state.phase === 'move' &&
                      t.pid === activeId &&
                      movable.includes(t.idx);

                    return (
                      <button
                        key={`${t.pid}-${t.idx}`}
                        type="button"
                        disabled={!isMovable}
                        onClick={() => onMove({ type: 'move', tokenIndex: t.idx })}
                        aria-label={`Token ${t.idx + 1}`}
                        className={[
                          'w-[78%] h-[78%] rounded-full border-2 border-white shadow-sm transition-transform',
                          COLOR_BG[t.color],
                          isMovable
                            ? 'ring-2 ring-slate-900 scale-110 animate-pulse cursor-pointer z-20'
                            : 'cursor-default z-10',
                        ].join(' ')}
                      />
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Dice & Status Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3 flex items-center justify-between gap-3 shadow-xs">
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-900 truncate">{state.lastAction}</div>
          <div className="text-[11px] text-slate-500">
            {state.phase === 'roll' ? 'Tap Roll Dice' : 'Tap a pulsing token to move'}
          </div>
        </div>

        <button
          type="button"
          disabled={!canAct || state.phase !== 'roll'}
          onClick={() => onMove({ type: 'roll' })}
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-2 shrink-0 transition-colors"
        >
          <Dices className="w-4 h-4" />
          {state.dice !== null ? `Rolled: ${state.dice}` : 'Roll Dice'}
        </button>
      </div>
    </div>
  );
}
