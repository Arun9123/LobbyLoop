import { useMemo, useState } from 'react';
import type { GameBoardProps } from '../../types/game';
import { playTapSound, triggerHaptic } from '../../utils/sound';
import { CheckerPieceSvg, CHECKERS_DARK, CHECKERS_LIGHT } from './Art';
import { getLegalMoves, type CheckersMove, type CheckersState } from './rules';

export function CheckersBoard({
  state,
  viewerPlayerId,
  players,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<CheckersState, CheckersMove>) {
  const canInteract = !disabled && outcome.status === 'ongoing' && !state.winnerId && !state.isDraw;
  const [selectedSq, setSelectedSq] = useState<number | null>(null);

  const isVsBot = players.some((p) => p.id === 'bot');
  const isPassAndPlay = players[1]?.id === 'local-p2';
  const flipBoard = isVsBot
    ? state.playerIds[0] === 'bot'
    : !isPassAndPlay && viewerPlayerId === state.playerIds[1];

  const { moves: legalMoves, mustCapture } = useMemo(
    () => (canInteract ? getLegalMoves(state.board, state.turn, state.forcedFrom) : { moves: [], mustCapture: false }),
    [canInteract, state.board, state.turn, state.forcedFrom]
  );

  const activeSelection = state.forcedFrom !== null ? state.forcedFrom : selectedSq;
  const targetsForSelected = useMemo(() => {
    const set = new Set<number>();
    if (activeSelection === null) return set;
    for (const m of legalMoves) {
      if (m.from === activeSelection) set.add(m.to);
    }
    return set;
  }, [legalMoves, activeSelection]);

  const movableFromSet = useMemo(() => new Set(legalMoves.map((m) => m.from)), [legalMoves]);

  const handleSquareClick = (sq: number) => {
    if (!canInteract) return;

    if (activeSelection !== null && targetsForSelected.has(sq)) {
      const dist = Math.abs(Math.floor(sq / 8) - Math.floor(activeSelection / 8));
      playTapSound(dist === 2 ? 680 : 480);
      triggerHaptic(dist === 2 ? 28 : 14);
      setSelectedSq(null);
      onMove({ from: activeSelection, to: sq });
      return;
    }

    if (state.forcedFrom !== null) return; // locked mid chain-jump

    if (movableFromSet.has(sq)) {
      playTapSound(420);
      triggerHaptic(10);
      setSelectedSq(selectedSq === sq ? null : sq);
    } else {
      setSelectedSq(null);
    }
  };

  const rows = flipBoard ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flipBoard ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="space-y-2.5">
      <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-[11px] font-medium text-slate-700 text-center max-w-[360px] mx-auto truncate">
        {state.statusNote}
      </div>

      {/* 8x8 Board */}
      <div className="w-full max-w-[360px] mx-auto p-1.5 rounded-2xl bg-[#78350F] shadow-md">
        <div className="grid grid-cols-8 grid-rows-8 aspect-square w-full rounded-lg overflow-hidden">
          {rows.map((r) =>
            cols.map((c) => {
              const sq = r * 8 + c;
              const isLight = (r + c) % 2 === 0;
              const piece = state.board[sq];
              const isSelected = activeSelection === sq;
              const isTarget = targetsForSelected.has(sq);
              const isLast = state.lastMove && (state.lastMove.from === sq || state.lastMove.to === sq);
              const isForcedHint = canInteract && mustCapture && movableFromSet.has(sq) && !isSelected;

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleSquareClick(sq)}
                  aria-label={`Square ${r + 1},${c + 1}`}
                  className="relative flex items-center justify-center aspect-square w-full h-full focus:outline-none"
                  style={{ backgroundColor: isLight ? CHECKERS_LIGHT : CHECKERS_DARK }}
                >
                  {isLast && (
                    <span className="absolute inset-0 bg-indigo-500/25 pointer-events-none" />
                  )}
                  {isSelected && (
                    <span className="absolute inset-0 bg-amber-300/45 ring-2 ring-inset ring-amber-200 pointer-events-none" />
                  )}
                  {isForcedHint && (
                    <span className="absolute inset-0.5 rounded-md ring-2 ring-amber-300/90 animate-pulse pointer-events-none" />
                  )}
                  {piece && (
                    <div className="relative z-10 w-[86%] h-[86%] flex items-center justify-center pointer-events-none">
                      <CheckerPieceSvg color={piece.color} king={piece.king} size={36} />
                    </div>
                  )}
                  {isTarget && (
                    <span
                      className={[
                        'relative z-20 rounded-full pointer-events-none',
                        mustCapture
                          ? 'w-5 h-5 bg-emerald-400/90 ring-2 ring-white animate-pulse'
                          : 'w-3.5 h-3.5 bg-emerald-300/90 ring-2 ring-white/80',
                      ].join(' ')}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="text-center text-xs font-medium text-slate-500">
        {mustCapture && canInteract
          ? 'Mandatory jump highlighted!'
          : canInteract
          ? 'Diagonal moves only — reach the far side to crown a King.'
          : state.winnerId || state.isDraw
          ? 'Match finished'
          : 'Waiting for opponent...'}
      </div>
    </div>
  );
}
