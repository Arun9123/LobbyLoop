import type { RoomSceneBundle, RoomSceneProps } from './types';

function SubmarineBreachDefs() {
  return (
    <>
      <style>{`
        @keyframes subBlipPulse {
          0%, 100% { opacity: 0.45; transform: scale(0.85); }
          50% { opacity: 1; transform: scale(1.3); }
        }
        @keyframes subKlaxonPulse {
          0%, 100% { opacity: 0.22; }
          50% { opacity: 0.78; }
        }
        @keyframes subSteamHiss {
          0% { transform: translate(0, 0) scale(0.7); opacity: 0.75; }
          100% { transform: translate(0, -34px) scale(1.8); opacity: 0; }
        }
        @keyframes subBubbleRise {
          0% { transform: translateY(22px); opacity: 0; }
          25% { opacity: 0.7; }
          100% { transform: translateY(-48px); opacity: 0; }
        }
        @keyframes subMorseFlash {
          0%, 12%, 24%, 44%, 56%, 100% { opacity: 0.25; }
          6%, 18%, 50% { opacity: 1; }
        }
        @keyframes subGlint {
          0%, 80%, 100% { opacity: 0.3; transform: scale(0.85); }
          90% { opacity: 1; transform: scale(1.25); }
        }
        .sub-blip {
          transform-box: fill-box;
          transform-origin: center;
          animation: subBlipPulse 1.6s ease-in-out infinite;
        }
        .sub-klaxon {
          animation: subKlaxonPulse 1.4s ease-in-out infinite;
        }
        .sub-steam {
          transform-box: fill-box;
          transform-origin: center;
          animation: subSteamHiss 1.25s ease-out infinite;
        }
        .sub-bubble {
          animation: subBubbleRise 3.2s linear infinite;
        }
        .sub-morse-lamp {
          animation: subMorseFlash 2.2s steps(1, end) infinite;
        }
        .sub-glint {
          transform-box: fill-box;
          transform-origin: center;
          animation: subGlint 2.5s ease-in-out infinite;
        }
      `}</style>

      {/* Brushed Steel Hull Wall */}
      <linearGradient id="sub-wall-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1e293b" />
        <stop offset="45%" stopColor="#334155" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>

      {/* Diamond-Plate Steel Deck */}
      <linearGradient id="sub-floor-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1e293b" />
        <stop offset="45%" stopColor="#0f172a" />
        <stop offset="100%" stopColor="#020617" />
      </linearGradient>

      <pattern id="sub-grating" width="24" height="14" patternUnits="userSpaceOnUse">
        <path d="M12 2 L18 7 L12 12 L6 7 Z" fill="none" stroke="#334155" strokeWidth="1" opacity="0.55" />
      </pattern>

      <linearGradient id="sub-pipe-metal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#94a3b8" />
        <stop offset="45%" stopColor="#475569" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>

      <linearGradient id="sub-pipe-vert" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#94a3b8" />
        <stop offset="50%" stopColor="#475569" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>

      <linearGradient id="sub-brass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fde68a" />
        <stop offset="50%" stopColor="#b45309" />
        <stop offset="100%" stopColor="#451a03" />
      </linearGradient>

      <radialGradient id="sub-ocean" cx="45%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#0284c7" />
        <stop offset="55%" stopColor="#0c4a6e" />
        <stop offset="100%" stopColor="#082f49" />
      </radialGradient>

      <radialGradient id="sub-alert-red" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ef4444" stopOpacity="0.65" />
        <stop offset="55%" stopColor="#dc2626" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
      </radialGradient>

      <radialGradient id="sub-alert-green" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#10b981" stopOpacity="0.5" />
        <stop offset="55%" stopColor="#059669" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#059669" stopOpacity="0" />
      </radialGradient>

      <radialGradient id="sub-amber-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fde047" stopOpacity="0.85" />
        <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.32" />
        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
      </radialGradient>

      <linearGradient id="sub-sonar-wedge" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#34d399" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
      </linearGradient>

      <filter id="sub-shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#020617" floodOpacity="0.6" />
      </filter>

      <filter id="sub-glow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="2.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </>
  );
}

/** Diegetic Spare Fuse Core glinting wherever the seed hid it. */
function HiddenFuseCore({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate})`}>
      <rect x="-12" y="-4.5" width="5" height="9" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
      <rect x="-7" y="-4" width="14" height="8" rx="1" fill="#0ea5e9" fillOpacity="0.8" stroke="#bae6fd" strokeWidth="1" />
      <line x1="-5" y1="0" x2="5" y2="0" stroke="#fef08a" strokeWidth="1.6" />
      <rect x="7" y="-4.5" width="5" height="9" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
      <g className="sub-glint" transform="translate(0, -6)">
        <path d="M0 -4.5 L1.2 -1.2 L4.5 0 L1.2 1.2 L0 4.5 L-1.2 1.2 L-4.5 0 L-1.2 -1.2 Z" fill="#e0f2fe" />
      </g>
    </g>
  );
}

const FUSE_HEX: Record<string, { fill: string; glow: string }> = {
  red: { fill: '#ef4444', glow: '#fca5a5' },
  amber: { fill: '#f59e0b', glow: '#fde68a' },
  cyan: { fill: '#06b6d4', glow: '#a5f3fc' },
};

function SubmarineBreachSceneContent({ state, offsetX }: RoomSceneProps) {
  const data = state.puzzleData;
  const valvesSolved = state.solvedPuzzles.includes('valve_puzzle');
  const morseSolved = state.solvedPuzzles.includes('morse_puzzle');
  const fusesSolved = state.solvedPuzzles.includes('fuse_puzzle');
  const hatchSolved = state.solvedPuzzles.includes('hatch_code');
  const hasFuseCore = state.inventory.includes('fuse-core');
  const fuseCoreLoc = String(data.fuseCoreLocation ?? 'toolbox');

  const sonarX = Number(data.sonarX ?? 4);
  const sonarY = Number(data.sonarY ?? 5);
  // Map 1..8 into radar circle (cx=290, cy=124, r=44)
  const blipX = 290 + ((sonarX - 4.5) / 4.2) * 38;
  const blipY = 124 - ((sonarY - 4.5) / 4.2) * 38;

  const fuseOrder = (data.fuseOrder as string[] | undefined) ?? ['red', 'amber', 'cyan'];

  return (
    <g transform={`translate(${offsetX}, 0)`}>
      {/* ==================== SUBMARINE HULL ARCHITECTURE ==================== */}
      <rect width="2400" height="252" fill="url(#sub-wall-grad)" />

      {/* Horizontal Hull Rib & Riveted Steel Plates */}
      <line x1="0" y1="158" x2="2400" y2="158" stroke="#0f172a" strokeWidth="2.5" opacity="0.65" />
      <line x1="0" y1="160" x2="2400" y2="160" stroke="#64748b" strokeWidth="1" opacity="0.4" />
      {Array.from({ length: 12 }).map((_, i) => (
        <g key={i}>
          <line x1={i * 200} y1="36" x2={i * 200} y2="252" stroke="#0f172a" strokeWidth="2" opacity="0.45" />
          {[56, 108, 178, 232].map((ry) => (
            <g key={ry}>
              <circle cx={i * 200 + 8} cy={ry} r="2" fill="#64748b" opacity="0.65" />
              <circle cx={i * 200 + 192} cy={ry} r="2" fill="#64748b" opacity="0.65" />
            </g>
          ))}
        </g>
      ))}

      {/* Overhead Heavy Pipe Run & Hazard Stripe */}
      <rect y="0" width="2400" height="36" fill="#0f172a" />
      <rect y="8" width="2400" height="10" fill="url(#sub-pipe-metal)" />
      <rect y="22" width="2400" height="6" fill="#334155" />
      {/* Hazard Yellow/Black Floor Trim */}
      <rect y="244" width="2400" height="8" fill="#0f172a" />
      <line x1="0" y1="248" x2="2400" y2="248" stroke="#eab308" strokeWidth="3.5" strokeDasharray="14 14" opacity="0.65" />

      {/* Diamond-Plate Steel Floor Deck */}
      <rect y="252" width="2400" height="68" fill="url(#sub-floor-grad)" />
      <rect y="252" width="2400" height="68" fill="url(#sub-grating)" />
      <line x1="0" y1="252" x2="2400" y2="252" stroke="#475569" strokeWidth="2" />

      {/* Heavy Bulkhead Arch Ribs at Wall Boundaries */}
      {[0, 600, 1200, 1800].map((wx) => (
        <g key={wx}>
          <rect x={wx - 9} y="34" width="18" height="218" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
          <line x1={wx} y1="36" x2={wx} y2="250" stroke="#475569" strokeWidth="1.5" />
        </g>
      ))}

      {/* Overhead Klaxon Beacons (RED ALERT -> turns EMERALD once fusesSolved!) */}
      {[300, 900, 1500, 2100].map((kx) => (
        <g key={kx}>
          <circle
            cx={kx}
            cy="34"
            r="74"
            fill={fusesSolved ? 'url(#sub-alert-green)' : 'url(#sub-alert-red)'}
            className={fusesSolved ? undefined : 'sub-klaxon'}
          />
          <rect x={kx - 12} y="24" width="24" height="8" rx="2" fill="#334155" />
          <path
            d={`M${kx - 8} 32 L${kx + 8} 32 L${kx + 6} 41 Q${kx} 45 ${kx - 6} 41 Z`}
            fill={fusesSolved ? '#10b981' : '#ef4444'}
            stroke="#0f172a"
            strokeWidth="1.5"
          />
        </g>
      ))}

      {/* ==================== NORTH WALL (0..600) ==================== */}
      <g>
        {/* Periscope Column */}
        <g filter="url(#sub-shadow)">
          <rect x="68" y="36" width="24" height="222" fill="url(#sub-pipe-vert)" stroke="#0f172a" strokeWidth="2" />
          {/* Mounting Collars */}
          <rect x="62" y="42" width="36" height="10" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="60" y="242" width="40" height="14" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
          {/* Viewing Eyepiece & Fold-Out Handles */}
          <rect x="44" y="138" width="72" height="10" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
          <rect x="40" y="132" width="9" height="22" rx="3" fill="#0f172a" />
          <rect x="111" y="132" width="9" height="22" rx="3" fill="#0f172a" />
          <circle cx="80" cy="112" r="19" fill="#0f172a" stroke="url(#sub-brass)" strokeWidth="3.5" />
          <circle cx="80" cy="112" r="11" fill="#0369a1" />
          <ellipse cx="76" cy="108" rx="4" ry="2.5" fill="#bae6fd" opacity="0.65" />
          {!hasFuseCore && fuseCoreLoc === 'periscope' && (
            <HiddenFuseCore x={80} y={232} rotate={-10} />
          )}
        </g>

        {/* CRT Sonar Control Console */}
        <g filter="url(#sub-shadow)">
          {/* Console Pedestal Desk */}
          <polygon points="154,252 172,196 408,196 426,252" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" />
          <rect x="172" y="198" width="236" height="22" rx="3" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
          {/* Status Indicator LEDs & Toggle Switches */}
          {[192, 208, 224, 240].map((lx, idx) => (
            <circle
              key={lx}
              cx={lx}
              cy="209"
              r="3.5"
              fill={idx === 0 || valvesSolved ? '#10b981' : idx === 1 ? '#f59e0b' : '#ef4444'}
            />
          ))}
          <rect x="330" y="204" width="62" height="10" rx="2" fill="#0f172a" />
          <text x="361" y="211.5" textAnchor="middle" fill="#38bdf8" fontSize="7" fontWeight="700" fontFamily="monospace">
            X:{sonarX} Y:{sonarY}
          </text>

          {/* CRT Monitor Housing */}
          <rect x="174" y="54" width="232" height="142" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="3" />
          <rect x="188" y="66" width="204" height="118" rx="8" fill="#021814" stroke="#0f766e" strokeWidth="2" />

          {/* Radar Concentric Rings & Crosshairs */}
          <g stroke="#10b981" strokeOpacity="0.45" fill="none">
            <circle cx="290" cy="124" r="46" strokeWidth="1.4" />
            <circle cx="290" cy="124" r="30" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx="290" cy="124" r="15" strokeWidth="1" />
            <line x1="244" y1="124" x2="336" y2="124" strokeWidth="1" />
            <line x1="290" y1="78" x2="290" y2="170" strokeWidth="1" />
          </g>

          {/* Animated Sweeping Sonar Beam */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 290 124"
              to="360 290 124"
              dur="4.2s"
              repeatCount="indefinite"
            />
            <path d="M290 124 L250.2 101 A46 46 0 0 1 290 78 Z" fill="url(#sub-sonar-wedge)" />
            <line x1="290" y1="124" x2="290" y2="78" stroke="#6ee7b7" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Live Seeded Target Blip */}
          <circle cx={blipX} cy={blipY} r="5" fill="#34d399" className="sub-blip" filter="url(#sub-glow)" />
          <circle cx={blipX} cy={blipY} r="2" fill="#ecfdf5" />

          {/* Corner Telemetry Text */}
          <text x="196" y="80" fill="#34d399" fontSize="8" fontFamily="monospace" fontWeight="700">
            SONAR-04
          </text>
          <text x="384" y="177" textAnchor="end" fill="#5eead4" fontSize="8" fontFamily="monospace">
            DEPTH 320M
          </text>
        </g>

        {/* Reinforced Abyssal Porthole */}
        <g filter="url(#sub-shadow)">
          <circle cx="510" cy="120" r="48" fill="url(#sub-brass)" stroke="#1e293b" strokeWidth="3" />
          <circle cx="510" cy="120" r="37" fill="url(#sub-ocean)" stroke="#0f172a" strokeWidth="2.5" />
          {/* Rising Ocean Bubbles */}
          {[
            { cx: 496, cy: 132, r: 3, delay: '0s' },
            { cx: 518, cy: 138, r: 2.2, delay: '1.1s' },
            { cx: 508, cy: 142, r: 4, delay: '2.1s' },
          ].map((b, i) => (
            <circle
              key={i}
              cx={b.cx}
              cy={b.cy}
              r={b.r}
              fill="none"
              stroke="#bae6fd"
              strokeWidth="1.2"
              className="sub-bubble"
              style={{ animationDelay: b.delay }}
            />
          ))}
          {/* Glass Highlight */}
          <path d="M484 102 Q502 88 524 94" fill="none" stroke="#e0f2fe" strokeWidth="2.5" strokeLinecap="round" opacity="0.35" />
          {/* 8 Perimeter Bronze Bolts */}
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i * 45 * Math.PI) / 180;
            return (
              <circle
                key={i}
                cx={510 + 42.5 * Math.cos(a)}
                cy={120 + 42.5 * Math.sin(a)}
                r="2.4"
                fill="#451a03"
                stroke="#fde68a"
                strokeWidth="0.6"
              />
            );
          })}
        </g>
      </g>

      {/* ==================== EAST WALL (600..1200) ==================== */}
      <g transform="translate(600, 0)">
        {/* Analog Hull Pressure Gauge (needle moves from RED DANGER -> GREEN SAFE!) */}
        <g filter="url(#sub-shadow)">
          <rect x="72" y="154" width="12" height="98" fill="url(#sub-pipe-vert)" />
          <circle cx="78" cy="122" r="38" fill="url(#sub-brass)" stroke="#0f172a" strokeWidth="2.5" />
          <circle cx="78" cy="122" r="31" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
          {/* Green Safe Arc & Red Danger Arc */}
          <path d="M56 134 A24 24 0 0 1 78 98" fill="none" stroke="#10b981" strokeWidth="5" strokeLinecap="round" />
          <path d="M78 98 A24 24 0 0 1 100 134" fill="none" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
          {/* Gauge Needle */}
          <line
            x1="78"
            y1="122"
            x2={valvesSolved ? 62 : 98}
            y2={valvesSolved ? 108 : 112}
            stroke="#0f172a"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="78" cy="122" r="4.5" fill="#dc2626" />
          <text x="78" y="144" textAnchor="middle" fill="#334155" fontSize="8" fontWeight="800" fontFamily="monospace">
            {valvesSolved ? '190 PSI' : '480 PSI'}
          </text>
        </g>

        {/* Ballast Pipe Manifold & 3 Spoked Color Valves */}
        <g filter="url(#sub-shadow)">
          {/* Horizontal Main Pipe & Flanges */}
          <rect x="150" y="144" width="290" height="22" rx="4" fill="url(#sub-pipe-metal)" stroke="#0f172a" strokeWidth="2" />
          {[162, 252, 338, 426].map((fx) => (
            <rect key={fx} x={fx} y="139" width="8" height="32" rx="2" fill="#475569" stroke="#0f172a" strokeWidth="1.5" />
          ))}

          {/* 3 Vertical Pipe Risers */}
          {[210, 295, 380].map((px) => (
            <rect key={px} x={px - 8} y="66" width="16" height="170" rx="3" fill="url(#sub-pipe-vert)" stroke="#0f172a" strokeWidth="1.5" />
          ))}

          {/* Animated Steam Leak (Active until valve_puzzle is solved!) */}
          {!valvesSolved && (
            <g pointerEvents="none">
              {[0, 0.4, 0.8].map((delay, i) => (
                <circle
                  key={i}
                  cx={295 + (i - 1) * 5}
                  cy="132"
                  r="11"
                  fill="#e2e8f0"
                  className="sub-steam"
                  style={{ animationDelay: `${delay}s` }}
                />
              ))}
            </g>
          )}

          {/* 3 Spoked Wheel Valves */}
          {[
            { cx: 210, fill: '#dc2626', rim: '#fca5a5', label: 'R', open: valvesSolved && Boolean(data.valveTarget?.red) },
            { cx: 295, fill: '#d97706', rim: '#fde68a', label: 'A', open: valvesSolved && Boolean(data.valveTarget?.amber) },
            { cx: 380, fill: '#0891b2', rim: '#a5f3fc', label: 'C', open: valvesSolved && Boolean(data.valveTarget?.cyan) },
          ].map((v) => (
            <g key={v.cx} transform={`translate(${v.cx}, 155) rotate(${v.open ? 45 : 0})`}>
              <circle r="28" fill="none" stroke={v.fill} strokeWidth="7" />
              <circle r="28" fill="none" stroke={v.rim} strokeWidth="1.5" strokeDasharray="8 8" opacity="0.8" />
              <line x1="-24" y1="0" x2="24" y2="0" stroke={v.fill} strokeWidth="5" />
              <line x1="0" y1="-24" x2="0" y2="24" stroke={v.fill} strokeWidth="5" />
              <circle r="9" fill="#1e293b" stroke={v.rim} strokeWidth="2" />
            </g>
          ))}
        </g>

        {/* Heavy Red Steel Toolbox */}
        <g filter="url(#sub-shadow)">
          <path d="M498 196 L498 186 Q516 180 534 186 L534 196" fill="none" stroke="#94a3b8" strokeWidth="4" />
          <rect x="468" y="196" width="96" height="62" rx="5" fill="#b91c1c" stroke="#450a0a" strokeWidth="2.5" />
          <rect x="468" y="196" width="96" height="20" rx="4" fill="#dc2626" stroke="#450a0a" strokeWidth="2" />
          {/* Steel Latches */}
          <rect x="488" y="211" width="10" height="12" rx="1.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
          <rect x="534" y="211" width="10" height="12" rx="1.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
          {!hasFuseCore && fuseCoreLoc === 'toolbox' && (
            <HiddenFuseCore x={516} y={191} rotate={6} />
          )}
        </g>
      </g>

      {/* ==================== SOUTH WALL (1200..1800) ==================== */}
      <g transform="translate(1200, 0)">
        {/* Caged Maritime Morse Signal Beacon */}
        <g filter="url(#sub-shadow)">
          {/* Wall Mount Backplate & Conduit */}
          <rect x="114" y="74" width="92" height="148" rx="10" fill="#1e293b" stroke="#475569" strokeWidth="2.5" />
          <rect x="128" y="194" width="64" height="18" rx="3" fill="#0f172a" stroke="#334155" strokeWidth="1" />
          <text
            x="160"
            y="206"
            textAnchor="middle"
            fill={morseSolved ? '#34d399' : valvesSolved ? '#fbbf24' : '#64748b'}
            fontSize="8"
            fontWeight="800"
            fontFamily="monospace"
          >
            {morseSolved ? 'DECODED' : valvesSolved ? 'TX LIVE' : 'OFFLINE'}
          </text>

          {/* Beacon Glow Halo when powered */}
          {valvesSolved && (
            <circle
              cx="160"
              cy="134"
              r="56"
              fill="url(#sub-amber-glow)"
              className={morseSolved ? undefined : 'sub-morse-lamp'}
            />
          )}

          {/* Glass Beacon Dome */}
          <circle
            cx="160"
            cy="134"
            r="34"
            fill={valvesSolved ? '#f59e0b' : '#334155'}
            stroke="#94a3b8"
            strokeWidth="3"
          />
          <circle
            cx="160"
            cy="134"
            r="22"
            fill={valvesSolved ? '#fef08a' : '#1e293b'}
            className={valvesSolved && !morseSolved ? 'sub-morse-lamp' : undefined}
          />
          {/* Brass Protective Wire Cage */}
          <g stroke="url(#sub-brass)" strokeWidth="2.5" fill="none">
            <circle cx="160" cy="134" r="38" />
            <line x1="122" y1="134" x2="198" y2="134" />
            <line x1="160" y1="96" x2="160" y2="172" />
          </g>
        </g>

        {/* High-Voltage Circuit Fuse Panel */}
        <g filter="url(#sub-shadow)">
          <rect x="314" y="64" width="210" height="170" rx="10" fill="#1e293b" stroke="#64748b" strokeWidth="3" />
          {/* Header Plate */}
          <rect x="328" y="74" width="182" height="22" rx="4" fill="#0f172a" />
          <text x="340" y="88" fill="#94a3b8" fontSize="8.5" fontWeight="800" fontFamily="monospace">
            FUSE BUS 400V
          </text>
          <circle cx="496" cy="85" r="4.5" fill={fusesSolved ? '#10b981' : '#ef4444'} />

          {/* 3 Glass Cartridge Bays */}
          {[0, 1, 2].map((slotIdx) => {
            const bx = 336 + slotIdx * 62;
            const colorKey = fusesSolved ? fuseOrder[slotIdx] : null;
            const c = colorKey ? FUSE_HEX[colorKey] : null;
            return (
              <g key={slotIdx}>
                <rect x={bx} y="108" width="42" height="108" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="2" />
                {/* Copper Clips */}
                <rect x={bx + 8} y="114" width="26" height="10" rx="2" fill="#b45309" />
                <rect x={bx + 8} y="200" width="26" height="10" rx="2" fill="#b45309" />
                {/* Seated Glowing Cartridge once solved */}
                {c ? (
                  <g filter="url(#sub-glow)">
                    <rect x={bx + 10} y="124" width="22" height="76" rx="4" fill={c.fill} stroke={c.glow} strokeWidth="1.5" />
                    <line x1={bx + 21} y1="130" x2={bx + 21} y2="194" stroke="#ffffff" strokeWidth="2" opacity="0.85" />
                  </g>
                ) : (
                  <line x1={bx + 21} y1="126" x2={bx + 21} y2="198" stroke="#334155" strokeWidth="2" strokeDasharray="4 4" />
                )}
              </g>
            );
          })}
        </g>
      </g>

      {/* ==================== WEST WALL (1800..2400) ==================== */}
      <g transform="translate(1800, 0)">
        {/* Heavy Emergency Submarine Escape Hatch */}
        <g filter="url(#sub-shadow)">
          {/* Outer Reinforced Coaming Frame */}
          <rect x="118" y="54" width="296" height="200" rx="24" fill="#334155" stroke="#0f172a" strokeWidth="4" />
          <rect x="130" y="66" width="272" height="176" rx="18" fill="#1e293b" stroke="#64748b" strokeWidth="2" />

          {/* Heavy Hatch Door & 6-Spoke Locking Wheel */}
          <circle cx="224" cy="156" r="64" fill="#334155" stroke="#94a3b8" strokeWidth="4" />
          <circle cx="224" cy="156" r="46" fill="#0f172a" stroke="#475569" strokeWidth="2.5" />
          <g transform={`translate(224, 156) rotate(${hatchSolved ? 60 : 0})`}>
            <circle r="38" fill="none" stroke="#cbd5e1" strokeWidth="6" />
            {[0, 60, 120].map((deg) => (
              <line
                key={deg}
                x1="-36"
                y1="0"
                x2="36"
                y2="0"
                stroke="#94a3b8"
                strokeWidth="4.5"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle r="11" fill="#475569" stroke="#e2e8f0" strokeWidth="2" />
          </g>

          {/* Mounted Digital Override Keypad */}
          <rect x="322" y="96" width="68" height="118" rx="8" fill="#0f172a" stroke={fusesSolved ? '#38bdf8' : '#475569'} strokeWidth="2.5" />
          {/* Screen Display */}
          <rect x="330" y="106" width="52" height="24" rx="3" fill={fusesSolved ? '#064e3b' : '#1e293b'} />
          <text
            x="356"
            y="121"
            textAnchor="middle"
            fill={fusesSolved ? '#34d399' : '#64748b'}
            fontSize="8.5"
            fontWeight="800"
            fontFamily="monospace"
          >
            {hatchSolved ? 'OPEN' : fusesSolved ? 'READY' : 'NO PWR'}
          </text>
          {/* Mini Keypad Grid */}
          {Array.from({ length: 9 }).map((_, idx) => (
            <rect
              key={idx}
              x={333 + (idx % 3) * 16}
              y={140 + Math.floor(idx / 3) * 16}
              width="12"
              height="11"
              rx="2"
              fill={fusesSolved ? '#334155' : '#1e293b'}
            />
          ))}
          <circle cx="356" cy="200" r="4" fill={fusesSolved ? '#10b981' : '#ef4444'} />
        </g>

        {/* Slatted Steel Bulkhead Air Vent */}
        <g filter="url(#sub-shadow)">
          <rect x="464" y="86" width="92" height="88" rx="6" fill="#475569" stroke="#0f172a" strokeWidth="2.5" />
          <rect x="472" y="94" width="76" height="72" rx="3" fill="#0f172a" />
          {!hasFuseCore && fuseCoreLoc === 'hull-vent' && (
            <HiddenFuseCore x={510} y={148} rotate={-6} />
          )}
          {/* Vent Louvers */}
          {[104, 118, 132, 146, 158].map((ly) => (
            <rect key={ly} x="476" y={ly} width="68" height="5" rx="1.5" fill="#64748b" opacity="0.88" />
          ))}
        </g>
      </g>
    </g>
  );
}

export const submarineBreachScene: RoomSceneBundle = {
  Defs: SubmarineBreachDefs,
  Scene: SubmarineBreachSceneContent,
};
