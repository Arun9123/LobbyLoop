import { useEffect, useMemo, useState } from 'react';
import type { EscapeRoomState } from '../types';
import { sfx } from '../utils/sfx';

interface MorseBeaconWidgetProps {
  state: EscapeRoomState;
  onSubmit: (digits: string) => void;
}

interface TimelineStep {
  lit: boolean;
  groupIdx: number; // 0, 1, 2, or -1 for loop pause
  durationMs: number;
}

const FUSE_PILL: Record<string, string> = {
  red: 'bg-red-600 text-white border-red-300',
  amber: 'bg-amber-500 text-slate-950 border-amber-200',
  cyan: 'bg-cyan-500 text-slate-950 border-cyan-200',
};

export function MorseBeaconWidget({ state, onSubmit }: MorseBeaconWidgetProps) {
  const isSolved = state.solvedPuzzles.includes('morse_puzzle');
  const digits = (state.puzzleData.morseDigits as number[] | undefined) ?? [2, 3, 1];
  const fuseOrder = (state.puzzleData.fuseOrder as string[] | undefined) ?? [
    'red',
    'amber',
    'cyan',
  ];

  const [input, setInput] = useState('');
  const [slowMode, setSlowMode] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [runNonce, setRunNonce] = useState(0);

  const timeline = useMemo<TimelineStep[]>(() => {
    const scale = slowMode ? 1.55 : 1;
    const steps: TimelineStep[] = [{ lit: false, groupIdx: -1, durationMs: 500 }];

    digits.forEach((count, gIdx) => {
      for (let i = 0; i < count; i++) {
        steps.push({ lit: true, groupIdx: gIdx, durationMs: Math.round(230 * scale) });
        steps.push({
          lit: false,
          groupIdx: gIdx,
          durationMs: Math.round((i === count - 1 ? 820 : 210) * scale),
        });
      }
    });

    steps.push({ lit: false, groupIdx: -1, durationMs: Math.round(1150 * scale) });
    return steps;
  }, [digits, slowMode]);

  useEffect(() => {
    if (isSolved) return;
    const step = timeline[stepIdx % timeline.length];
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => (prev + 1) % timeline.length);
    }, step.durationMs);
    return () => window.clearTimeout(timer);
  }, [stepIdx, timeline, isSolved, runNonce]);

  const currentStep = timeline[stepIdx % timeline.length] ?? {
    lit: false,
    groupIdx: -1,
    durationMs: 300,
  };

  useEffect(() => {
    if (!isSolved && currentStep.lit) {
      sfx.morseBeep(currentStep.durationMs * 0.85);
    }
  }, [stepIdx, isSolved, currentStep.lit, currentStep.durationMs]);

  return (
    <div className="space-y-4">
      {/* Animated Signal Beacon Display */}
      <div className="rounded-xl border border-slate-700 bg-slate-950 p-4 text-center">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
          <span>LIVE SIGNAL BEACON</span>
          {!isSolved && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSlowMode((s) => !s);
                  setStepIdx(0);
                }}
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${slowMode
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
              >
                {slowMode ? 'Slow: ON' : 'Slow Mode'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStepIdx(0);
                  setRunNonce((n) => n + 1);
                }}
                className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:bg-slate-700"
              >
                Replay
              </button>
            </div>
          )}
        </div>

        {/* Physical Caged Lamp SVG */}
        <div className="my-3 flex justify-center">
          <svg viewBox="0 0 120 120" className="h-28 w-28">
            <defs>
              <radialGradient id="mb-lamp-lit" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="45%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" stopOpacity="0" />
              </radialGradient>
            </defs>
            {!isSolved && currentStep.lit && (
              <circle cx="60" cy="60" r="56" fill="url(#mb-lamp-lit)" />
            )}
            <circle
              cx="60"
              cy="60"
              r="34"
              fill={isSolved ? '#10b981' : currentStep.lit ? '#fde047' : '#1e293b'}
              stroke={isSolved ? '#6ee7b7' : currentStep.lit ? '#fef08a' : '#475569'}
              strokeWidth="4"
            />
            {/* Brass Cage Crossbars */}
            <circle cx="60" cy="60" r="40" fill="none" stroke="#92400e" strokeWidth="3" />
            <line x1="20" y1="60" x2="100" y2="60" stroke="#92400e" strokeWidth="2.5" />
            <line x1="60" y1="20" x2="60" y2="100" stroke="#92400e" strokeWidth="2.5" />
          </svg>
        </div>

        {/* Active Group Indicator Bar */}
        {!isSolved && (
          <div className="flex items-center justify-center gap-2">
            {[0, 1, 2].map((g) => {
              const active = currentStep.groupIdx === g;
              return (
                <div
                  key={g}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition ${active
                      ? currentStep.lit
                        ? 'border-amber-300 bg-amber-400 text-slate-950'
                        : 'border-amber-500/60 bg-amber-950/60 text-amber-300'
                      : 'border-slate-800 bg-slate-900 text-slate-500'
                    }`}
                >
                  GRP {g + 1}
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-2.5 text-[11px] text-slate-400">
          {isSolved
            ? `Transmission decoded (${digits.join('')}) · Sum mod 10 = ${state.puzzleData.morseSumMod10}`
            : 'Count how many times the beacon flashes in Group 1, Group 2, and Group 3.'}
        </p>
      </div>

      {/* Decoded Schematic OR 3-Digit Decoder */}
      {isSolved ? (
        <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
            Decoded Fuse Panel Routing Order
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            {fuseOrder.map((color, idx) => (
              <div key={color} className="flex items-center gap-2">
                <span
                  className={`rounded-lg border px-3 py-1 font-mono text-xs font-black uppercase ${FUSE_PILL[color] ?? 'bg-slate-700 text-white'
                    }`}
                >
                  {idx + 1}. {color}
                </span>
                {idx < 2 && <span className="font-bold text-emerald-700">→</span>}
              </div>
            ))}
          </div>
          <p className="pt-1 text-xs text-emerald-900">
            Hatch Digit III (Morse Sum mod 10) ={' '}
            <strong className="font-mono text-sm">{state.puzzleData.morseSumMod10}</strong>
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={3}
              value={input}
              onChange={(e) => setInput(e.target.value.replace(/[^1-9]/g, ''))}
              placeholder="3-digit counts (e.g. 241)"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-center font-mono text-base font-bold tracking-[0.35em] text-slate-900 focus:border-sky-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={input.length !== 3}
              onClick={() => onSubmit(input)}
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              Decode
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
