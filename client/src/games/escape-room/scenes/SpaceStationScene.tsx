import type { RoomSceneBundle, RoomSceneProps } from './types';

function SpaceStationDefs() {
  return (
    <>
      <style>{`
        @keyframes ssTwinkle {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 1; }
        }
        @keyframes ssStrobe {
          0%, 100% { opacity: 0.22; }
          50% { opacity: 0.85; }
        }
        @keyframes ssEkgScroll {
          0% { stroke-dashoffset: 120; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes ssGlint {
          0%, 82%, 100% { opacity: 0.25; transform: scale(0.85); }
          90% { opacity: 1; transform: scale(1.25); }
        }
        .ss-twinkle {
          animation: ssTwinkle 2.8s ease-in-out infinite;
        }
        .ss-strobe {
          animation: ssStrobe 1.35s ease-in-out infinite;
        }
        .ss-ekg {
          stroke-dasharray: 120;
          animation: ssEkgScroll 2.8s linear infinite;
        }
        .ss-glint {
          transform-box: fill-box;
          transform-origin: center;
          animation: ssGlint 2.5s ease-in-out infinite;
        }
      `}</style>

      {/* Orbital Ceramic-Titanium Bulkhead */}
      <linearGradient id="ss-wall-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1e293b" />
        <stop offset="45%" stopColor="#334155" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>

      {/* Deck Floor & Recessed LED Track */}
      <linearGradient id="ss-floor-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0f172a" />
        <stop offset="50%" stopColor="#1e293b" />
        <stop offset="100%" stopColor="#020617" />
      </linearGradient>

      <pattern id="ss-deck-grid" width="32" height="16" patternUnits="userSpaceOnUse">
        <rect width="32" height="16" fill="none" stroke="#334155" strokeWidth="0.9" opacity="0.45" />
      </pattern>

      {/* Deep Space Nebula Backdrop */}
      <radialGradient id="ss-nebula" cx="35%" cy="40%" r="70%">
        <stop offset="0%" stopColor="#4c1d95" stopOpacity="0.85" />
        <stop offset="45%" stopColor="#1e1b4b" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#020617" />
      </radialGradient>

      <linearGradient id="ss-hull-panel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#cbd5e1" />
        <stop offset="50%" stopColor="#94a3b8" />
        <stop offset="100%" stopColor="#475569" />
      </linearGradient>

      <linearGradient id="ss-cryo-glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.72" />
        <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#0284c7" stopOpacity="0.55" />
      </linearGradient>

      <radialGradient id="ss-alert-red" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ef4444" stopOpacity="0.65" />
        <stop offset="60%" stopColor="#dc2626" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
      </radialGradient>

      <radialGradient id="ss-alert-cyan" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.52" />
        <stop offset="60%" stopColor="#0284c7" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
      </radialGradient>

      <filter id="ss-shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#020617" floodOpacity="0.6" />
      </filter>

      <filter id="ss-glow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="2.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </>
  );
}

/** Diegetic Crew Keycard glinting wherever the seed hid it. */
function HiddenCrewKeycard({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate})`}>
      <rect x="-13" y="-8" width="26" height="16" rx="2.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.3" />
      <rect x="-9" y="-4" width="6" height="5" rx="1" fill="#fbbf24" />
      <line x1="0" y1="-2" x2="9" y2="-2" stroke="#7dd3fc" strokeWidth="1.4" />
      <line x1="0" y1="2.5" x2="7" y2="2.5" stroke="#a78bfa" strokeWidth="1.4" />
      <g className="ss-glint" transform="translate(11, -7)">
        <path d="M0 -4.5 L1.2 -1.2 L4.5 0 L1.2 1.2 L0 4.5 L-1.2 1.2 L-4.5 0 L-1.2 -1.2 Z" fill="#e0f2fe" />
      </g>
    </g>
  );
}

const FUSE_PALETTE: Record<string, { fill: string; stroke: string }> = {
  red: { fill: '#ef4444', stroke: '#fca5a5' },
  amber: { fill: '#f59e0b', stroke: '#fde68a' },
  cyan: { fill: '#06b6d4', stroke: '#a5f3fc' },
};

function SpaceStationSceneContent({ state, offsetX }: RoomSceneProps) {
  const data = state.puzzleData;
  const logSolved = state.solvedPuzzles.includes('crew_log');
  const o2Solved = state.solvedPuzzles.includes('o2_gauges');
  const fusesSolved = state.solvedPuzzles.includes('station_fuses');
  const airlockSolved = state.solvedPuzzles.includes('airlock_code');
  const hasKeycard = state.inventory.includes('crew-keycard');
  const keycardLoc = String(data.keycardLocation ?? 'cryo-pod');

  const starSector = Number(data.starSector ?? 4);
  const o2Target = (data.o2Target as number[] | undefined) ?? [2, 2, 2];
  const fuseOrder = (data.fuseOrder as string[] | undefined) ?? ['red', 'amber', 'cyan'];

  return (
    <g transform={`translate(${offsetX}, 0)`}>
      {/* ==================== ORBITAL MODULE ARCHITECTURE ==================== */}
      <rect width="2400" height="248" fill="url(#ss-wall-grad)" />

      {/* Angled Sci-Fi Ribbing & Modular Wall Panels */}
      {Array.from({ length: 12 }).map((_, i) => (
        <g key={i}>
          <path
            d={`M${i * 200 + 16} 34 L${i * 200 + 184} 34 L${i * 200 + 194} 44 L${i * 200 + 194} 236 L${i * 200 + 6} 236 L${i * 200 + 6} 44 Z`}
            fill="none"
            stroke="#475569"
            strokeWidth="1.2"
            opacity="0.45"
          />
        </g>
      ))}

      {/* Ceiling Conduit Track & Warning Strobes (RED ALERT -> CYAN NOMINAL when o2Solved!) */}
      <rect y="0" width="2400" height="28" fill="#0f172a" />
      <line x1="0" y1="28" x2="2400" y2="28" stroke="#475569" strokeWidth="2" />
      {[300, 900, 1500, 2100].map((sx) => (
        <g key={sx}>
          <circle
            cx={sx}
            cy="28"
            r="72"
            fill={o2Solved ? 'url(#ss-alert-cyan)' : 'url(#ss-alert-red)'}
            className={o2Solved ? undefined : 'ss-strobe'}
          />
          <rect
            x={sx - 34}
            y="18"
            width="68"
            height="7"
            rx="3.5"
            fill={o2Solved ? '#38bdf8' : '#ef4444'}
            filter="url(#ss-glow)"
          />
        </g>
      ))}

      {/* Metallic Deck Floor + Glowing Guide Strip */}
      <rect y="248" width="2400" height="72" fill="url(#ss-floor-grad)" />
      <rect y="248" width="2400" height="72" fill="url(#ss-deck-grid)" />
      <rect
        y="256"
        width="2400"
        height="3.5"
        fill={fusesSolved ? '#10b981' : o2Solved ? '#38bdf8' : '#f43f5e'}
        opacity="0.7"
      />

      {/* Structural Airframe Arch Dividers */}
      {[0, 600, 1200, 1800].map((wx) => (
        <g key={wx}>
          <rect x={wx - 9} y="28" width="18" height="220" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
          <line x1={wx} y1="28" x2={wx} y2="248" stroke="#64748b" strokeWidth="1.2" opacity="0.55" />
        </g>
      ))}

      {/* ==================== NORTH WALL (0..600) ==================== */}
      <g>
        {/* Panoramic Orbital Star Map Viewport */}
        <g filter="url(#ss-shadow)">
          <rect x="42" y="44" width="266" height="168" rx="14" fill="#1e293b" stroke="#64748b" strokeWidth="4" />
          <rect x="52" y="54" width="246" height="148" rx="8" fill="url(#ss-nebula)" stroke="#0f172a" strokeWidth="2" />

          {/* Distant Planet Limb */}
          <path d="M52 184 Q158 148 298 188 L298 202 L52 202 Z" fill="#1e3a8a" opacity="0.55" />
          <path d="M52 184 Q158 148 298 188" fill="none" stroke="#38bdf8" strokeWidth="1.8" opacity="0.7" />

          {/* Twinkling Background Starfield */}
          {[
            [74, 76, 1.6, '0s'],
            [118, 66, 1.2, '0.7s'],
            [196, 72, 1.8, '1.3s'],
            [262, 82, 1.4, '0.4s'],
            [274, 134, 1.5, '1.9s'],
            [86, 148, 1.2, '1.1s'],
          ].map(([cx, cy, r, delay], idx) => (
            <circle
              key={idx}
              cx={Number(cx)}
              cy={Number(cy)}
              r={Number(r)}
              fill="#f8fafc"
              className="ss-twinkle"
              style={{ animationDelay: String(delay) }}
            />
          ))}

          {/* Holographic Constellation Linked in Seeded Fuse Order! */}
          <g opacity={o2Solved ? 1 : 0.35}>
            <polyline
              points="106,102 174,84 242,126"
              fill="none"
              stroke="#a78bfa"
              strokeWidth="1.8"
              strokeDasharray="5 3"
            />
            {[
              { cx: 106, cy: 102 },
              { cx: 174, cy: 84 },
              { cx: 242, cy: 126 },
            ].map((pt, idx) => {
              const colKey = fuseOrder[idx] ?? 'cyan';
              const pal = FUSE_PALETTE[colKey] ?? FUSE_PALETTE.cyan;
              return (
                <g key={idx} filter="url(#ss-glow)">
                  <circle cx={pt.cx} cy={pt.cy} r="7" fill={pal.fill} stroke={pal.stroke} strokeWidth="1.6" />
                  <text
                    x={pt.cx}
                    y={pt.cy + 3}
                    textAnchor="middle"
                    fill="#0f172a"
                    fontSize="7.5"
                    fontWeight="900"
                    fontFamily="monospace"
                  >
                    {idx + 1}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Viewport HUD Overlay */}
          <text x="64" y="70" fill="#7dd3fc" fontSize="8.5" fontWeight="800" fontFamily="monospace">
            SECTOR 0{starSector}
          </text>
          <text x="286" y="70" textAnchor="end" fill={o2Solved ? '#34d399' : '#f87171'} fontSize="8" fontWeight="800" fontFamily="monospace">
            {o2Solved ? 'NAV SYNCED' : 'FROST ALERT'}
          </text>
        </g>

        {/* Commander Crew Log Terminal */}
        <g filter="url(#ss-shadow)">
          {/* Sloped Console Base */}
          <polygon points="352,248 368,194 532,194 548,248" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" />
          <rect x="360" y="108" width="180" height="88" rx="8" fill="#334155" stroke="#64748b" strokeWidth="2.5" />
          <rect x="372" y="118" width="156" height="66" rx="4" fill="#060c18" stroke={logSolved ? '#34d399' : '#38bdf8'} strokeWidth="2" />
          <text
            x="450"
            y="142"
            textAnchor="middle"
            fill={logSolved ? '#34d399' : '#38bdf8'}
            fontSize="9.5"
            fontWeight="800"
            fontFamily="monospace"
          >
            {logSolved ? 'CREW LOG OPEN' : 'KEYCARD LOCK'}
          </text>
          <text
            x="450"
            y="162"
            textAnchor="middle"
            fill={logSolved ? '#a7f3d0' : '#64748b'}
            fontSize="10"
            fontWeight="700"
            fontFamily="monospace"
          >
            {logSolved ? `O2: ${o2Target.join(' - ')}` : 'SWIPE RFID'}
          </text>
          {/* Glowing Card Reader Slot */}
          <rect x="418" y="206" width="64" height="10" rx="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
          <circle cx="496" cy="211" r="3.5" fill={logSolved ? '#10b981' : '#f59e0b'} />
        </g>
      </g>

      {/* ==================== EAST WALL (600..1200) ==================== */}
      <g transform="translate(600, 0)">
        {/* Pressurized 3-Cylinder Oxygen Manifold */}
        <g filter="url(#ss-shadow)">
          <rect x="46" y="58" width="258" height="178" rx="10" fill="#1e293b" stroke="#64748b" strokeWidth="3" />
          <rect x="60" y="68" width="230" height="20" rx="4" fill="#0f172a" />
          <text x="72" y="81" fill="#94a3b8" fontSize="8.5" fontWeight="800" fontFamily="monospace">
            O2 PRESSURIZATION BAY
          </text>
          <circle cx="278" cy="78" r="4.5" fill={o2Solved ? '#10b981' : '#ef4444'} />

          {/* 3 Glass Pressure Cylinders */}
          {[96, 175, 254].map((cx, idx) => {
            const level = o2Solved ? o2Target[idx] : 1;
            const fillH = level * 32;
            const fillY = 212 - fillH;
            return (
              <g key={idx}>
                <rect x={cx - 24} y="102" width="48" height="114" rx="12" fill="#090d16" stroke="#475569" strokeWidth="2.5" />
                <rect
                  x={cx - 19}
                  y={fillY}
                  width="38"
                  height={fillH}
                  rx="8"
                  fill={o2Solved ? '#10b981' : '#0284c7'}
                  opacity="0.82"
                />
                {/* Measurement Ticks */}
                {[126, 158, 190].map((ty) => (
                  <line key={ty} x1={cx - 18} y1={ty} x2={cx - 8} y2={ty} stroke="#e2e8f0" strokeWidth="1.2" opacity="0.6" />
                ))}
                {/* Top Pressure Cap */}
                <rect x={cx - 14} y="94" width="28" height="10" rx="3" fill="#94a3b8" />
                <text x={cx} y="229" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontWeight="800" fontFamily="monospace">
                  T{idx + 1}: L{level}
                </text>
              </g>
            );
          })}
        </g>

        {/* Frosted Cryo-Stasis Pod with Live Vitals EKG */}
        <g filter="url(#ss-shadow)">
          <rect x="364" y="48" width="168" height="200" rx="22" fill="url(#ss-hull-panel)" stroke="#1e293b" strokeWidth="3.5" />
          <rect x="386" y="68" width="124" height="136" rx="14" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="2.5" />
          {/* Cryo Glass Sheen & Silhouette */}
          <ellipse cx="448" cy="108" rx="18" ry="20" fill="#0369a1" opacity="0.65" />
          <path d="M418 192 Q448 134 478 192 Z" fill="#0369a1" opacity="0.55" />
          <rect x="386" y="68" width="124" height="136" rx="14" fill="url(#ss-cryo-glass)" />
          {/* Live EKG Vitals Monitor along Bottom Base */}
          <rect x="392" y="212" width="112" height="24" rx="4" fill="#020617" stroke="#334155" strokeWidth="1.5" />
          <polyline
            points="398,224 416,224 422,216 428,232 434,220 440,224 468,224 474,216 480,232 486,224 498,224"
            fill="none"
            stroke="#34d399"
            strokeWidth="1.8"
            className="ss-ekg"
          />
          {!hasKeycard && keycardLoc === 'cryo-pod' && (
            <HiddenCrewKeycard x={488} y={240} rotate={-8} />
          )}
        </g>
      </g>

      {/* ==================== SOUTH WALL (1200..1800) ==================== */}
      <g transform="translate(1200, 0)">
        {/* Constellation Power Fuses Rack */}
        <g filter="url(#ss-shadow)">
          <rect x="48" y="66" width="184" height="166" rx="10" fill="#1e293b" stroke="#64748b" strokeWidth="3" />
          <rect x="62" y="76" width="156" height="20" rx="4" fill="#0f172a" />
          <text x="72" y="89" fill="#94a3b8" fontSize="8" fontWeight="800" fontFamily="monospace">
            REACTOR FUSE BUS
          </text>
          <circle cx="206" cy="86" r="4" fill={fusesSolved ? '#10b981' : '#ef4444'} />

          {[0, 1, 2].map((slotIdx) => {
            const bx = 66 + slotIdx * 54;
            const colKey = fusesSolved ? fuseOrder[slotIdx] : null;
            const pal = colKey ? FUSE_PALETTE[colKey] : null;
            return (
              <g key={slotIdx}>
                <rect x={bx} y="108" width="40" height="106" rx="6" fill="#090d16" stroke="#334155" strokeWidth="2" />
                <rect x={bx + 8} y="114" width="24" height="9" rx="2" fill="#b45309" />
                <rect x={bx + 8} y="199" width="24" height="9" rx="2" fill="#b45309" />
                {pal ? (
                  <g filter="url(#ss-glow)">
                    <rect x={bx + 9} y="124" width="22" height="74" rx="4" fill={pal.fill} stroke={pal.stroke} strokeWidth="1.5" />
                    <line x1={bx + 20} y1="130" x2={bx + 20} y2="192" stroke="#ffffff" strokeWidth="2" opacity="0.85" />
                  </g>
                ) : (
                  <line x1={bx + 20} y1="126" x2={bx + 20} y2="196" stroke="#334155" strokeWidth="2" strokeDasharray="4 4" />
                )}
              </g>
            );
          })}
        </g>

        {/* Solar Array Telemetry Monitor */}
        <g filter="url(#ss-shadow)">
          <rect x="264" y="88" width="136" height="108" rx="8" fill="#1e293b" stroke="#64748b" strokeWidth="2.5" />
          <rect x="274" y="98" width="116" height="74" rx="4" fill="#060c18" stroke="#0f766e" strokeWidth="1.5" />
          <text x="282" y="111" fill="#34d399" fontSize="7.5" fontWeight="800" fontFamily="monospace">
            SOLAR ARRAY 94%
          </text>
          <polyline
            points="280,158 302,132 324,146 352,118 382,130"
            fill="none"
            stroke="#22c55e"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="274" y="178" width="116" height="10" rx="2" fill="#0f172a" />
          {!hasKeycard && keycardLoc === 'solar-monitor' && (
            <HiddenCrewKeycard x={332} y={194} rotate={4} />
          )}
        </g>

        {/* Zero-G Tool Locker */}
        <g filter="url(#ss-shadow)">
          <rect x="434" y="64" width="120" height="184" rx="5" fill="#334155" stroke="#0f172a" strokeWidth="2.5" />
          <line x1="494" y1="64" x2="494" y2="248" stroke="#0f172a" strokeWidth="2.5" />
          {/* Magnetic Handle Bars */}
          <rect x="480" y="138" width="5" height="28" rx="2" fill="#38bdf8" />
          <rect x="503" y="138" width="5" height="28" rx="2" fill="#38bdf8" />
          {/* Hazard Accent Strip */}
          <rect x="442" y="74" width="44" height="8" rx="2" fill="#eab308" opacity="0.75" />
          <rect x="502" y="74" width="44" height="8" rx="2" fill="#eab308" opacity="0.75" />
          {!hasKeycard && keycardLoc === 'tool-locker' && (
            <HiddenCrewKeycard x={468} y={232} rotate={-12} />
          )}
        </g>
      </g>

      {/* ==================== WEST WALL (1800..2400) ==================== */}
      <g transform="translate(1800, 0)">
        {/* EVA Spacesuit Alcove (Decoy) */}
        <g filter="url(#ss-shadow)">
          <rect x="38" y="66" width="90" height="182" rx="10" fill="#0f172a" stroke="#475569" strokeWidth="2.5" />
          {/* Pressurized White Suit Silhouette */}
          <circle cx="83" cy="106" r="18" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
          {/* Reflective Gold Helmet Visor */}
          <ellipse cx="83" cy="106" rx="13" ry="10" fill="#d97706" stroke="#fde68a" strokeWidth="1.2" />
          <rect x="64" y="126" width="38" height="54" rx="10" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
          <rect x="74" y="138" width="18" height="14" rx="2" fill="#334155" />
          <circle cx="80" cy="145" r="2" fill="#38bdf8" />
          <circle cx="86" cy="145" r="2" fill="#ef4444" />
          <rect x="66" y="180" width="14" height="48" rx="5" fill="#cbd5e1" />
          <rect x="86" y="180" width="14" height="48" rx="5" fill="#cbd5e1" />
        </g>

        {/* Heavy Twin-Door Orbital Airlock Bulkhead */}
        <g filter="url(#ss-shadow)">
          <rect x="164" y="42" width="370" height="206" rx="16" fill="#1e293b" stroke="#0f172a" strokeWidth="4" />
          <rect x="176" y="54" width="346" height="182" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />

          {/* Airlock Door Bay */}
          <rect x="192" y="66" width="210" height="170" rx="8" fill="#020617" stroke="#475569" strokeWidth="2.5" />
          {/* Left & Right Sliding Blast Doors (part open when airlockSolved!) */}
          <rect
            x={airlockSolved ? 192 : 194}
            y="68"
            width={airlockSolved ? 32 : 101}
            height="166"
            rx="4"
            fill="url(#ss-hull-panel)"
            stroke="#1e293b"
            strokeWidth="2"
          />
          <rect
            x={airlockSolved ? 368 : 299}
            y="68"
            width={airlockSolved ? 32 : 101}
            height="166"
            rx="4"
            fill="url(#ss-hull-panel)"
            stroke="#1e293b"
            strokeWidth="2"
          />

          {/* Center Hydraulic Seal Wheel */}
          {!airlockSolved && (
            <g>
              <circle cx="297" cy="151" r="28" fill="#1e293b" stroke="#cbd5e1" strokeWidth="4" />
              <circle cx="297" cy="151" r="14" fill="#0f172a" stroke={fusesSolved ? '#10b981' : '#ef4444'} strokeWidth="2.5" />
            </g>
          )}

          {/* Hazard Threshold Stripe */}
          <line x1="196" y1="234" x2="398" y2="234" stroke="#eab308" strokeWidth="3.5" strokeDasharray="10 8" />

          {/* Mounted Airlock Override Keypad */}
          <rect
            x="426"
            y="84"
            width="78"
            height="132"
            rx="8"
            fill="#0f172a"
            stroke={fusesSolved ? '#a78bfa' : '#475569'}
            strokeWidth="2.5"
          />
          <rect x="435" y="94" width="60" height="24" rx="3" fill={fusesSolved ? '#1e1b4b' : '#1e293b'} />
          <text
            x="465"
            y="109"
            textAnchor="middle"
            fill={airlockSolved ? '#34d399' : fusesSolved ? '#c4b5fd' : '#64748b'}
            fontSize="8.5"
            fontWeight="800"
            fontFamily="monospace"
          >
            {airlockSolved ? 'CYCLED' : fusesSolved ? 'ONLINE' : 'NO PWR'}
          </text>
          {Array.from({ length: 9 }).map((_, idx) => (
            <rect
              key={idx}
              x={439 + (idx % 3) * 18}
              y={128 + Math.floor(idx / 3) * 18}
              width="13"
              height="12"
              rx="2"
              fill={fusesSolved ? '#334155' : '#1e293b'}
            />
          ))}
          <circle cx="465" cy="198" r="5" fill={fusesSolved ? '#10b981' : '#ef4444'} />
        </g>
      </g>
    </g>
  );
}

export const spaceStationScene: RoomSceneBundle = {
  Defs: SpaceStationDefs,
  Scene: SpaceStationSceneContent,
};
