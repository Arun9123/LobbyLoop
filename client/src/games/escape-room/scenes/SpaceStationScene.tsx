import type { EscapeRoomState } from '../types';

interface SceneProps {
  state: EscapeRoomState;
  offsetX: number;
}

export function SpaceStationScene({ state, offsetX }: SceneProps) {
  const o2Done = state.solvedPuzzles.includes('o2_gauges');
  const fusesDone = state.solvedPuzzles.includes('station_fuses');

  return (
    <g transform={`translate(${offsetX}, 0)`}>
      {/* Metallic Hull Plating & Glowing Deck */}
      <rect width="2400" height="242" fill="#e2e8f0" />
      <rect y="242" width="2400" height="78" fill="#475569" />
      <line x1="0" y1="242" x2="2400" y2="242" stroke="#1e293b" strokeWidth="3" />
      <rect x="0" y="252" width="2400" height="4" fill="#38bdf8" opacity="0.55" />
      {/* Overhead Conduit & Caution Stripe */}
      <rect x="0" y="10" width="2400" height="12" fill="#94a3b8" />
      <line x1="600" y1="0" x2="600" y2="242" stroke="#94a3b8" strokeWidth="3" />
      <line x1="1200" y1="0" x2="1200" y2="242" stroke="#94a3b8" strokeWidth="3" />
      <line x1="1800" y1="0" x2="1800" y2="242" stroke="#94a3b8" strokeWidth="3" />

      {/* NORTH (0..600): Star Map Viewport + Crew Log Terminal */}
      <rect x="45" y="45" width="260" height="165" rx="12" fill="#0f172a" stroke="#475569" strokeWidth="6" />
      {/* Stars & Constellation */}
      <circle cx="95" cy="95" r="3" fill="#fde047" />
      <circle cx="155" cy="78" r="3.5" fill="#38bdf8" />
      <circle cx="215" cy="125" r="3" fill="#fde047" />
      <circle cx="135" cy="155" r="3.5" fill="#f472b6" />
      <circle cx="255" cy="90" r="2.5" fill="#fff" />
      <polyline
        points="95,95 155,78 215,125 135,155"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="1.5"
        strokeDasharray="4 3"
        opacity="0.7"
      />

      {/* Crew Log Terminal */}
      <rect x="355" y="115" width="185" height="127" rx="6" fill="#334155" stroke="#1e293b" strokeWidth="3" />
      <rect x="372" y="130" width="150" height="72" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
      <text x="447" y="162" textAnchor="middle" fill="#38bdf8" fontSize="11" fontFamily="monospace">
        {state.solvedPuzzles.includes('crew_log') ? 'LOG UNLOCKED' : 'KEYCARD REQ'}
      </text>

      {/* EAST (600..1200): Oxygen Gauges + Cryo Pod */}
      <g transform="translate(600, 0)">
        {/* Oxygen Manifold */}
        <rect x="55" y="65" width="250" height="155" rx="10" fill="#cbd5e1" stroke="#475569" strokeWidth="3" />
        {[110, 180, 250].map((cx, i) => (
          <g key={i}>
            <circle cx={cx} cy="135" r="26" fill="#fff" stroke={o2Done ? '#10b981' : '#64748b'} strokeWidth="4" />
            <line x1={cx} y1="135" x2={cx + 14} y2="120" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
            <rect x={cx - 12} y="172" width="24" height="30" rx="3" fill="#0284c7" />
          </g>
        ))}

        {/* Cryo Pod */}
        <rect x="365" y="50" width="160" height="192" rx="18" fill="#94a3b8" stroke="#334155" strokeWidth="4" />
        <rect x="390" y="72" width="110" height="130" rx="12" fill="#bae6fd" opacity="0.85" />
      </g>

      {/* SOUTH (1200..1800): Power Fuses + Solar Monitor + Tool Locker */}
      <g transform="translate(1200, 0)">
        {/* Power Fuses Rack */}
        <rect x="55" y="70" width="175" height="155" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="3" />
        <rect x="78" y="95" width="32" height="100" rx="4" fill="#ef4444" opacity={fusesDone ? 1 : 0.6} />
        <rect x="126" y="95" width="32" height="100" rx="4" fill="#f59e0b" opacity={fusesDone ? 1 : 0.6} />
        <rect x="174" y="95" width="32" height="100" rx="4" fill="#06b6d4" opacity={fusesDone ? 1 : 0.6} />

        {/* Solar Array Monitor */}
        <rect x="265" y="95" width="130" height="95" rx="6" fill="#0f172a" stroke="#64748b" strokeWidth="3" />
        <polyline points="280,160 305,130 330,145 365,112 380,125" fill="none" stroke="#22c55e" strokeWidth="2.5" />

        {/* Tool Locker */}
        <rect x="430" y="65" width="115" height="177" rx="4" fill="#64748b" stroke="#334155" strokeWidth="3" />
        <line x1="487" y1="65" x2="487" y2="242" stroke="#334155" strokeWidth="2" />
      </g>

      {/* WEST (1800..2400): Airlock Bulkhead Door & Panel */}
      <g transform="translate(1800, 0)">
        <rect x="145" y="38" width="310" height="204" rx="14" fill="#475569" stroke="#1e293b" strokeWidth="4" />
        <rect x="175" y="58" width="155" height="184" rx="8" fill="#94a3b8" stroke="#334155" strokeWidth="3" />
        <line x1="252" y1="58" x2="252" y2="242" stroke="#334155" strokeWidth="3" />
        <circle cx="252" cy="145" r="24" fill="#334155" stroke="#cbd5e1" strokeWidth="3" />
        {/* Airlock Keypad */}
        <rect x="358" y="95" width="70" height="100" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
        <circle cx="393" cy="112" r="5" fill={fusesDone ? '#22c55e' : '#ef4444'} />
      </g>
    </g>
  );
}
