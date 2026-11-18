import { useState } from 'react';
import type { GameBoardProps } from '../../types/game';
import { COLS, ROWS, type ConnectFourMove, type ConnectFourState } from './rules';

export function ConnectFourBoard({
  state,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<ConnectFourState, ConnectFourMove>) {
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const winningCells = outcome.status === 'won' ? outcome.winningCells ?? [] : [];

  const isWinningCell = (r: number, c: number) =>
    winningCells.some(([wr, wc]) => wr === r && wc === c);

  const activeColor = state.colors[state.currentPlayerId] ?? 'coral';

  return (
    <div className="w-full max-w-[390px] mx-auto select-none">
      {/* Column drop preview row */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2 px-3 mb-1.5 h-6">
        {Array.from({ length: COLS }).map((_, c) => {
          const colOpen = state.board[0][c] === null;
          const showPreview =
            !disabled && outcome.status === 'ongoing' && hoverCol === c && colOpen;
          return (
            <div key={c} className="flex items-center justify-center">
              {showPreview && (
                <div
                  className={[
                    'w-4 h-4 rounded-full transition-opacity duration-150 shadow-sm',
                    activeColor === 'coral' ? 'bg-rose-500' : 'bg-amber-400',
                  ].join(' ')}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Main 7x6 board */}
      <div className="bg-indigo-950 p-2.5 sm:p-3 rounded-3xl shadow-md border border-indigo-900">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {Array.from({ length: ROWS }).map((_, r) =>
            Array.from({ length: COLS }).map((__, c) => {
              const owner = state.board[r][c];
              const discColor = owner ? state.colors[owner] : null;
              const isWin = isWinningCell(r, c);
              const isLast =
                state.lastMove?.row === r && state.lastMove?.col === c;
              const colOpen = state.board[0][c] === null;
              const canClick =
                !disabled && outcome.status === 'ongoing' && colOpen;

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={!canClick}
                  onMouseEnter={() => setHoverCol(c)}
                  onMouseLeave={() => setHoverCol((prev) => (prev === c ? null : prev))}
                  onClick={() => onMove({ col: c })}
                  aria-label={`Column ${c + 1}, Row ${r + 1}${discColor ? `, ${discColor}` : ''}`}
                  className={[
                    'relative aspect-square rounded-full bg-indigo-900/90 p-0.5',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80',
                    canClick ? 'cursor-pointer' : 'cursor-default',
                  ].join(' ')}
                >
                  {discColor && (
                    <span
                      className={[
                        'block w-full h-full rounded-full shadow-inner',
                        discColor === 'coral'
                          ? 'bg-gradient-to-br from-rose-400 to-rose-600'
                          : 'bg-gradient-to-br from-amber-300 to-amber-500',
                        isLast ? 'animate-drop-in' : '',
                        isWin
                          ? 'ring-[3px] ring-white shadow-[0_0_12px_rgba(255,255,255,0.75)] scale-[1.03]'
                          : '',
                      ].join(' ')}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
