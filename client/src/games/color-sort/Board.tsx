import { useState } from 'react';
import { Plus, RotateCcw, Undo2 } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import { playTapSound, triggerHaptic } from '../../utils/sound';
import {
  canPour,
  isTubeSolved,
  TUBE_CAPACITY,
  type ColorSortMove,
  type ColorSortState,
  type SortColor,
} from './rules';

const BALL_STYLES: Record<SortColor, { base: string; light: string; dark: string }> = {
  rose: { base: '#f43f5e', light: '#fda4af', dark: '#be123c' },
  sky: { base: '#0ea5e9', light: '#7dd3fc', dark: '#0369a1' },
  amber: { base: '#f59e0b', light: '#fde68a', dark: '#b45309' },
  emerald: { base: '#10b981', light: '#a7f3d0', dark: '#047857' },
  violet: { base: '#8b5cf6', light: '#ddd6fe', dark: '#6d28d9' },
  orange: { base: '#f97316', light: '#fed7aa', dark: '#c2410c' },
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

  const handleTubeClick = (idx: number) => {
    if (disabled || outcome.status !== 'ongoing') return;

    if (selectedTube === null) {
      if (board.tubes[idx].length > 0 && !isTubeSolved(board.tubes[idx])) {
        playTapSound(520);
        triggerHaptic(12);
        setSelectedTube(idx);
      }
      return;
    }

    if (selectedTube === idx) {
      playTapSound(440);
      setSelectedTube(null);
      return;
    }

    if (canPour(board.tubes, selectedTube, idx)) {
      playTapSound(640);
      triggerHaptic(16);
      onMove({ type: 'pour', from: selectedTube, to: idx });
      setSelectedTube(null);
      return;
    }

    if (board.tubes[idx].length > 0 && !isTubeSolved(board.tubes[idx])) {
      playTapSound(520);
      triggerHaptic(12);
      setSelectedTube(idx);
    } else {
      setSelectedTube(null);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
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
            aria-label="Restart"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm px-3.5 sm:px-5 pt-7 pb-4">
        <div className="flex flex-wrap items-end justify-center gap-x-3 gap-y-7 sm:gap-x-4 sm:gap-y-8">
          {board.tubes.map((tube, idx) => {
            const isSelected = selectedTube === idx;
            const isSolved = isTubeSolved(tube);
            const isValidTarget =
              selectedTube !== null && canPour(board.tubes, selectedTube, idx);
            const topColor = tube[tube.length - 1];

            // Count contiguous top balls of the same color so selecting lifts them together
            let topGroupStart = tube.length;
            if (isSelected && topColor) {
              while (topGroupStart > 0 && tube[topGroupStart - 1] === topColor) {
                topGroupStart--;
              }
            }

            return (
              <button
                key={`tube-${idx}`}
                type="button"
                onClick={() => handleTubeClick(idx)}
                disabled={disabled || outcome.status !== 'ongoing'}
                aria-label={`Tube ${idx + 1} with ${tube.length} balls`}
                className={[
                  'relative flex flex-col justify-end items-center w-12 sm:w-14 h-36 sm:h-40 px-1 pb-1 pt-2 rounded-b-[24px] rounded-t-xl border-2 transition-colors focus:outline-none',
                  isSelected
                    ? 'border-indigo-500 ring-4 ring-indigo-500/15 bg-indigo-50/40 shadow-sm'
                    : isValidTarget
                    ? 'border-emerald-500 ring-2 ring-emerald-400/30 bg-emerald-50/30'
                    : isSolved
                    ? 'border-emerald-400 bg-emerald-50/20'
                    : 'border-slate-300 bg-slate-50/70 hover:border-slate-400',
                ].join(' ')}
              >
                {isSolved ? (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-20">
                    <div className="w-9 h-2 rounded-t-md bg-amber-600 border-x-2 border-t-2 border-amber-800 shadow-xs" />
                    <div className="w-10 h-2.5 rounded-sm bg-amber-700 border-2 border-amber-900 shadow-sm" />
                  </div>
                ) : (
                  <div className="absolute -top-1.5 inset-x-[-3px] h-2 rounded-full border-2 border-inherit bg-white/85 pointer-events-none z-10" />
                )}

                <div className="flex flex-col-reverse items-center justify-start gap-1 w-full h-full">
                  {Array.from({ length: TUBE_CAPACITY }, (_, slotIdx) => {
                    const color = tube[slotIdx];
                    if (!color) {
                      return <div key={slotIdx} className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />;
                    }
                    const style = BALL_STYLES[color];
                    const isLifted = isSelected && slotIdx >= topGroupStart;
                    return (
                      <div
                        key={slotIdx}
                        style={{
                          background: `radial-gradient(circle at 34% 30%, ${style.light} 0%, ${style.base} 55%, ${style.dark} 100%)`,
                          boxShadow: isLifted
                            ? `0 6px 10px rgba(15,23,42,0.22)`
                            : `inset 0 -2px 4px rgba(15,23,42,0.2)`,
                        }}
                        className={[
                          'w-8 h-8 sm:w-9 sm:h-9 rounded-full shrink-0 relative transition-transform duration-150',
                          isLifted ? '-translate-y-7 z-20' : '',
                        ].join(' ')}
                      >
                        <span className="absolute top-1.5 left-2 w-2.5 h-1.5 rounded-full bg-white/55 -rotate-25 pointer-events-none" />
                      </div>
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-center text-slate-500 mt-4">
          {selectedTube !== null
            ? 'Tap a matching or empty tube to move the balls.'
            : 'Tap a tube to pick up its top ball color, then tap another tube to place it.'}
        </p>
      </div>
    </div>
  );
}
