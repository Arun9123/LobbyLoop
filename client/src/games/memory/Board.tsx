import { useEffect } from 'react';
import type { GameBoardProps } from '../../types/game';
import { playTapSound, triggerHaptic } from '../../utils/sound';
import { MEMORY_SYMBOLS, MemoryIconSvg } from './Art';
import type { MemoryMove, MemoryState } from './rules';

/** 22 cards arranged cleanly in centered rows: 3 - 4 - 4 - 4 - 4 - 3 */
const ROW_RANGES: ReadonlyArray<ReadonlyArray<number>> = [
  [0, 1, 2],
  [3, 4, 5, 6],
  [7, 8, 9, 10],
  [11, 12, 13, 14],
  [15, 16, 17, 18],
  [19, 20, 21],
];

export function MemoryBoard({
  state,
  currentPlayerId,
  viewerPlayerId,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<MemoryState, MemoryMove>) {
  const isViewerTurn = !viewerPlayerId || viewerPlayerId === currentPlayerId;
  const canFlip =
    !disabled &&
    outcome.status === 'ongoing' &&
    !state.winnerId &&
    !state.isDraw &&
    !state.mismatchPair;

  // Auto-resolve mismatched pair after players get a clear look at both cards
  useEffect(() => {
    if (!state.mismatchPair || outcome.status !== 'ongoing') return;
    if (!isViewerTurn) return;
    const timer = window.setTimeout(() => {
      onMove({ type: 'resolve' });
    }, 1050);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.mismatchPair, isViewerTurn, outcome.status]);

  const isRevealed = (idx: number) =>
    state.matchedBy[idx] !== null ||
    state.firstPick === idx ||
    (state.mismatchPair !== null && (state.mismatchPair[0] === idx || state.mismatchPair[1] === idx));

  const handleFlip = (idx: number) => {
    if (state.mismatchPair && !disabled) {
      onMove({ type: 'resolve' });
      return;
    }
    if (!canFlip || isRevealed(idx)) return;
    playTapSound(520);
    triggerHaptic(14);
    onMove({ type: 'flip', index: idx });
  };

  const renderCard = (idx: number) => {
    const sym = state.deck[idx];
    if (sym === undefined) return null;
    const owner = state.matchedBy[idx];
    const revealed = isRevealed(idx);
    const isMismatch =
      state.mismatchPair !== null &&
      (state.mismatchPair[0] === idx || state.mismatchPair[1] === idx);
    const isLastMatch =
      state.lastMatch !== null &&
      (state.lastMatch[0] === idx || state.lastMatch[1] === idx);
    const ownerIsBlue = owner ? state.colors[owner] === 'blue' : false;
    const isHiddenSymbol = sym < 0;
    const meta = isHiddenSymbol ? undefined : MEMORY_SYMBOLS[sym % MEMORY_SYMBOLS.length];

    return (
      <button
        key={idx}
        type="button"
        disabled={disabled || owner !== null || state.firstPick === idx}
        onClick={() => handleFlip(idx)}
        aria-label={revealed && meta ? meta.name : `Hidden card ${idx + 1}`}
        className="memory-perspective relative w-[68px] h-[68px] sm:w-[74px] sm:h-[74px] shrink-0 focus:outline-none select-none cursor-pointer disabled:cursor-default"
      >
        <div
          className={[
            'memory-card-inner relative w-full h-full',
            revealed && !isHiddenSymbol ? 'is-flipped' : '',
          ].join(' ')}
        >
          {/* Back face (hidden '?') */}
          <div className="memory-card-face absolute inset-0 rounded-2xl border-2 bg-gradient-to-br from-indigo-500 to-indigo-600 border-indigo-700 shadow-sm flex items-center justify-center hover:brightness-105 active:scale-95 transition-transform">
            <span className="text-white/90 font-black text-xl drop-shadow-xs">?</span>
          </div>

          {/* Front face (revealed icon) */}
          <div
            className={[
              'memory-card-face memory-card-front absolute inset-0 rounded-2xl border-2 shadow-xs flex items-center justify-center',
              isMismatch ? 'ring-2 ring-rose-400 border-rose-400' : '',
              isLastMatch ? 'ring-2 ring-emerald-400' : '',
              owner ? (ownerIsBlue ? 'border-indigo-400' : 'border-rose-400') : 'border-slate-200',
            ].join(' ')}
            style={{ backgroundColor: meta?.bg ?? '#f8fafc' }}
          >
            {!isHiddenSymbol && (
              <div className="w-[62%] h-[62%]">
                <MemoryIconSvg symbolId={sym} />
              </div>
            )}
            {owner && (
              <span
                className={[
                  'absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full border border-white shadow-xs',
                  ownerIsBlue ? 'bg-indigo-600' : 'bg-rose-500',
                ].join(' ')}
              />
            )}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-2.5">
      {/* Status */}
      <div className="px-3 py-1 rounded-xl bg-slate-100 text-[11px] font-medium text-slate-700 text-center max-w-[340px] mx-auto truncate">
        {state.statusNote}
      </div>

      {/* Centered 3-4-4-4-4-3 Card Layout (11 pairs) */}
      <div className="w-full max-w-[340px] sm:max-w-[360px] mx-auto p-2.5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-2">
        {ROW_RANGES.map((row, rIdx) => (
          <div key={rIdx} className="flex items-center justify-center gap-2">
            {row.map(renderCard)}
          </div>
        ))}
      </div>

      {/* Hint */}
      <div className="text-center text-[11px] font-medium text-slate-500">
        {state.mismatchPair
          ? 'Memorize both cards...'
          : canFlip
          ? 'Find matching pairs — matched pairs grant a bonus turn!'
          : state.winnerId || state.isDraw
          ? 'Round complete'
          : 'Opponent is flipping...'}
      </div>
    </div>
  );
}
