import type { GameBoardProps } from '../../types/game';
import { playTapSound, triggerHaptic } from '../../utils/sound';
import { OrbClusterSvg } from './Art';
import { GRID_SIZE, type ColorWarsMove, type ColorWarsState } from './rules';

export function ColorWarsBoard({
  state,
  currentPlayerId,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<ColorWarsState, ColorWarsMove>) {
  const canInteract = !disabled && outcome.status === 'ongoing' && !state.winnerId;
  const isFirstMove = (state.moveCounts[currentPlayerId] ?? 0) === 0;
  const activeColor = state.colors[currentPlayerId] ?? 'blue';

  const handleTap = (idx: number) => {
    if (!canInteract) return;
    const cell = state.cells[idx];
    const legal = isFirstMove ? cell.owner === null : cell.owner === currentPlayerId;
    if (!legal) return;
    const willExplode = !isFirstMove && cell.dots === 3;
    playTapSound(willExplode ? 340 : 580);
    triggerHaptic(willExplode ? 40 : 16);
    onMove({ index: idx });
  };

  return (
    <div className="space-y-3">
      {/* Status */}
      <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-[11px] font-medium text-slate-700 text-center max-w-[360px] mx-auto truncate">
        {state.statusNote}
      </div>

      {/* 5x5 Arena */}
      <div
        className={[
          'w-full max-w-[360px] mx-auto p-2.5 rounded-3xl border-2 shadow-sm transition-colors',
          activeColor === 'blue' ? 'bg-indigo-50/60 border-indigo-200' : 'bg-rose-50/60 border-rose-200',
        ].join(' ')}
      >
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}
        >
          {state.cells.map((cell, idx) => {
            const isLegal =
              canInteract && (isFirstMove ? cell.owner === null : cell.owner === currentPlayerId);
            const team = cell.owner ? state.colors[cell.owner] : null;
            const isLast = state.lastIndex === idx;
            const wasChanged = state.lastChanged.includes(idx);

            return (
              <button
                key={idx}
                type="button"
                disabled={!isLegal}
                onClick={() => handleTap(idx)}
                aria-label={`Cell ${idx + 1}${cell.owner ? ` with ${cell.dots} dots` : ' empty'}`}
                className={[
                  'relative aspect-square rounded-2xl border flex items-center justify-center transition-all duration-150 focus:outline-none',
                  team === 'blue'
                    ? 'bg-indigo-100/75 border-indigo-300'
                    : team === 'red'
                    ? 'bg-rose-100/75 border-rose-300'
                    : 'bg-white border-slate-200',
                  isLegal ? 'cursor-pointer hover:scale-[1.04] active:scale-95' : 'cursor-default',
                  isLast ? 'ring-2 ring-slate-900' : wasChanged ? 'ring-1 ring-amber-400' : '',
                ].join(' ')}
              >
                {team && cell.dots > 0 && (
                  <div
                    className={[
                      'w-[80%] h-[80%] flex items-center justify-center transition-transform',
                      cell.dots === 3 ? 'animate-pulse' : '',
                    ].join(' ')}
                  >
                    <OrbClusterSvg color={team} dots={cell.dots} size={46} />
                  </div>
                )}
                {!team && isFirstMove && canInteract && (
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-200 pointer-events-none" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Hint */}
      <div className="text-center text-xs font-medium text-slate-500">
        {state.winnerId
          ? 'Match finished'
          : isFirstMove && canInteract
          ? 'Opening turn: place a 3-dot orb anywhere empty!'
          : canInteract
          ? 'Tap your orb to add +1 · 4 dots explodes & captures neighbors!'
          : 'Waiting for opponent...'}
      </div>
    </div>
  );
}
