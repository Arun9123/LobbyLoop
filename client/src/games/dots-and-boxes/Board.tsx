import type { GameBoardProps } from '../../types/game';
import { BOX_SIZE, type DotsAndBoxesMove, type DotsAndBoxesState } from './rules';

export function DotsAndBoxesBoard({
  state,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<DotsAndBoxesState, DotsAndBoxesMove>) {
  const canPlay = !disabled && outcome.status === 'ongoing';

  // 7x7 CSS grid: even indices = dots/edges, odd indices = boxes
  // Actually: rows & cols 0..6 (BOX_SIZE * 2 + 1)
  const gridSize = BOX_SIZE * 2 + 1;

  return (
    <div className="w-full max-w-[340px] mx-auto select-none">
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5">
        <div
          className="grid items-center justify-items-center"
          style={{
            gridTemplateColumns: `repeat(${BOX_SIZE}, 16px 1fr) 16px`,
            gridTemplateRows: `repeat(${BOX_SIZE}, 16px 1fr) 16px`,
          }}
        >
          {Array.from({ length: gridSize }).map((_, gr) =>
            Array.from({ length: gridSize }).map((__, gc) => {
              const isDotRow = gr % 2 === 0;
              const isDotCol = gc % 2 === 0;

              // 1. Dot
              if (isDotRow && isDotCol) {
                return (
                  <div
                    key={`${gr}-${gc}`}
                    className="w-3.5 h-3.5 rounded-full bg-slate-900 z-10"
                  />
                );
              }

              // 2. Horizontal Edge
              if (isDotRow && !isDotCol) {
                const r = gr / 2;
                const c = (gc - 1) / 2;
                const owner = state.hEdges[r][c];
                const color = owner ? state.colors[owner] : null;
                const isLast =
                  state.lastMove?.type === 'h' &&
                  state.lastMove.r === r &&
                  state.lastMove.c === c;

                return (
                  <button
                    key={`${gr}-${gc}`}
                    type="button"
                    disabled={!canPlay || owner !== null}
                    onClick={() => onMove({ type: 'h', r, c })}
                    aria-label={`Horizontal edge ${r},${c}`}
                    className="w-full h-7 flex items-center justify-center group focus:outline-none"
                  >
                    <span
                      className={[
                        'w-full h-2 rounded-full transition-all duration-150',
                        color === 'indigo'
                          ? 'bg-indigo-600'
                          : color === 'rose'
                          ? 'bg-rose-500'
                          : canPlay
                          ? 'bg-slate-200 group-hover:bg-indigo-300'
                          : 'bg-slate-100',
                        isLast ? 'ring-2 ring-offset-1 ring-slate-400' : '',
                      ].join(' ')}
                    />
                  </button>
                );
              }

              // 3. Vertical Edge
              if (!isDotRow && isDotCol) {
                const r = (gr - 1) / 2;
                const c = gc / 2;
                const owner = state.vEdges[r][c];
                const color = owner ? state.colors[owner] : null;
                const isLast =
                  state.lastMove?.type === 'v' &&
                  state.lastMove.r === r &&
                  state.lastMove.c === c;

                return (
                  <button
                    key={`${gr}-${gc}`}
                    type="button"
                    disabled={!canPlay || owner !== null}
                    onClick={() => onMove({ type: 'v', r, c })}
                    aria-label={`Vertical edge ${r},${c}`}
                    className="h-10 sm:h-12 w-6 flex items-center justify-center group focus:outline-none"
                  >
                    <span
                      className={[
                        'h-full w-2 rounded-full transition-all duration-150',
                        color === 'indigo'
                          ? 'bg-indigo-600'
                          : color === 'rose'
                          ? 'bg-rose-500'
                          : canPlay
                          ? 'bg-slate-200 group-hover:bg-indigo-300'
                          : 'bg-slate-100',
                        isLast ? 'ring-2 ring-offset-1 ring-slate-400' : '',
                      ].join(' ')}
                    />
                  </button>
                );
              }

              // 4. Box
              const br = (gr - 1) / 2;
              const bc = (gc - 1) / 2;
              const boxOwner = state.boxes[br][bc];
              const boxColor = boxOwner ? state.colors[boxOwner] : null;

              return (
                <div
                  key={`${gr}-${gc}`}
                  className={[
                    'w-full h-10 sm:h-12 rounded-lg transition-all duration-200 flex items-center justify-center',
                    boxColor === 'indigo'
                      ? 'bg-indigo-100/90 animate-pop-in'
                      : boxColor === 'rose'
                      ? 'bg-rose-100/90 animate-pop-in'
                      : 'bg-transparent',
                  ].join(' ')}
                >
                  {boxColor && (
                    <span
                      className={[
                        'w-3 h-3 rounded-full',
                        boxColor === 'indigo' ? 'bg-indigo-500' : 'bg-rose-500',
                      ].join(' ')}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
