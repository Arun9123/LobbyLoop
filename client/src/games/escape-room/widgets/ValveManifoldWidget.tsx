import { useState } from 'react';
import type { EscapeRoomState } from '../types';

interface ValveManifoldWidgetProps {
  state: EscapeRoomState;
  onSubmit: (valves: { red: boolean; amber: boolean; cyan: boolean }) => void;
}

const VALVE_SPECS = [
  { key: 'red', label: 'Port Red', fill: '#dc2626', rim: '#fca5a5', badge: 'bg-red-500' },
  { key: 'amber', label: 'Mid Amber', fill: '#d97706', rim: '#fde68a', badge: 'bg-amber-500' },
  { key: 'cyan', label: 'Stbd Cyan', fill: '#0891b2', rim: '#a5f3fc', badge: 'bg-cyan-500' },
] as const;

export function ValveManifoldWidget({ state, onSubmit }: ValveManifoldWidgetProps) {
  const isSolved = state.solvedPuzzles.includes('valve_puzzle');
  const target = state.puzzleData.valveTarget as {
    red: boolean;
    amber: boolean;
    cyan: boolean;
  };

  const [valves, setValves] = useState({ red: false, amber: false, cyan: false });
  const displayValves = isSolved ? target : valves;

  const openCount =
    (displayValves.red ? 1 : 0) +
    (displayValves.amber ? 1 : 0) +
    (displayValves.cyan ? 1 : 0);

  // Visual PSI needle angle (-65deg nominal green when solved; responds to open valves)
  const psiValue = isSolved ? 190 : 480 - openCount * 75;
  const needleDeg = isSolved ? -42 : 48 - openCount * 24;

  const toggle = (key: 'red' | 'amber' | 'cyan') => {
    if (isSolved) return;
    setValves((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-4">
      {/* Live Pressure Gauge Header */}
      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-slate-100">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Manifold Pressure
          </div>
          <div
            className={`font-mono text-xl font-black ${
              isSolved ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {psiValue} PSI
          </div>
          <div className="text-[11px] text-slate-400">
            {isSolved ? 'Leak sealed · Auxiliary power online' : 'Steam venting · Turn wheels to balance'}
          </div>
        </div>

        {/* Mini Analog Dial */}
        <svg viewBox="0 0 80 60" className="h-14 w-20 shrink-0">
          <path d="M12 48 A28 28 0 0 1 40 20" fill="none" stroke="#10b981" strokeWidth="6" strokeLinecap="round" />
          <path d="M40 20 A28 28 0 0 1 68 48" fill="none" stroke="#ef4444" strokeWidth="6" strokeLinecap="round" />
          <g
            style={{
              transform: `rotate(${needleDeg}deg)`,
              transformOrigin: '40px 48px',
              transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <line x1="40" y1="48" x2="40" y2="23" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          <circle cx="40" cy="48" r="4.5" fill="#f59e0b" />
        </svg>
      </div>

      {/* 3 Rotatable Spoked Valve Wheels */}
      <div className="grid grid-cols-3 gap-3">
        {VALVE_SPECS.map((spec) => {
          const isOpen = displayValves[spec.key];
          return (
            <button
              key={spec.key}
              type="button"
              disabled={isSolved}
              onClick={() => toggle(spec.key)}
              className={`group flex flex-col items-center rounded-xl border-2 p-3 transition ${
                isOpen
                  ? 'border-emerald-500/70 bg-emerald-50/70'
                  : 'border-slate-200 bg-slate-50 hover:border-slate-300'
              }`}
            >
              <svg viewBox="0 0 90 90" className="h-20 w-20">
                {/* Background Pipe Segment */}
                <rect x="37" y="4" width="16" height="82" rx="3" fill="#475569" />
                {isOpen && (
                  <rect x="42" y="6" width="6" height="78" rx="2" fill="#38bdf8" opacity="0.7" />
                )}

                {/* Rotating Spoked Wheel */}
                <g
                  style={{
                    transform: `rotate(${isOpen ? 135 : 0}deg)`,
                    transformOrigin: '45px 45px',
                    transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <circle cx="45" cy="45" r="29" fill="none" stroke={spec.fill} strokeWidth="8" />
                  <circle cx="45" cy="45" r="29" fill="none" stroke={spec.rim} strokeWidth="1.5" strokeDasharray="7 7" />
                  <line x1="18" y1="45" x2="72" y2="45" stroke={spec.fill} strokeWidth="5.5" />
                  <line x1="45" y1="18" x2="45" y2="72" stroke={spec.fill} strokeWidth="5.5" />
                  <circle cx="45" cy="45" r="10" fill="#1e293b" stroke={spec.rim} strokeWidth="2" />
                </g>
              </svg>

              <span className="mt-1 text-[11px] font-bold text-slate-700">
                {spec.label}
              </span>
              <span
                className={`mt-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold ${
                  isOpen
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {isOpen ? 'OPEN' : 'CLOSED'}
              </span>
            </button>
          );
        })}
      </div>

      {isSolved ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-semibold text-emerald-800">
          Hull pressure balanced! Check the blinking Morse Beacon on the South bulkhead.
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onSubmit(valves)}
          className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-500"
        >
          Lock Manifold &amp; Purge Pressure
        </button>
      )}
    </div>
  );
}
