import type { EscapeRoomState } from '../types';

interface StarMapWidgetProps {
  state: EscapeRoomState;
}

const STAR_COLOR: Record<string, { hex: string; ring: string; pill: string }> = {
  red: { hex: '#ef4444', ring: '#fca5a5', pill: 'bg-red-600 text-white' },
  amber: { hex: '#f59e0b', ring: '#fde68a', pill: 'bg-amber-500 text-slate-950' },
  cyan: { hex: '#06b6d4', ring: '#a5f3fc', pill: 'bg-cyan-500 text-slate-950' },
};

export function StarMapWidget({ state }: StarMapWidgetProps) {
  const data = state.puzzleData;
  const starSector = Number(data.starSector ?? 4);
  const fuseOrder = (data.fuseOrder as string[] | undefined) ?? [
    'red',
    'amber',
    'cyan',
  ];
  const o2Solved = state.solvedPuzzles.includes('o2_gauges');

  const coords = [
    { x: 76, y: 86 },
    { x: 170, y: 58 },
    { x: 266, y: 112 },
  ];

  return (
    <div className="space-y-3.5">
      {/* Holographic Deep-Space Viewport */}
      <div className="overflow-hidden rounded-xl border-2 border-indigo-500/40 bg-slate-950 p-3 shadow-inner">
        <div className="mb-2 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-widest">
          <span className="text-sky-300">STAR SECTOR 0{starSector}</span>
          <span className={o2Solved ? 'text-emerald-400' : 'text-amber-400'}>
            {o2Solved ? 'OPTICS CLEAR' : 'FROST HAZE (CALIBRATE O2)'}
          </span>
        </div>

        <svg viewBox="0 0 340 160" className="block h-auto w-full rounded-lg bg-slate-950">
          <defs>
            <radialGradient id="sm-bg" cx="40%" cy="40%" r="70%">
              <stop offset="0%" stopColor="#3b0764" stopOpacity="0.8" />
              <stop offset="55%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>
          <rect width="340" height="160" fill="url(#sm-bg)" />

          {/* Background Stars */}
          {[
            [28, 30],
            [114, 26],
            [224, 34],
            [308, 46],
            [44, 134],
            [148, 128],
            [298, 140],
          ].map(([sx, sy], i) => (
            <circle key={i} cx={sx} cy={sy} r="1.4" fill="#e2e8f0" opacity="0.7" />
          ))}

          {/* Constellation Vector Path */}
          <polyline
            points={coords.map((c) => `${c.x},${c.y}`).join(' ')}
            fill="none"
            stroke="#a78bfa"
            strokeWidth="2.2"
            strokeDasharray="6 4"
            opacity={o2Solved ? 0.95 : 0.3}
          />

          {/* 3 Colored Constellation Star Nodes */}
          {coords.map((pt, idx) => {
            const color = fuseOrder[idx] ?? 'cyan';
            const meta = STAR_COLOR[color] ?? STAR_COLOR.cyan;
            return (
              <g key={idx} opacity={o2Solved ? 1 : 0.28}>
                <circle cx={pt.x} cy={pt.y} r="16" fill={meta.hex} opacity="0.22" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="10"
                  fill={meta.hex}
                  stroke={meta.ring}
                  strokeWidth="2"
                />
                <text
                  x={pt.x}
                  y={pt.y + 3.5}
                  textAnchor="middle"
                  fill="#0f172a"
                  fontSize="9.5"
                  fontWeight="900"
                  fontFamily="ui-monospace, monospace"
                >
                  {idx + 1}
                </text>
                {o2Solved && (
                  <text
                    x={pt.x}
                    y={pt.y + 26}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="9.5"
                    fontWeight="800"
                    fontFamily="ui-monospace, monospace"
                  >
                    {color.toUpperCase()}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Constellation Order & Airlock Override Formula */}
      {o2Solved ? (
        <div className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50 p-3.5 text-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
            Constellation Fuse Sequence (South Rack)
          </div>
          <div className="flex items-center justify-center gap-2">
            {fuseOrder.map((color, idx) => (
              <div key={color} className="flex items-center gap-2">
                <span
                  className={`rounded-lg px-2.5 py-1 font-mono text-xs font-black uppercase ${
                    STAR_COLOR[color]?.pill ?? 'bg-slate-700 text-white'
                  }`}
                >
                  {idx + 1}. {color}
                </span>
                {idx < 2 && <span className="font-bold text-indigo-500">→</span>}
              </div>
            ))}
          </div>
          <p className="pt-1 text-[11px] text-indigo-900">
            <strong>Fuse Digit Rule:</strong> First fuse = RED → <strong>3</strong>, AMBER →{' '}
            <strong>6</strong>, CYAN → <strong>9</strong>
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-xs text-amber-900">
          Star Sector <strong>{starSector}</strong> is visible, but cabin frost obscures
          the constellation labels. Calibrate the <strong>Pressurized O2 Manifold</strong> on
          the East wall to clear the optics.
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-center text-xs text-slate-700">
        <span className="font-bold uppercase tracking-wider text-slate-500">
          Airlock Override Formula:
        </span>
        <p className="mt-1 font-mono font-bold text-slate-900">
          [Star Sector] [O2 Sum mod 10] [Fuse Digit] [(Sum) mod 10]
        </p>
      </div>
    </div>
  );
}
