import type { EscapeRoomState, RoomConfig } from '../types';

interface HintDrawerProps {
  room: RoomConfig;
  state: EscapeRoomState;
  onRevealHint: (puzzleId: string) => void;
  onClose: () => void;
}

const TIER_LABELS = ['Nudge', 'Clear Clue', 'Exact Solution'];

export function HintDrawer({ room, state, onRevealHint, onClose }: HintDrawerProps) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Progressive Hints</h3>
            <p className="text-xs text-slate-500">
              Hints are synced with your team. Total used: {state.hintsUsed}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 max-h-[60vh] space-y-3 overflow-y-auto pr-1">
          {room.hints.map((hintSet) => {
            const tier = state.revealedHints[hintSet.puzzleId] ?? 0;
            const hints = hintSet.getHints(state.puzzleData);
            const isSolved = state.solvedPuzzles.includes(hintSet.puzzleId);

            return (
              <div
                key={hintSet.puzzleId}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {hintSet.title}
                  </span>
                  {isSolved ? (
                    <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      Solved
                    </span>
                  ) : (
                    tier < 3 && (
                      <button
                        type="button"
                        onClick={() => onRevealHint(hintSet.puzzleId)}
                        className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200"
                      >
                        Reveal {TIER_LABELS[tier]}
                      </button>
                    )
                  )}
                </div>

                {tier > 0 && (
                  <div className="mt-2.5 space-y-1.5">
                    {hints.slice(0, tier).map((text, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
                      >
                        <span className="mr-1.5 font-bold text-amber-700">
                          {TIER_LABELS[idx]}:
                        </span>
                        {text}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
