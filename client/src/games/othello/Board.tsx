import type { GameBoardProps } from '../../types/game';
import { getFlips, SIZE, type OthelloMove, type OthelloState } from './rules';

export function OthelloBoard({
  state,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<OthelloState, OthelloMove>) {
  const activeId = state.currentPlayerId;
  const oppId = state.players[0] === activeId ? state.players[1] : state.players[0];
  const canPlay = !disabled && outcome.status === 'ongoing';

  return (
    <div className="w-full max-w-[350px] mx-auto select-none space-y-2.5">
      <div className="bg-emerald-900 p-2.5 rounded-3xl shadow-md border border-emerald-800">
        <div className="grid grid-cols-6 gap-1.5">
          {Array.from({ length: SIZE }).map((_, r) =>
            Array.from({ length: SIZE }).map((__, c) => {
              const owner = state.board[r][c];
              const color = owner ? state.colors[owner] : null;
              const isValid =
                canPlay &&
                owner === null &&
                getFlips(state.board, r, c, activeId, oppId).length > 0;
              const isLast = state.lastMove?.r === r && state.lastMove?.c === c;

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={!isValid}
                  onClick={() => onMove({ r, c })}
                  aria-label={`Row ${r + 1}, Column ${c + 1}`}
                  className={[
                    'aspect-square rounded-xl bg-emerald-700/80 flex items-center justify-center p-1 transition-colors',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80',
                    isValid ? 'hover:bg-emerald-600/90 cursor-pointer' : 'cursor-default',
                  ].join(' ')}
                >
                  {color ? (
                    <span
                      className={[
                        'w-full h-full rounded-full shadow-sm animate-pop-in',
                        color === 'dark'
                          ? 'bg-slate-900 ring-1 ring-slate-700'
                          : 'bg-emerald-300 ring-1 ring-emerald-200',
                        isLast ? 'ring-2 ring-white' : '',
                      ].join(' ')}
                    />
                  ) : isValid ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-white/35" />
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Live disc count */}
      <div className="flex items-center justify-center gap-4 text-xs font-semibold text-slate-600">
        {state.players.map((pid) => {
          const c = state.colors[pid];
          return (
            <div key={pid} className="flex items-center gap-1.5">
              <span
                className={[
                  'w-3 h-3 rounded-full',
                  c === 'dark' ? 'bg-slate-900' : 'bg-emerald-400',
                ].join(' ')}
              />
              <span>{state.scores[pid] ?? 0} discs</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
