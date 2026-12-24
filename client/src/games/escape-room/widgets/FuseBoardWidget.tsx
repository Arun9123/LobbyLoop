import { useState } from 'react';

interface FuseBoardWidgetProps {
  isSolved: boolean;
  solvedOrder: string[];
  hasRequiredPart?: boolean;
  missingPartMessage?: string;
  solvedMessage?: string;
  subtitle?: string;
  onSubmit: (order: string[]) => void;
}

const FUSE_COLORS = [
  {
    id: 'red',
    label: 'RED',
    tube: 'from-rose-500 via-red-600 to-rose-700',
    glow: 'shadow-red-500/40',
    ring: 'border-red-300',
    trace: '#ef4444',
  },
  {
    id: 'amber',
    label: 'AMBER',
    tube: 'from-amber-400 via-amber-500 to-orange-600',
    glow: 'shadow-amber-400/40',
    ring: 'border-amber-200',
    trace: '#f59e0b',
  },
  {
    id: 'cyan',
    label: 'CYAN',
    tube: 'from-cyan-400 via-sky-500 to-cyan-600',
    glow: 'shadow-cyan-400/40',
    ring: 'border-cyan-200',
    trace: '#06b6d4',
  },
] as const;

export function FuseBoardWidget({
  isSolved,
  solvedOrder,
  hasRequiredPart = true,
  missingPartMessage,
  solvedMessage = 'Power bus energized!',
  subtitle = 'Snap all 3 colored cartridges into Bays 1–3 in exact sequence.',
  onSubmit,
}: FuseBoardWidgetProps) {
  const [slots, setSlots] = useState<Array<string | null>>([null, null, null]);

  const activeSlots: Array<string | null> = isSolved ? solvedOrder : slots;
  const usedColors = new Set(activeSlots.filter(Boolean) as string[]);
  const filledCount = activeSlots.filter(Boolean).length;

  const insertFuse = (colorId: string) => {
    if (isSolved || !hasRequiredPart || usedColors.has(colorId)) return;
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;
    const next = [...slots];
    next[emptyIdx] = colorId;
    setSlots(next);
  };

  const removeFromBay = (bayIdx: number) => {
    if (isSolved || !hasRequiredPart) return;
    const next = [...slots];
    next[bayIdx] = null;
    setSlots(next);
  };

  return (
    <div className="space-y-4">
      {!isSolved && !hasRequiredPart && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-center text-xs font-medium text-amber-900">
          {missingPartMessage ??
            'A fuse cartridge is missing from this panel. Search the room for a Spare Fuse Core first.'}
        </div>
      )}

      {/* Physical Circuit Bay */}
      <div className="rounded-xl border border-slate-700 bg-slate-950 p-4 shadow-inner">
        <div className="mb-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-slate-400">
          <span>400V Cartridge Bus</span>
          <span className={isSolved ? 'text-emerald-400' : 'text-amber-400'}>
            {isSolved ? 'CIRCUIT CLOSED' : `${filledCount}/3 SEATED`}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((bayIdx) => {
            const colorId = activeSlots[bayIdx];
            const meta = FUSE_COLORS.find((c) => c.id === colorId);
            return (
              <button
                key={bayIdx}
                type="button"
                disabled={isSolved || !meta}
                onClick={() => removeFromBay(bayIdx)}
                className="flex flex-col items-center rounded-xl border border-slate-700 bg-slate-900 p-2.5 transition hover:border-slate-500 disabled:hover:border-slate-700"
              >
                <span className="font-mono text-[10px] font-bold text-slate-400">
                  BAY {bayIdx + 1}
                </span>

                {/* Top Copper Clip */}
                <div className="mt-2 h-2.5 w-10 rounded-t-sm bg-gradient-to-b from-amber-500 to-amber-700" />

                {/* Fuse Socket / Seated Cartridge */}
                <div className="flex h-20 w-10 items-center justify-center border-x border-slate-800 bg-slate-950">
                  {meta ? (
                    <div
                      className={`flex h-full w-8 flex-col items-center justify-center rounded-sm border bg-gradient-to-b shadow-lg ${meta.tube} ${meta.ring} ${meta.glow}`}
                    >
                      <div className="h-12 w-0.5 rounded-full bg-white/85" />
                    </div>
                  ) : (
                    <div className="h-14 w-1 border-l-2 border-dashed border-slate-700" />
                  )}
                </div>

                {/* Bottom Copper Clip */}
                <div className="h-2.5 w-10 rounded-b-sm bg-gradient-to-b from-amber-700 to-amber-500" />

                <span className="mt-2 font-mono text-[10px] font-bold uppercase text-slate-300">
                  {meta ? meta.label : 'EMPTY'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fuse Tray & Submit */}
      {isSolved ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-semibold text-emerald-800">
          {solvedMessage}
        </div>
      ) : (
        <>
          <p className="text-center text-xs text-slate-500">{subtitle}</p>
          <div className="grid grid-cols-3 gap-2.5">
            {FUSE_COLORS.map((f) => {
              const isUsed = usedColors.has(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  disabled={!hasRequiredPart || isUsed}
                  onClick={() => insertFuse(f.id)}
                  className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-2.5 text-xs font-black uppercase text-white shadow-sm transition ${
                    isUsed || !hasRequiredPart
                      ? 'cursor-not-allowed border-slate-200 bg-slate-200 text-slate-400 shadow-none'
                      : `bg-gradient-to-r ${f.tube} ${f.ring} hover:brightness-110`
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-white/90" />
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSlots([null, null, null])}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              Pull All
            </button>
            <button
              type="button"
              disabled={!hasRequiredPart || filledCount !== 3}
              onClick={() => onSubmit(slots as string[])}
              className="flex-1 rounded-xl bg-sky-600 py-2.5 text-sm font-bold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              Engage Main Breaker
            </button>
          </div>
        </>
      )}
    </div>
  );
}
