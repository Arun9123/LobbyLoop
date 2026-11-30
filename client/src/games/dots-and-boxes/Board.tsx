import type { GameBoardProps } from '../../types/game';
import { BOX_SIZE, type DotsAndBoxesMove, type DotsAndBoxesState } from './rules';

export function DotsAndBoxesBoard({
  state,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<DotsAndBoxesState, DotsAndBoxesMove>) {
  const canPlay = !disabled && outcome.status === 'ongoing';
  const gridSize = BOX_SIZE * 2 + 1;

  const getEdgeClass = (owner: string | null, isLast: boolean) => {
    if (!owner) {
      return canPlay
        ? 'bg-slate-200/85 group-hover:bg-indigo-300'
        : 'bg-slate-100';
    }
    if (isLast) {
      const color = state.colors[owner];
      return color === 'indigo' ? 'bg-indigo-500' : 'bg-rose-500';
    }
    return 'bg-slate-700';
  };

  return (
    <div className="w-full max-w-[340px] mx-auto select-none">
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5">
        <div
          className="grid items-center justify-items-center"
          style={{
            gridTemplateColumns: `repeat(${BOX_SIZE}, 14px 1fr) 14px`,
            gridTemplateRows: `repeat(${BOX_SIZE}, 14px 1fr) 14px`,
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

              // 2. Horizontal Edge (overlaps slightly behind dots for seamless join)
              if (isDotRow && !isDotCol) {
                const r = gr / 2;
                const c = (gc - 1) / 2;
                const owner = state.hEdges[r][c];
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
                    className="w-[calc(100%+8px)] -mx-1 h-7 flex items-center justify-center group focus:outline-none"
                  >
                    <span
                      className={[
                        'w-full h-2 transition-colors duration-150',
                        getEdgeClass(owner, isLast),
                      ].join(' ')}
                    />
                  </button>
                );
              }

              // 3. Vertical Edge (overlaps slightly behind dots for seamless join)
              if (!isDotRow && isDotCol) {
                const r = (gr - 1) / 2;
                const c = gc / 2;
                const owner = state.vEdges[r][c];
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
                    className="h-[calc(100%+8px)] -my-1 w-7 flex items-center justify-center group focus:outline-none"
                  >
                    <span
                      className={[
                        'h-full w-2 transition-colors duration-150',
                        getEdgeClass(owner, isLast),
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
                    'w-full h-11 sm:h-12 transition-colors duration-200',
                    boxColor === 'indigo'
                      ? 'bg-indigo-500 animate-pop-in'
                      : boxColor === 'rose'
                      ? 'bg-rose-500 animate-pop-in'
                      : 'bg-transparent',
                  ].join(' ')}
                />
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
