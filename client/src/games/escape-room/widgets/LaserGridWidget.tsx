import { useState } from 'react';
import type { EscapeRoomState } from '../types';

interface LaserGridWidgetProps {
  state: EscapeRoomState;
  onSubmit: (mirrors: [number, number, number]) => void;
}

const ANGLE_META: Record<number, { deg: number; label: string }> = {
  1: { deg: -45, label: '45°' },
  2: { deg: 0, label: '90°' },
  3: { deg: 45, label: '135°' },
};

const MIRROR_COORDS = [
  { x: 96, y: 66 },
  { x: 184, y: 128 },
  { x: 272, y: 66 },
] as const;

export function LaserGridWidget({ state, onSubmit }: LaserGridWidgetProps) {
  const isSolved = state.solvedPuzzles.includes('laser_grid');
  const hasBlueprint = state.inventory.includes('vault-blueprint');
  const target = (state.puzzleData.targetMirrors as [number, number, number] | undefined) ?? [
    1, 2, 3,
  ];

  const [mirrors, setMirrors] = useState<[number, number, number]>([1, 1, 1]);
  const activeMirrors = isSolved ? target : mirrors;

  const rotateMirror = (idx: number) => {
    if (isSolved) return;
    setMirrors((prev) => {
      const next = [...prev] as [number, number, number];
      next[idx] = (next[idx] % 3) + 1;
      return next;
    });
  };

  // Visual deflection offsets for each mirror's current setting (1=45°, 2=90°, 3=135°)
  const beamColor = isSolved ? '#10b981' : '#ef4444';
  const beamCore = isSolved ? '#a7f3d0' : '#fecaca';

  return (
    <div className="space-y-3.5">
      {/* Live Optical Chamber SVG */}
      <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950 p-3 shadow-inner">
        <div className="mb-2 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-widest">
          <span className="text-slate-400">OPTICAL CHAMBER B-04</span>
          <span className={isSolved ? 'text-emerald-400' : 'text-rose-400'}>
            {isSolved ? 'BEAM NEUTRALIZED' : 'CURTAIN ARMED'}
          </span>
        </div>

        <svg viewBox="0 0 360 180" className="block h-auto w-full select-none">
          <defs>
            <filter id="lg-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Precision Optical Grid */}
          <rect x="6" y="6" width="348" height="168" rx="8" fill="#060c18" stroke="#1e293b" strokeWidth="1.5" />
          {[60, 120, 180, 240, 300].map((gx) => (
            <line key={gx} x1={gx} y1="6" x2={gx} y2="174" stroke="#1e293b" strokeWidth="1" />
          ))}
          {[48, 90, 132].map((gy) => (
            <line key={gy} x1="6" y1={gy} x2="354" y2={gy} stroke="#1e293b" strokeWidth="1" />
          ))}

          {/* Left Emitter & Right Receiver */}
          <rect x="10" y="54" width="16" height="24" rx="3" fill="#334155" stroke="#64748b" strokeWidth="1.5" />
          <circle cx="26" cy="66" r="4" fill={beamColor} />

          <rect x="334" y="54" width="16" height="24" rx="3" fill="#334155" stroke="#64748b" strokeWidth="1.5" />
          <circle cx="334" cy="66" r="5" fill={isSolved ? '#10b981' : '#1e293b'} stroke="#64748b" strokeWidth="1.5" />

          {/* Ray-Traced Laser Beam Path */}
          <g filter="url(#lg-glow)">
            <polyline
              points={`26,66 ${MIRROR_COORDS[0].x},${MIRROR_COORDS[0].y} ${MIRROR_COORDS[1].x},${MIRROR_COORDS[1].y} ${MIRROR_COORDS[2].x},${MIRROR_COORDS[2].y} ${
                isSolved ? '334,66' : '334,116'
              }`}
              fill="none"
              stroke={beamColor}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={isSolved ? '6 4' : undefined}
            />
            <polyline
              points={`26,66 ${MIRROR_COORDS[0].x},${MIRROR_COORDS[0].y} ${MIRROR_COORDS[1].x},${MIRROR_COORDS[1].y} ${MIRROR_COORDS[2].x},${MIRROR_COORDS[2].y} ${
                isSolved ? '334,66' : '334,116'
              }`}
              fill="none"
              stroke={beamCore}
              strokeWidth="1.1"
            />
          </g>

          {/* 3 Clickable Rotating Prism Mirrors */}
          {MIRROR_COORDS.map((pos, idx) => {
            const val = activeMirrors[idx];
            const meta = ANGLE_META[val] ?? ANGLE_META[1];
            return (
              <g
                key={idx}
                transform={`translate(${pos.x}, ${pos.y})`}
                onClick={() => rotateMirror(idx)}
                className={isSolved ? '' : 'cursor-pointer'}
              >
                <circle
                  r="24"
                  fill="#0f172a"
                  fillOpacity="0.85"
                  stroke={isSolved ? '#10b981' : '#38bdf8'}
                  strokeWidth="1.8"
                  strokeDasharray="4 3"
                />
                {/* Rotating Mirror Prism Plate */}
                <g
                  style={{
                    transform: `rotate(${meta.deg}deg)`,
                    transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <rect x="-17" y="-4" width="34" height="8" rx="3" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.5" />
                  <line x1="-13" y1="0" x2="13" y2="0" stroke="#ffffff" strokeWidth="1.5" />
                </g>
                <text
                  y="36"
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="9.5"
                  fontWeight="800"
                  fontFamily="ui-monospace, monospace"
                >
                  M{idx + 1}: {val} ({meta.label})
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Contextual Vault Blueprint Reference Card (if player collected it!) */}
      {hasBlueprint ? (
        <div className="rounded-xl border border-blue-300/80 bg-blue-950 px-3.5 py-2.5 text-center text-xs text-blue-100">
          <div className="text-[10px] font-bold uppercase tracking-widest text-blue-300">
            Vault Blueprint Schematic (In Inventory)
          </div>
          <div className="mt-1 flex items-center justify-center gap-3 font-mono font-bold">
            {target.map((m, idx) => (
              <span key={idx} className="rounded bg-blue-900/90 px-2 py-0.5 text-blue-100">
                M{idx + 1}: {m} ({ANGLE_META[m].label})
              </span>
            ))}
          </div>
        </div>
      ) : (
        !isSolved && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs text-amber-900">
            Tip: Look around the vault for the rolled cyan <strong>Vault Blueprint</strong> to
            learn the exact mirror angles.
          </p>
        )
      )}

      {/* Tactile Mirror Controls */}
      {isSolved ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-semibold text-emerald-800">
          Lasers disarmed! Mirror Sum mod 10 ={' '}
          <strong className="font-mono text-sm">{state.puzzleData.laserSumMod10}</strong>.
          Safety Deposit Boxes on the East wall are now reachable.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2.5">
            {activeMirrors.map((val, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => rotateMirror(idx)}
                className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-center transition hover:border-sky-400 hover:bg-sky-50"
              >
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Mirror {idx + 1}
                </div>
                <div className="mt-0.5 font-mono text-base font-black text-slate-900">
                  {val}{' '}
                  <span className="text-xs font-bold text-sky-700">
                    ({ANGLE_META[val].label})
                  </span>
                </div>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onSubmit(mirrors)}
            className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-500"
          >
            Engage Optical Alignment
          </button>
        </>
      )}
    </div>
  );
}
