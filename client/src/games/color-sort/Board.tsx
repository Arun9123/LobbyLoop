import { useState } from 'react';
import { Check, Plus, RotateCcw, Undo2 } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import {
  canPour,
  COLOR_COUNT,
  isTubeSolved,
  TUBE_CAPACITY,
  type ColorSortMove,
  type ColorSortState,
  type SortColor,
} from './rules';

const LIQUID_STYLES: Record<SortColor, { bg: string; highlight: string }> = {
  rose: { bg: '#f43f5e', highlight: '#fda4af' },
  sky: { bg: '#0ea5e9', highlight: '#7dd3fc' },
  amber: { bg: '#f59e0b', highlight: '#fcd34d' },
  emerald: { bg: '#10b981', highlight: '#6ee7b7' },
  violet: { bg: '#8b5cf6', highlight: '#c4b5fd' },
  orange: { bg: '#f97316', highlight: '#fdba74' },
};

export function ColorSortBoard({
  state,
  currentPlayerId,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<ColorSortState, ColorSortMove>) {
  const [selectedTube, setSelectedTube] = useState<number | null>(null);
  const board = state.boards[currentPlayerId] ?? state.boards[state.playerIds[0]];
  if (!board) return null;

  const solvedCount = board.tubes.filter(isTubeSolved).length;

  const handleTubeClick = (idx: number) => {
    if (disabled || outcome.status !== 'ongoing') return;

    if (selectedTube === null) {
      if (board.tubes[idx].length > 0 && !isTubeSolved(board.tubes[idx])) {
        setSelectedTube(idx);
      }
      return;
    }

    if (selectedTube === idx) {
      setSelectedTube(null);
      return;
    }

    if (canPour(board.tubes, selectedTube, idx)) {
      onMove({ type: 'pour', from: selectedTube, to: idx });
      setSelectedTube(null);
      return;
    }

    if (board.tubes[idx].length > 0 && !isTubeSolved(board.tubes[idx])) {
      setSelectedTube(idx);
    } else {
      setSelectedTube(null);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800">
            Sorted: {solvedCount}/{COLOR_COUNT}
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700">
            Moves: {board.moves}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || board.history.length === 0 || outcome.status !== 'ongoing'}
            onClick={() => {
              setSelectedTube(null);
              onMove({ type: 'undo' });
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
          <button
            type="button"
            disabled={disabled || board.extraTubeUsed || outcome.status !== 'ongoing'}
            onClick={() => {
              setSelectedTube(null);
              onMove({ type: 'add_tube' });
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-40 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Tube
          </button>
          <button
            type="button"
            disabled={disabled || board.moves === 0 || outcome.status !== 'ongoing'}
            onClick={() => {
              setSelectedTube(null);
              onMove({ type: 'restart' });
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-center gap-3.5 sm:gap-4 py-2">
          {board.tubes.map((tube, idx) => {
            const isSelected = selectedTube === idx;
            const isSolved = isTubeSolved(tube);
            const isValidTarget =
              selectedTube !== null && canPour(board.tubes, selectedTube, idx);

            return (
              <button
                key={`tube-${idx}`}
                type="button"
                onClick={() => handleTubeClick(idx)}
                disabled={disabled || outcome.status !== 'ongoing'}
                aria-label={`Tube ${idx + 1} with ${tube.length} layers`}
                className={[
                  'relative flex flex-col justify-end w-14 sm:w-16 h-40 sm:h-44 p-1.5 rounded-b-[26px] rounded-t-xl border-2 transition-all duration-150 focus:outline-none',
                  isSelected
                    ? '-translate-y-3 border-indigo-600 ring-4 ring-indigo-500/20 bg-indigo-50/40 shadow-md'
                    : isValidTarget
                    ? 'border-emerald-500 ring-2 ring-emerald-400/30 bg-emerald-50/30'
                    : isSolved
                    ? 'border-emerald-400 bg-emerald-50/20'
                    : 'border-slate-300 bg-slate-50/70 hover:border-slate-400',
                ].join(' ')}
              >
                {/* Glass rim */}
                <div className="absolute -top-1.5 inset-x-[-3px] h-2 rounded-full border-2 border-inherit bg-white/80 pointer-events-none" />

                {isSolved && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                    <Check className="w-3 h-3" strokeWidth={3} />
                  </span>
                )}

                <div className="flex flex-col-reverse gap-1 w-full h-full justify-start pt-2">
                  {Array.from({ length: TUBE_CAPACITY }, (_, slotIdx) => {
                    const color = tube[slotIdx];
                    if (!color) {
                      return <div key={slotIdx} className="w-full flex-1" />;
                    }
                    const style = LIQUID_STYLES[color];
                    return (
                      <div
                        key={slotIdx}
                        style={{ backgroundColor: style.bg }}
                        className={[
                          'w-full flex-1 relative overflow-hidden transition-all duration-150',
                          slotIdx === 0 ? 'rounded-b-[18px] rounded-t-sm' : 'rounded-sm',
                        ].join(' ')}
                      >
                        <div
                          style={{ backgroundColor: style.highlight }}
                          className="absolute inset-x-1 top-0.5 h-1 rounded-full opacity-55"
                        />
                      </div>
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-center text-slate-500 mt-3">
          {selectedTube !== null
            ? 'Tap a matching or empty tube to pour.'
            : 'Tap a tube to pick up its top color, then tap another tube to pour.'}
        </p>
      </div>
    </div>
  );
}
