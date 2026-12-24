import { useState } from 'react';
import type { EscapeRoomState } from '../types';

interface O2RegulatorWidgetProps {
  state: EscapeRoomState;
  onSubmit: (levels: [number, number, number]) => void;
}

const LEVEL_META: Record<number, { pct: number; bar: string; label: string }> = {
  1: { pct: 33, bar: 'from-sky-600 to-cyan-400', label: 'LOW (1)' },
  2: { pct: 66, bar: 'from-cyan-500 to-teal-300', label: 'MID (2)' },
  3: { pct: 100, bar: 'from-emerald-500 to-teal-300', label: 'MAX (3)' },
};

export function O2RegulatorWidget({ state, onSubmit }: O2RegulatorWidgetProps) {
  const isSolved = state.solvedPuzzles.includes('o2_gauges');
  const logUnlocked = state.solvedPuzzles.includes('crew_log');
  const target = (state.puzzleData.o2Target as [number, number, number] | undefined) ?? [
    1, 2, 3,
  ];

  const [levels, setLevels] = useState<[number, number, number]>([1, 1, 1]);
  const active = isSolved ? target : levels;

  const adjust = (idx: number, delta: number) => {
    if (isSolved) return;
    setLevels((prev) => {
      const next = [...prev] as [number, number, number];
      next[idx] = Math.min(3, Math.max(1, next[idx] + delta));
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {/* Crew Log Target Reference Banner */}
      {logUnlocked && (
        <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs text-indigo-950">
          <span className="font-semibold text-indigo-700">Crew Log Target Mixture:</span>
          <span className="font-mono text-sm font-black">
            {target.join(' — ')}
          </span>
        </div>
      )}

      {/* 3 Pressurized Glass O2 Cylinders */}
      <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-700 bg-slate-950 p-4 shadow-inner">
        {active.map((val, idx) => {
          const meta = LEVEL_META[val] ?? LEVEL_META[1];
          return (
            <div key={idx} className="flex flex-col items-center">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Tank {idx + 1}
              </span>

              {/* Glass Cylinder Chamber */}
              <div className="relative mt-2 flex h-32 w-16 items-end overflow-hidden rounded-2xl border-2 border-slate-600 bg-slate-900 p-1 shadow-inner">
                {/* Calibration Tick Lines */}
                <div className="pointer-events-none absolute inset-x-0 top-1/3 border-t border-dashed border-slate-600/70" />
                <div className="pointer-events-none absolute inset-x-0 top-2/3 border-t border-dashed border-slate-600/70" />

                {/* Liquid / Pressurized O2 Fill */}
                <div
                  style={{ height: `${meta.pct}%` }}
                  className={`w-full rounded-xl bg-gradient-to-t transition-all duration-300 ${
                    isSolved ? 'from-emerald-600 to-emerald-300' : meta.bar
                  }`}
                />
              </div>

              <span className="mt-2 font-mono text-[11px] font-extrabold text-sky-300">
                {meta.label}
              </span>

              {/* Regulator - / + Controls */}
              {!isSolved && (
                <div className="mt-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={val <= 1}
                    onClick={() => adjust(idx, -1)}
                    aria-label={`Decrease Tank ${idx + 1}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-35"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    disabled={val >= 3}
                    onClick={() => adjust(idx, 1)}
                    aria-label={`Increase Tank ${idx + 1}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-35"
                  >
                    +
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {isSolved ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-semibold text-emerald-800">
          O2 pressure nominal! Sum mod 10 ={' '}
          <strong className="font-mono text-sm">{state.puzzleData.o2SumMod10}</strong>.
          Check the cleared Star Map Viewport on the North wall.
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onSubmit(levels)}
          className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-500"
        >
          Lock Pressurized O2 Mixture
        </button>
      )}
    </div>
  );
}
