import { useState } from 'react';
import type { GameBoardProps } from '../../types/game';
import { playTapSound, triggerHaptic } from '../../utils/sound';
import { POP_IT_ROW_COLORS } from './Art';
import { countRemainingBubbles, type PopItMove, type PopItState } from './rules';

export function PopItBoard({
  state,
  viewerPlayerId,
  players,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<PopItState, PopItMove>) {
  const canInteract = !disabled && outcome.status === 'ongoing' && !state.winnerId;
  const [selection, setSelection] = useState<{ row: number; cols: number[] } | null>(null);

  const remaining = countRemainingBubbles(state.rows);
  const isPassAndPlay = players[1]?.id === 'local-p2';
  const effectiveViewer = viewerPlayerId ?? players.find((p) => p.id !== 'bot')?.id;

  const isSelected = (r: number, c: number) =>
    selection !== null && selection.row === r && selection.cols.includes(c);

  const isContiguousSelection = (() => {
    if (!selection || selection.cols.length === 0) return false;
    const sorted = [...selection.cols].sort((a, b) => a - b);
    for (let i = 0; i < sorted.length; i++) {
      if (state.rows[selection.row][sorted[i]]) return false;
      if (i > 0 && sorted[i] !== sorted[i - 1] + 1) return false;
    }
    return true;
  })();

  const handleBubbleTap = (r: number, c: number) => {
    if (!canInteract || state.rows[r][c]) return;

    playTapSound(isSelected(r, c) ? 460 : 580);
    triggerHaptic(12);

    if (!selection || selection.row !== r) {
      setSelection({ row: r, cols: [c] });
      return;
    }

    if (selection.cols.includes(c)) {
      const next = selection.cols.filter((col) => col !== c);
      setSelection(next.length > 0 ? { row: r, cols: next } : null);
      return;
    }

    setSelection({
      row: r,
      cols: [...selection.cols, c].sort((a, b) => a - b),
    });
  };

  const handleConfirmPop = () => {
    if (!canInteract || !selection || !isContiguousSelection) return;
    const startCol = selection.cols[0];
    const endCol = selection.cols[selection.cols.length - 1];
    playTapSound(720 - (endCol - startCol) * 20);
    triggerHaptic(28);
    setSelection(null);
    onMove({ row: selection.row, startCol, endCol });
  };

  const selectedCount = selection?.cols.length ?? 0;

  let statusText = state.statusNote;
  if (outcome.status === 'won') {
    const winnerName = players.find((p) => p.id === outcome.winnerId)?.name ?? 'Winner';
    const loserId = state.lastPop?.playerId;
    const loserName = players.find((p) => p.id === loserId)?.name ?? 'Opponent';
    if (!isPassAndPlay && effectiveViewer) {
      statusText =
        outcome.winnerId === effectiveViewer
          ? 'You win! Opponent popped the last bubble.'
          : 'You popped the last bubble — you lose!';
    } else {
      statusText = `${winnerName} wins! ${loserName} popped the last bubble.`;
    }
  }

  return (
    <div className="space-y-3">
      {/* Status bar */}
      <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-[11px] font-medium text-slate-700 text-center max-w-[360px] mx-auto truncate">
        {statusText}
      </div>

      {/* Tactile Rainbow Silicone Pop-It Board */}
      <div className="w-full max-w-[360px] mx-auto rounded-[2rem] p-3 bg-white border-2 border-slate-200 shadow-md space-y-2">
        {state.rows.map((row, rIdx) => {
          const palette = POP_IT_ROW_COLORS[rIdx % POP_IT_ROW_COLORS.length];
          return (
            <div
              key={rIdx}
              className="flex items-center justify-center gap-2 sm:gap-2.5 px-2 py-2.5 rounded-2xl transition-colors"
              style={{ backgroundColor: palette.popped }}
            >
              {row.map((popped, cIdx) => {
                const selected = isSelected(rIdx, cIdx);
                const isLastPop =
                  state.lastPop &&
                  state.lastPop.row === rIdx &&
                  cIdx >= state.lastPop.startCol &&
                  cIdx <= state.lastPop.endCol;

                return (
                  <button
                    key={cIdx}
                    type="button"
                    disabled={!canInteract || popped}
                    onClick={() => handleBubbleTap(rIdx, cIdx)}
                    aria-label={`Row ${rIdx + 1} bubble ${cIdx + 1}${popped ? ' popped' : selected ? ' selected' : ''}`}
                    className={[
                      'relative w-11 h-11 sm:w-12 sm:h-12 rounded-full transition-all duration-150 focus:outline-none',
                      popped
                        ? 'cursor-default scale-95'
                        : canInteract
                        ? 'cursor-pointer active:scale-95'
                        : 'cursor-default',
                      selected
                        ? '-translate-y-2 scale-105 z-10'
                        : !popped && canInteract
                        ? 'hover:scale-105'
                        : '',
                      isLastPop && popped ? 'ring-2 ring-slate-500/40' : '',
                    ].join(' ')}
                    style={
                      popped
                        ? {
                            backgroundColor: palette.light,
                            boxShadow:
                              'inset 0 4px 8px rgba(15,23,42,0.28), inset 0 -2px 4px rgba(255,255,255,0.45)',
                            opacity: 0.65,
                          }
                        : selected
                        ? {
                            background: `radial-gradient(circle at 35% 30%, ${palette.light} 0%, ${palette.bg} 55%, ${palette.dark} 100%)`,
                            boxShadow: `0 8px 0 ${palette.dark}, 0 14px 18px rgba(15,23,42,0.28)`,
                          }
                        : {
                            background: `radial-gradient(circle at 35% 30%, ${palette.light} 0%, ${palette.bg} 55%, ${palette.dark} 100%)`,
                            boxShadow: `0 4px 0 ${palette.dark}, 0 6px 10px rgba(15,23,42,0.18)`,
                          }
                    }
                  >
                    {!popped && (
                      <span className="absolute top-1.5 left-2.5 w-3.5 h-2 rounded-full bg-white/45 -rotate-25 pointer-events-none" />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Action bar */}
      <div className="max-w-[360px] mx-auto flex flex-col items-center gap-1.5">
        {selection ? (
          <>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setSelection(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-colors"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleConfirmPop}
                disabled={!canInteract || !isContiguousSelection}
                className="px-5 py-2 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:opacity-45 text-white text-xs font-bold shadow-sm transition-colors"
              >
                Pop {selectedCount} bubble{selectedCount > 1 ? 's' : ''}
                {isContiguousSelection && selectedCount === remaining ? ' (Lose)' : ''}
              </button>
            </div>
            {!isContiguousSelection && (
              <span className="text-[11px] font-medium text-rose-600">
                Select connected bubbles in the row
              </span>
            )}
          </>
        ) : (
          <div className="w-full text-center text-xs font-medium text-slate-500 py-2">
            {canInteract
              ? 'Tap bubbles in one row to select them, then press Pop.'
              : state.winnerId
              ? 'Match finished'
              : 'Waiting for opponent...'}
          </div>
        )}
      </div>
    </div>
  );
}
