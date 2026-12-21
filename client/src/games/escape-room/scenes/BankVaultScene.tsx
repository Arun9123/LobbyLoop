import type { EscapeRoomState } from '../types';

interface SceneProps {
  state: EscapeRoomState;
  offsetX: number;
}

export function BankVaultScene({ state, offsetX }: SceneProps) {
  const lasersDisarmed = state.solvedPuzzles.includes('laser_grid');

  return (
    <g transform={`translate(${offsetX}, 0)`}>
      {/* Reinforced Concrete/Steel Walls & Tiled Vault Floor */}
      <rect width="2400" height="240" fill="#e2e8f0" />
      <rect y="240" width="2400" height="80" fill="#94a3b8" />
      <line x1="0" y1="240" x2="2400" y2="240" stroke="#475569" strokeWidth="3" />
      {/* Overhead Security Conduit */}
      <rect x="0" y="12" width="2400" height="8" fill="#64748b" />
      {/* Wall Seam Dividers */}
      <line x1="600" y1="0" x2="600" y2="240" stroke="#94a3b8" strokeWidth="3" />
      <line x1="1200" y1="0" x2="1200" y2="240" stroke="#94a3b8" strokeWidth="3" />
      <line x1="1800" y1="0" x2="1800" y2="240" stroke="#94a3b8" strokeWidth="3" />

      {/* NORTH (0..600): Security Desk + CCTV Monitor + Laser Mirror Grid */}
      <rect x="45" y="185" width="165" height="60" rx="4" fill="#475569" stroke="#334155" strokeWidth="2.5" />
      {/* CCTV Monitor */}
      <rect x="70" y="95" width="115" height="80" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="4" />
      <rect x="80" y="105" width="95" height="55" rx="2" fill="#064e3b" />
      <circle cx="95" cy="118" r="3" fill="#ef4444" />
      <text x="128" y="138" textAnchor="middle" fill="#34d399" fontSize="11" fontFamily="monospace">
        CAM-04
      </text>

      {/* Laser Mirror Grid */}
      <rect x="330" y="55" width="210" height="175" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="3" />
      {!lasersDisarmed && (
        <g opacity="0.85">
          <line x1="345" y1="85" x2="525" y2="145" stroke="#ef4444" strokeWidth="2.5" />
          <line x1="525" y1="145" x2="345" y2="205" stroke="#ef4444" strokeWidth="2.5" />
        </g>
      )}
      <circle cx="360" cy="85" r="7" fill="#94a3b8" />
      <circle cx="510" cy="145" r="7" fill="#94a3b8" />
      <circle cx="360" cy="205" r="7" fill="#94a3b8" />

      {/* EAST (600..1200): Safety Deposit Box Wall + Blueprint Table */}
      <g transform="translate(600, 0)">
        <rect x="65" y="50" width="240" height="185" rx="6" fill="#64748b" stroke="#334155" strokeWidth="3" />
        {Array.from({ length: 12 }).map((_, i) => {
          const row = Math.floor(i / 4);
          const col = i % 4;
          return (
            <g key={i}>
              <rect
                x={80 + col * 54}
                y={64 + row * 54}
                width="46"
                height="44"
                rx="3"
                fill="#cbd5e1"
                stroke="#475569"
                strokeWidth="2"
              />
              <circle cx={114 + col * 54} cy={86 + row * 54} r="3" fill="#334155" />
            </g>
          );
        })}

        {/* Blueprint Drafting Table */}
        <rect x="360" y="175" width="180" height="70" rx="4" fill="#475569" stroke="#334155" strokeWidth="2.5" />
        <rect x="385" y="150" width="130" height="25" rx="2" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="2" />
      </g>

      {/* SOUTH (1200..1800): Guard Locker + Alarm Panel + Filing Cabinet */}
      <g transform="translate(1200, 0)">
        {/* Guard Locker */}
        <rect x="65" y="60" width="110" height="180" rx="4" fill="#475569" stroke="#334155" strokeWidth="3" />
        <line x1="120" y1="60" x2="120" y2="240" stroke="#334155" strokeWidth="2" />
        <rect x="80" y="80" width="25" height="6" fill="#1e293b" />
        <rect x="135" y="80" width="25" height="6" fill="#1e293b" />

        {/* Alarm Panel */}
        <rect x="245" y="90" width="105" height="90" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="3" />
        <circle cx="297" cy="118" r="12" fill={lasersDisarmed ? '#22c55e' : '#ef4444'} />
        <rect x="265" y="142" width="64" height="22" rx="3" fill="#0f172a" />

        {/* Filing Cabinet */}
        <rect x="415" y="100" width="120" height="140" rx="4" fill="#64748b" stroke="#334155" strokeWidth="3" />
        <rect x="430" y="114" width="90" height="32" rx="2" fill="#94a3b8" />
        <rect x="430" y="154" width="90" height="32" rx="2" fill="#94a3b8" />
        <rect x="430" y="194" width="90" height="32" rx="2" fill="#94a3b8" />
      </g>

      {/* WEST (1800..2400): Massive Circular Steel Vault Door */}
      <g transform="translate(1800, 0)">
        <rect x="145" y="38" width="310" height="202" rx="14" fill="#475569" stroke="#1e293b" strokeWidth="4" />
        <circle cx="280" cy="139" r="78" fill="#cbd5e1" stroke="#334155" strokeWidth="6" />
        <circle cx="280" cy="139" r="56" fill="#94a3b8" stroke="#475569" strokeWidth="3" />
        {/* Vault Wheel Spokes */}
        <line x1="238" y1="139" x2="322" y2="139" stroke="#1e293b" strokeWidth="5" />
        <line x1="280" y1="97" x2="280" y2="181" stroke="#1e293b" strokeWidth="5" />
        <circle cx="280" cy="139" r="14" fill="#334155" />
        {/* Keypad */}
        <rect x="385" y="105" width="52" height="72" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
      </g>
    </g>
  );
}
