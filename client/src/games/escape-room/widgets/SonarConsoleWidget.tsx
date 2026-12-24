import type { EscapeRoomState } from '../types';

interface SonarConsoleWidgetProps {
  state: EscapeRoomState;
}

export function SonarConsoleWidget({ state }: SonarConsoleWidgetProps) {
  const data = state.puzzleData;
  const x = Number(data.sonarX ?? 4);
  const y = Number(data.sonarY ?? 5);

  // Map 1..8 into 180x180 radar SVG
  const blipX = 90 + ((x - 4.5) / 4.2) * 68;
  const blipY = 90 - ((y - 4.5) / 4.2) * 68;

  return (
    <div className="space-y-3.5">
      {/* Live CRT Radar Screen */}
      <div className="flex flex-col items-center rounded-xl border border-emerald-500/40 bg-slate-950 p-3.5 text-emerald-300 shadow-inner sm:flex-row sm:justify-around">
        <svg viewBox="0 0 180 180" className="h-36 w-36 shrink-0">
          <defs>
            <linearGradient id="sc-wedge" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle cx="90" cy="90" r="80" fill="#021c16" stroke="#10b981" strokeWidth="2" />
          <circle cx="90" cy="90" r="54" fill="none" stroke="#10b981" strokeOpacity="0.4" strokeDasharray="3 3" />
          <circle cx="90" cy="90" r="28" fill="none" stroke="#10b981" strokeOpacity="0.35" />
          <line x1="10" y1="90" x2="170" y2="90" stroke="#10b981" strokeOpacity="0.3" />
          <line x1="90" y1="10" x2="90" y2="170" stroke="#10b981" strokeOpacity="0.3" />

          {/* Sweeping Beam */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 90 90"
              to="360 90 90"
              dur="4s"
              repeatCount="indefinite"
            />
            <path d="M90 90 L20.7 50 A80 80 0 0 1 90 10 Z" fill="url(#sc-wedge)" />
            <line x1="90" y1="90" x2="90" y2="10" stroke="#6ee7b7" strokeWidth="2" />
          </g>

          {/* Target Blip */}
          <circle cx={blipX} cy={blipY} r="9" fill="#10b981" opacity="0.28" />
          <circle cx={blipX} cy={blipY} r="4.5" fill="#34d399" stroke="#ecfdf5" strokeWidth="1.5" />
          <text
            x={Math.min(144, blipX + 8)}
            y={Math.max(24, blipY - 6)}
            fill="#a7f3d0"
            fontSize="10"
            fontWeight="800"
            fontFamily="ui-monospace, monospace"
          >
            ({x},{y})
          </text>
        </svg>

        <div className="mt-3 text-center sm:mt-0 sm:text-left">
          <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400/70">
            Active Sonar Lock
          </div>
          <div className="mt-1 font-mono text-2xl font-black text-emerald-300">
            X = {x} &nbsp; Y = {y}
          </div>
          <div className="mt-1 font-mono text-xs text-emerald-400/80">
            Depth: 320m · X + Y = {x + y}
          </div>
        </div>
      </div>

      {/* Honest Ballast Valve Deduction Rules */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
        <p className="font-bold uppercase tracking-wider text-sky-800">
          Ballast Valve Protocol (East Bulkhead)
        </p>
        <ul className="mt-2 space-y-1.5">
          <li className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-500" />
            <span>
              <strong>RED</strong> is <strong>OPEN</strong> if <code>X</code> is{' '}
              <strong>EVEN</strong>, otherwise CLOSED.
            </span>
          </li>
          <li className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500" />
            <span>
              <strong>AMBER</strong> is <strong>OPEN</strong> if <code>Y ≥ 5</code>,
              otherwise CLOSED.
            </span>
          </li>
          <li className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-cyan-500" />
            <span>
              <strong>CYAN</strong> is <strong>OPEN</strong> if <code>X + Y</code> is{' '}
              <strong>ODD</strong>, otherwise CLOSED.
            </span>
          </li>
        </ul>
      </div>

      {/* Hatch Override Formula */}
      <div className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-center text-xs text-sky-950">
        <span className="font-bold uppercase tracking-wider text-sky-700">
          Hatch Override Formula:
        </span>
        <p className="mt-1 font-mono font-bold">
          [X] [Y] [Morse Sum mod 10] [(X + Y + MorseSum) mod 10]
        </p>
      </div>
    </div>
  );
}
