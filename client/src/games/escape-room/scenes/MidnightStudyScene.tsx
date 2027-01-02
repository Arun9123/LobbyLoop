import type { RoomSceneBundle, RoomSceneProps } from './types';

function MidnightStudyDefs() {
  return (
    <>
      <style>{`
        @keyframes msFireFlicker {
          0%, 100% { transform: scaleY(1) scaleX(1); opacity: 0.92; }
          35% { transform: scaleY(1.12) scaleX(0.94); opacity: 1; }
          65% { transform: scaleY(0.92) scaleX(1.05); opacity: 0.85; }
        }
        @keyframes msGlowPulse {
          0%, 100% { opacity: 0.42; }
          50% { opacity: 0.62; }
        }
        @keyframes msPendulum {
          0%, 100% { transform: rotate(-11deg); }
          50% { transform: rotate(11deg); }
        }
        @keyframes msRainFall {
          0% { transform: translateY(-18px); opacity: 0; }
          25% { opacity: 0.55; }
          100% { transform: translateY(34px); opacity: 0; }
        }
        @keyframes msGlint {
          0%, 82%, 100% { opacity: 0.25; transform: scale(0.85); }
          90% { opacity: 1; transform: scale(1.25); }
        }
        .ms-fire {
          transform-box: fill-box;
          transform-origin: center bottom;
          animation: msFireFlicker 1.35s ease-in-out infinite;
        }
        .ms-fire-inner {
          transform-box: fill-box;
          transform-origin: center bottom;
          animation: msFireFlicker 0.95s ease-in-out infinite reverse;
        }
        .ms-hearth-glow {
          animation: msGlowPulse 1.8s ease-in-out infinite;
        }
        .ms-pendulum {
          transform-box: fill-box;
          transform-origin: top center;
          animation: msPendulum 2.4s ease-in-out infinite;
        }
        .ms-rain {
          animation: msRainFall 1.7s linear infinite;
        }
        .ms-glint {
          transform-box: fill-box;
          transform-origin: center;
          animation: msGlint 2.8s ease-in-out infinite;
        }
      `}</style>

      {/* Damask Wallpaper & Wainscoting */}
      <linearGradient id="ms-wall-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#261712" />
        <stop offset="55%" stopColor="#3b2319" />
        <stop offset="100%" stopColor="#2a1811" />
      </linearGradient>

      <pattern id="ms-damask" width="36" height="36" patternUnits="userSpaceOnUse">
        <path
          d="M18 4 L24 18 L18 32 L12 18 Z"
          fill="none"
          stroke="#5c3828"
          strokeWidth="0.9"
          opacity="0.32"
        />
        <circle cx="18" cy="18" r="2.2" fill="#6b412e" opacity="0.25" />
        <circle cx="0" cy="0" r="1.5" fill="#6b412e" opacity="0.22" />
        <circle cx="36" cy="0" r="1.5" fill="#6b412e" opacity="0.22" />
      </pattern>

      <linearGradient id="ms-wainscot" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#4c2c1b" />
        <stop offset="100%" stopColor="#2b170e" />
      </linearGradient>

      <linearGradient id="ms-floor-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#3c2214" />
        <stop offset="40%" stopColor="#4f2f1c" />
        <stop offset="100%" stopColor="#28150c" />
      </linearGradient>

      <linearGradient id="ms-wood-mahogany" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#6b341e" />
        <stop offset="50%" stopColor="#4c2313" />
        <stop offset="100%" stopColor="#32150b" />
      </linearGradient>

      <linearGradient id="ms-brass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="45%" stopColor="#d97706" />
        <stop offset="100%" stopColor="#78350f" />
      </linearGradient>

      <linearGradient id="ms-iron" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#475569" />
        <stop offset="50%" stopColor="#1e293b" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>

      <linearGradient id="ms-night-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0b132b" />
        <stop offset="65%" stopColor="#1c2541" />
        <stop offset="100%" stopColor="#2b3a67" />
      </linearGradient>

      <linearGradient id="ms-moon-beam" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
      </linearGradient>

      <radialGradient id="ms-sconce-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fde68a" stopOpacity="0.45" />
        <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
      </radialGradient>

      <radialGradient id="ms-hearth-light" cx="50%" cy="70%" r="60%">
        <stop offset="0%" stopColor="#fb923c" stopOpacity="0.65" />
        <stop offset="50%" stopColor="#ea580c" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
      </radialGradient>

      <linearGradient id="ms-leather" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#881337" />
        <stop offset="55%" stopColor="#651025" />
        <stop offset="100%" stopColor="#3b0814" />
      </linearGradient>

      <linearGradient id="ms-stone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#64748b" />
        <stop offset="50%" stopColor="#475569" />
        <stop offset="100%" stopColor="#334155" />
      </linearGradient>

      <filter id="ms-uv-glow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="2.2" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      <filter id="ms-soft-shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#090503" floodOpacity="0.55" />
      </filter>
    </>
  );
}

/** Small diegetic UV flashlight prop rendered at whichever location the seed selected. */
function HiddenUVFlashlight({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate})`}>
      <rect x="-15" y="-5" width="24" height="10" rx="3" fill="#4c1d95" stroke="#c4b5fd" strokeWidth="1" />
      <rect x="9" y="-6.5" width="8" height="13" rx="2" fill="#a78bfa" stroke="#ede9fe" strokeWidth="1" />
      <circle cx="-6" cy="0" r="2" fill="#38bdf8" />
      {/* Subtle violet glint */}
      <g className="ms-glint" transform="translate(15, -3)">
        <path d="M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3 Z" fill="#ddd6fe" />
      </g>
    </g>
  );
}

function MidnightStudySceneContent({ state, offsetX }: RoomSceneProps) {
  const data = state.puzzleData;
  const clockHour = Number(data.clockHour ?? 3);
  const crimsonIndices = new Set<number>(
    Array.isArray(data.crimsonIndices)
      ? data.crimsonIndices
      : Array.from({ length: Number(data.crimsonBooks ?? 4) }, (_, i) => i)
  );
  const uvSolved = state.solvedPuzzles.includes('uv_painting');
  const shelfSolved = state.solvedPuzzles.includes('bookshelf_secret');
  const deskSolved = state.solvedPuzzles.includes('desk_unlock');
  const safeSolved = state.solvedPuzzles.includes('safe_code');
  const hasUV = state.inventory.includes('uv-flashlight');
  const uvLoc = String(data.uvLocation ?? 'uv-table');
  const hearthStars = Number(data.hearthStars ?? 2);

  const hourAngleRad = ((clockHour % 12) * 30 * Math.PI) / 180;
  const hourX = 202 + 20 * Math.sin(hourAngleRad);
  const hourY = 92 - 20 * Math.cos(hourAngleRad);

  return (
    <g transform={`translate(${offsetX}, 0)`}>
      {/* ==================== ROOM ARCHITECTURE SHELL ==================== */}
      <rect width="2400" height="248" fill="url(#ms-wall-grad)" />
      <rect width="2400" height="184" fill="url(#ms-damask)" />

      {/* Crown Molding */}
      <rect width="2400" height="14" fill="#3b2013" />
      <line x1="0" y1="14" x2="2400" y2="14" stroke="#7c472b" strokeWidth="1.5" />
      <line x1="0" y1="18" x2="2400" y2="18" stroke="#1c0d07" strokeWidth="2" />

      {/* Lower Wood Wainscoting */}
      <rect y="184" width="2400" height="64" fill="url(#ms-wainscot)" />
      <rect y="182" width="2400" height="5" fill="#6d3e24" />
      <line x1="0" y1="187" x2="2400" y2="187" stroke="#1e0e08" strokeWidth="1.5" />
      {Array.from({ length: 24 }).map((_, i) => (
        <rect
          key={i}
          x={i * 100 + 14}
          y="196"
          width="72"
          height="40"
          rx="2"
          fill="none"
          stroke="#5c3520"
          strokeWidth="1.5"
          opacity="0.55"
        />
      ))}

      {/* Hardwood Floor + Planks */}
      <rect y="248" width="2400" height="72" fill="url(#ms-floor-grad)" />
      <line x1="0" y1="248" x2="2400" y2="248" stroke="#1a0d07" strokeWidth="3" />
      {[264, 282, 302].map((py) => (
        <line key={py} x1="0" y1={py} x2="2400" y2={py} stroke="#241209" strokeWidth="1" opacity="0.6" />
      ))}

      {/* Ornate Persian Carpet Runner */}
      <g opacity="0.9">
        <polygon points="180,264 560,264 590,310 150,310" fill="#7f1d1d" stroke="#d97706" strokeWidth="2" />
        <polygon points="200,271 540,271 564,303 176,303" fill="none" stroke="#fbbf24" strokeWidth="1" strokeDasharray="6 4" />
        <polygon points="1340,264 1720,264 1750,310 1310,310" fill="#7f1d1d" stroke="#d97706" strokeWidth="2" />
        <polygon points="1360,271 1700,271 1724,303 1336,303" fill="none" stroke="#fbbf24" strokeWidth="1" strokeDasharray="6 4" />
      </g>

      {/* Architectural Corner Pilasters (Wall Dividers) */}
      {[0, 600, 1200, 1800].map((wx) => (
        <g key={wx}>
          <rect x={wx - 6} y="14" width="12" height="234" fill="#2b160d" stroke="#532d1b" strokeWidth="1" />
        </g>
      ))}

      {/* Ambient Wall Sconces */}
      {[542, 1172, 1770].map((sx) => (
        <g key={sx}>
          <circle cx={sx} cy="92" r="54" fill="url(#ms-sconce-glow)" />
          <rect x={sx - 4} y="88" width="8" height="22" rx="2" fill="url(#ms-brass)" />
          <path d={`M${sx - 8} 88 Q${sx} 76 ${sx + 8} 88 Z`} fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
        </g>
      ))}

      {/* ==================== NORTH WALL (0..600) ==================== */}
      <g>
        {/* Arched Rain Window */}
        <g filter="url(#ms-soft-shadow)">
          <path
            d="M32 192 L32 82 A46 46 0 0 1 124 82 L124 192 Z"
            fill="url(#ms-night-sky)"
            stroke="#5c3520"
            strokeWidth="6"
          />
          {/* Full Moon & Clouds */}
          <circle cx="96" cy="74" r="14" fill="#e0f2fe" opacity="0.88" />
          <circle cx="91" cy="70" r="12" fill="#1c2541" opacity="0.22" />
          <ellipse cx="64" cy="108" rx="26" ry="7" fill="#334155" opacity="0.55" />
          {/* Animated Rain Streaks */}
          {[48, 66, 84, 102, 114].map((rx, idx) => (
            <line
              key={rx}
              x1={rx}
              y1={64 + (idx % 3) * 26}
              x2={rx - 4}
              y2={80 + (idx % 3) * 26}
              stroke="#bae6fd"
              strokeWidth="1.2"
              strokeLinecap="round"
              className="ms-rain"
              style={{ animationDelay: `${idx * 0.34}s` }}
            />
          ))}
          {/* Leaded Window Mullions */}
          <line x1="78" y1="38" x2="78" y2="192" stroke="#3b2013" strokeWidth="3.5" />
          <line x1="32" y1="108" x2="124" y2="108" stroke="#3b2013" strokeWidth="3.5" />
          <line x1="32" y1="150" x2="124" y2="150" stroke="#3b2013" strokeWidth="3.5" />
          <rect x="24" y="190" width="108" height="9" rx="2" fill="#4c2c1b" stroke="#26130a" strokeWidth="1" />
        </g>
        {/* Slanted Moonlight Beam */}
        <polygon points="34,192 122,192 220,315 70,315" fill="url(#ms-moon-beam)" pointerEvents="none" />

        {/* Regulator Wall Clock */}
        <g filter="url(#ms-soft-shadow)">
          {/* Lower pendulum wooden case */}
          <rect x="180" y="126" width="44" height="52" rx="4" fill="url(#ms-wood-mahogany)" stroke="#854d0e" strokeWidth="2" />
          <rect x="188" y="132" width="28" height="38" rx="2" fill="#170c07" />
          {/* Swinging brass pendulum */}
          <g className="ms-pendulum">
            <line x1="202" y1="132" x2="202" y2="160" stroke="#fbbf24" strokeWidth="1.8" />
            <circle cx="202" cy="161" r="6" fill="url(#ms-brass)" />
          </g>
          {/* Clock Face */}
          <circle cx="202" cy="92" r="41" fill="url(#ms-wood-mahogany)" stroke="url(#ms-brass)" strokeWidth="4.5" />
          <circle cx="202" cy="92" r="34" fill="#fef9e7" stroke="#b45309" strokeWidth="1.5" />
          {/* 12 Hour Ticks */}
          {Array.from({ length: 12 }).map((_, idx) => {
            const a = (idx * 30 * Math.PI) / 180;
            const r1 = idx % 3 === 0 ? 25 : 28;
            return (
              <line
                key={idx}
                x1={202 + r1 * Math.sin(a)}
                y1={92 - r1 * Math.cos(a)}
                x2={202 + 31 * Math.sin(a)}
                y2={92 - 31 * Math.cos(a)}
                stroke="#451a03"
                strokeWidth={idx % 3 === 0 ? 2.2 : 1.1}
              />
            );
          })}
          {/* Hour & Minute Hands */}
          <line
            x1="202"
            y1="92"
            x2={hourX}
            y2={hourY}
            stroke="#1e1b18"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <line
            x1="202"
            y1="92"
            x2="202"
            y2="64"
            stroke="#78350f"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="202" cy="92" r="3.5" fill="url(#ms-brass)" />
        </g>

        {/* Gilded Framed Oil Painting */}
        <g filter="url(#ms-soft-shadow)">
          <rect x="284" y="42" width="210" height="138" rx="4" fill="url(#ms-brass)" stroke="#713f12" strokeWidth="2.5" />
          <rect x="294" y="52" width="190" height="118" rx="2" fill="#451a03" />
          {/* Atmospheric Alpine Manor Canvas */}
          <rect x="299" y="57" width="180" height="108" fill="#1e293b" />
          <ellipse cx="389" cy="84" rx="75" ry="26" fill="#334155" opacity="0.6" />
          <circle cx="445" cy="76" r="11" fill="#fde68a" opacity="0.7" />
          {/* Distant & Near Mountains */}
          <polygon points="299,165 344,98 386,138 424,90 479,165" fill="#0f172a" />
          <polygon points="299,165 332,124 368,150 408,118 456,165" fill="#1e293b" />
          {/* Silhouette Manor & Pines */}
          <rect x="372" y="132" width="32" height="22" fill="#090d16" />
          <polygon points="369,132 388,118 407,132" fill="#090d16" />
          <rect x="384" y="140" width="4" height="6" fill="#f59e0b" opacity="0.75" />
          <rect x="394" y="140" width="4" height="6" fill="#f59e0b" opacity="0.75" />

          {/* Glowing UV Markings once revealed */}
          {uvSolved && (
            <g filter="url(#ms-uv-glow)">
              <rect x="299" y="57" width="180" height="108" fill="#7c3aed" opacity="0.16" />
              <text
                x="389"
                y="108"
                textAnchor="middle"
                fill="#e9d5ff"
                fontSize="34"
                fontWeight="800"
                fontFamily="Georgia, serif"
              >
                {data.romanNumeral}
              </text>
              {/* Miniature 3-book sequence pips along bottom edge */}
              {(data.bookOrder as string[] | undefined)?.map((col, i) => {
                const fillMap: Record<string, string> = {
                  crimson: '#fb7185',
                  emerald: '#34d399',
                  gold: '#fbbf24',
                  navy: '#60a5fa',
                };
                return (
                  <g key={col} transform={`translate(${355 + i * 34}, 148)`}>
                    <rect x="-10" y="-8" width="20" height="14" rx="2" fill={fillMap[col] ?? '#c084fc'} stroke="#f3e8ff" strokeWidth="1" />
                    <text y="2.5" textAnchor="middle" fill="#0f172a" fontSize="8.5" fontWeight="800">
                      {i + 1}
                    </text>
                  </g>
                );
              })}
            </g>
          )}
          {/* Brass Nameplate */}
          <rect x="364" y="171" width="50" height="7" rx="1.5" fill="url(#ms-brass)" />
        </g>
      </g>

      {/* ==================== EAST WALL (600..1200) ==================== */}
      <g transform="translate(600, 0)">
        {/* Antique Brass Globe on Walnut Pedestal */}
        <g filter="url(#ms-soft-shadow)">
          <rect x="78" y="212" width="12" height="36" fill="url(#ms-wood-mahogany)" />
          <path d="M58 254 Q84 242 110 254 L106 260 L62 260 Z" fill="#4c2313" stroke="#78350f" strokeWidth="1.5" />
          {/* Brass Meridian Ring */}
          <path d="M56 144 A34 34 0 0 1 112 204" fill="none" stroke="url(#ms-brass)" strokeWidth="4" />
          <circle cx="84" cy="174" r="28" fill="#173357" stroke="#d97706" strokeWidth="2" />
          <defs>
            <clipPath id="ms-globe-clip">
              <circle cx="84" cy="174" r="27" />
            </clipPath>
          </defs>
          <g clipPath="url(#ms-globe-clip)">
            {/* Subtle Latitude & Longitude Graticule */}
            <path d="M57 162 Q84 166 111 162" fill="none" stroke="#93c5fd" strokeWidth="0.6" opacity="0.25" />
            <path d="M57 174 Q84 179 111 174" fill="none" stroke="#93c5fd" strokeWidth="0.7" opacity="0.3" />
            <path d="M57 186 Q84 190 111 186" fill="none" stroke="#93c5fd" strokeWidth="0.6" opacity="0.25" />
            <path d="M84 147 Q71 174 84 201" fill="none" stroke="#93c5fd" strokeWidth="0.6" opacity="0.25" />
            <path d="M84 147 Q98 174 84 201" fill="none" stroke="#93c5fd" strokeWidth="0.6" opacity="0.25" />
            {/* Eurasia, Arabia, India & Southeast Asia */}
            <path
              d="M58 153 Q74 147 94 150 Q107 154 109 162 Q102 165 98 169 Q96 176 92 178 Q90 173 88 169 L83 182 L78 169 Q73 171 69 175 Q64 171 66 165 Q61 163 58 153 Z"
              fill="#d6b87c"
              stroke="#b08f52"
              strokeWidth="0.6"
              opacity="0.92"
            />
            {/* Sri Lanka & Maritime Islands */}
            <circle cx="85.5" cy="184" r="1.2" fill="#d6b87c" opacity="0.9" />
            <ellipse cx="97" cy="180" rx="3" ry="1.3" fill="#d6b87c" opacity="0.88" transform="rotate(15 97 180)" />
            {/* East Africa Coast */}
            <path
              d="M55 168 Q62 170 64 177 Q64 185 59 192 L55 190 Z"
              fill="#d6b87c"
              stroke="#b08f52"
              strokeWidth="0.6"
              opacity="0.88"
            />
            {/* Australia */}
            <path
              d="M95 186 Q102 183 107 188 Q108 194 101 195 Q95 193 95 186 Z"
              fill="#d6b87c"
              stroke="#b08f52"
              strokeWidth="0.6"
              opacity="0.88"
            />
            {/* Spherical Rim Shadow & Specular Highlight */}
            <circle cx="84" cy="174" r="27" fill="none" stroke="#0b1829" strokeWidth="4" opacity="0.32" />
            <ellipse cx="75" cy="162" rx="9" ry="5" fill="#ffffff" opacity="0.16" transform="rotate(-25 75 162)" />
          </g>
          {!hasUV && uvLoc === 'globe' && <HiddenUVFlashlight x={102} y={248} rotate={-14} />}
        </g>

        {/* Secret Alcove Behind Bookcase (revealed once bookshelf_secret is solved!) */}
        {shelfSolved && (
          <g>
            <rect x="172" y="42" width="38" height="214" rx="2" fill="#090503" stroke="#78350f" strokeWidth="2" />
            <rect x="178" y="138" width="24" height="24" rx="3" fill="#1e130c" stroke="#d97706" strokeWidth="1" />
            <circle cx="190" cy="150" r="4" fill="#fbbf24" opacity="0.65" />
          </g>
        )}

        {/* Floor-to-Ceiling Mahogany Bookcase */}
        <g
          transform={shelfSolved ? 'translate(22, 0)' : undefined}
          filter="url(#ms-soft-shadow)"
        >
          {/* Crown Top */}
          <path d="M164 38 L416 38 L410 30 L170 30 Z" fill="#6b341e" stroke="#2c1309" strokeWidth="1.5" />
          {/* Outer Frame */}
          <rect x="170" y="38" width="240" height="220" rx="3" fill="url(#ms-wood-mahogany)" stroke="#2b140b" strokeWidth="2.5" />
          {/* Recessed Backing */}
          <rect x="182" y="50" width="216" height="196" fill="#1a0d08" />
          {/* Shelf Planks */}
          <rect x="180" y="108" width="220" height="7" fill="#5c2d19" stroke="#2b140b" strokeWidth="1" />
          <rect x="180" y="172" width="220" height="7" fill="#5c2d19" stroke="#2b140b" strokeWidth="1" />
          <rect x="180" y="236" width="220" height="10" fill="#5c2d19" stroke="#2b140b" strokeWidth="1" />

          {/* 12 Seeded Books (4 per shelf) matching exact crimsonIndices */}
          {Array.from({ length: 12 }).map((_, i) => {
            const row = Math.floor(i / 4);
            const col = i % 4;
            const isCrimson = crimsonIndices.has(i);
            const bx = 194 + col * 50;
            const by = 60 + row * 64;
            const bh = 46 - (i % 3) * 2;
            const yOffset = 46 - bh;
            return (
              <g key={i} transform={`translate(${bx}, ${by + yOffset})`}>
                <rect
                  width="34"
                  height={bh}
                  rx="2.5"
                  fill={isCrimson ? '#be123c' : '#1d4ed8'}
                  stroke={isCrimson ? '#fda4af' : '#93c5fd'}
                  strokeOpacity="0.35"
                  strokeWidth="1"
                />
                {/* Spine Shading & Gold Bands */}
                <rect width="6" height={bh} rx="2" fill="#000000" opacity="0.24" />
                <line x1="4" y1="8" x2="30" y2="8" stroke="#fbbf24" strokeWidth="1.4" opacity="0.7" />
                <line x1="4" y1={bh - 9} x2="30" y2={bh - 9} stroke="#fbbf24" strokeWidth="1.4" opacity="0.7" />
              </g>
            );
          })}

          {/* 4 Ornate Trigger Volume Medallions along bottom lip */}
          {[
            { x: 208, color: '#e11d48' },
            { x: 262, color: '#059669' },
            { x: 316, color: '#d97706' },
            { x: 370, color: '#2563eb' },
          ].map((b, idx) => (
            <circle key={idx} cx={b.x} cy="241" r="3" fill={b.color} stroke="#fef08a" strokeWidth="0.8" />
          ))}
        </g>

        {/* Tufted Oxblood Chesterfield Wingback Armchair */}
        <g filter="url(#ms-soft-shadow)">
          {/* Wooden Legs */}
          <rect x="454" y="248" width="8" height="18" rx="2" fill="#3b1d10" />
          <rect x="546" y="248" width="8" height="18" rx="2" fill="#3b1d10" />
          {/* Wingback & Cushion */}
          <path
            d="M454 146 Q504 134 554 146 L560 202 L448 202 Z"
            fill="url(#ms-leather)"
            stroke="#3b0814"
            strokeWidth="2"
          />
          {/* Tufting Buttons */}
          {[482, 504, 526].map((tx) => (
            <circle key={tx} cx={tx} cy="170" r="2.2" fill="#2a050d" />
          ))}
          {/* Seat Cushion */}
          <rect x="452" y="200" width="104" height="48" rx="8" fill="#7f1d1d" stroke="#3b0814" strokeWidth="2" />
          <rect x="462" y="206" width="84" height="22" rx="6" fill="#991b1b" />
          {/* Rolled Armrests */}
          <rect x="440" y="190" width="22" height="58" rx="9" fill="#651025" stroke="#3b0814" strokeWidth="2" />
          <rect x="546" y="190" width="22" height="58" rx="9" fill="#651025" stroke="#3b0814" strokeWidth="2" />
          {!hasUV && uvLoc === 'armchair' && <HiddenUVFlashlight x={500} y={214} rotate={12} />}
        </g>
      </g>

      {/* ==================== SOUTH WALL (1200..1800) ==================== */}
      <g transform="translate(1200, 0)">
        {/* Mahogany Side Table + Porcelain Teacup */}
        <g filter="url(#ms-soft-shadow)">
          <rect x="58" y="196" width="10" height="72" fill="#3c1e10" />
          <rect x="150" y="196" width="10" height="72" fill="#3c1e10" />
          <rect x="64" y="246" width="90" height="6" fill="#4c2313" />
          <rect x="46" y="186" width="126" height="14" rx="3" fill="url(#ms-wood-mahogany)" stroke="#2b140b" strokeWidth="1.5" />
          {/* Porcelain Teacup & Saucer */}
          <ellipse cx="140" cy="185" rx="14" ry="3.5" fill="#e2e8f0" />
          <path d="M132 174 L148 174 L145 184 L135 184 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />
          {/* Wax Candle */}
          <rect x="68" y="168" width="9" height="18" rx="1.5" fill="#fef3c7" />
          <ellipse cx="72.5" cy="164" rx="3" ry="5" fill="#fb923c" className="ms-fire" />
          {!hasUV && uvLoc === 'uv-table' && <HiddenUVFlashlight x={102} y={180} rotate={-4} />}
        </g>

        {/* Victorian Writing Desk + Green Banker's Lamp */}
        <g filter="url(#ms-soft-shadow)">
          {/* Banker's Lamp Glow */}
          <circle cx="246" cy="138" r="46" fill="url(#ms-sconce-glow)" />
          {/* Banker's Lamp */}
          <rect x="236" y="156" width="22" height="5" rx="2" fill="url(#ms-brass)" />
          <rect x="245" y="138" width="4" height="18" fill="url(#ms-brass)" />
          <path d="M230 140 Q247 124 264 140 Z" fill="#059669" stroke="#064e3b" strokeWidth="1.5" />

          {/* Inkwell & Feather Quill */}
          <rect x="378" y="151" width="12" height="10" rx="2" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
          <path d="M385 151 Q396 132 406 126 Q398 140 387 151" fill="#f1f5f9" />

          {/* Desk Body */}
          <rect x="206" y="160" width="220" height="14" rx="3" fill="#6b341e" stroke="#2b140b" strokeWidth="2" />
          <rect x="214" y="174" width="60" height="94" fill="url(#ms-wood-mahogany)" stroke="#2b140b" strokeWidth="2" />
          <rect x="358" y="174" width="60" height="94" fill="url(#ms-wood-mahogany)" stroke="#2b140b" strokeWidth="2" />
          {/* Knee Space Backing */}
          <rect x="274" y="174" width="84" height="82" fill="#1b0e08" />

          {/* Side Drawers */}
          {[184, 212, 240].map((dy) => (
            <g key={dy}>
              <rect x="222" y={dy} width="44" height="22" rx="2" fill="#431f11" stroke="#261108" strokeWidth="1" />
              <circle cx="244" cy={dy + 11} r="3" fill="url(#ms-brass)" />
              <rect x="366" y={dy} width="44" height="22" rx="2" fill="#431f11" stroke="#261108" strokeWidth="1" />
              <circle cx="388" cy={dy + 11} r="3" fill="url(#ms-brass)" />
            </g>
          ))}

          {/* Center Locked Drawer (slides open when deskSolved!) */}
          <g transform={deskSolved ? 'translate(0, 10)' : undefined}>
            {deskSolved && (
              <g>
                <rect x="282" y="166" width="68" height="16" fill="#2c150c" stroke="#1c0d07" strokeWidth="1" />
                <rect x="292" y="169" width="48" height="10" rx="1" fill="#fef3c7" opacity="0.9" />
              </g>
            )}
            <rect x="278" y="178" width="76" height="28" rx="2" fill="#542716" stroke="#261108" strokeWidth="1.5" />
            {/* Ornate Brass Escutcheon & Keyhole */}
            <rect x="309" y="185" width="14" height="14" rx="3" fill="url(#ms-brass)" />
            <circle cx="316" cy="190" r="2.2" fill="#1c0d07" />
            <rect x="315" y="191" width="2" height="5" fill="#1c0d07" />
          </g>
        </g>

        {/* Brass Gramophone on Cabinet */}
        <g filter="url(#ms-soft-shadow)">
          <rect x="468" y="198" width="88" height="70" rx="3" fill="url(#ms-wood-mahogany)" stroke="#2b140b" strokeWidth="2" />
          <rect x="478" y="208" width="68" height="50" rx="2" fill="#3a1b0e" stroke="#6d3a22" strokeWidth="1" />
          {/* Turntable Base */}
          <rect x="480" y="182" width="64" height="16" rx="2" fill="#5c2d19" stroke="#2b140b" strokeWidth="1.5" />
          <ellipse cx="512" cy="182" rx="22" ry="4" fill="#0f172a" />
          {/* Sweeping Brass Horn */}
          <path d="M524 182 Q536 164 522 152 L486 130 Q474 148 486 166 L520 162" fill="url(#ms-brass)" stroke="#78350f" strokeWidth="1.5" />
          <ellipse cx="486" cy="148" rx="8" ry="18" fill="#92400e" stroke="#fef08a" strokeWidth="1.5" />
        </g>
      </g>

      {/* ==================== WEST WALL (1800..2400) ==================== */}
      <g transform="translate(1800, 0)">
        {/* Tall Brass Floor Lamp */}
        <g filter="url(#ms-soft-shadow)">
          <circle cx="77" cy="112" r="68" fill="url(#ms-sconce-glow)" />
          <rect x="74" y="122" width="6" height="134" fill="url(#ms-brass)" />
          <ellipse cx="77" cy="258" rx="26" ry="6" fill="url(#ms-brass)" stroke="#78350f" strokeWidth="1.5" />
          {/* Pleated Amber Silk Shade */}
          <polygon points="48,124 106,124 94,80 60,80" fill="#fde68a" stroke="#b45309" strokeWidth="2" />
          <line x1="66" y1="80" x2="60" y2="124" stroke="#d97706" strokeWidth="1" opacity="0.5" />
          <line x1="77" y1="80" x2="77" y2="124" stroke="#d97706" strokeWidth="1" opacity="0.5" />
          <line x1="88" y1="80" x2="94" y2="124" stroke="#d97706" strokeWidth="1" opacity="0.5" />
          {!hasUV && uvLoc === 'lamp' && <HiddenUVFlashlight x={96} y={252} rotate={8} />}
        </g>

        {/* Heavy Victorian Iron & Brass Floor Safe */}
        <g filter="url(#ms-soft-shadow)">
          <rect x="166" y="136" width="160" height="126" rx="8" fill="url(#ms-iron)" stroke="#0f172a" strokeWidth="3" />
          {/* Gold Filigree Border */}
          <rect x="176" y="146" width="140" height="106" rx="4" fill="none" stroke="#d97706" strokeWidth="1.5" opacity="0.8" />
          {/* Hinges */}
          <rect x="162" y="156" width="8" height="22" rx="2" fill="url(#ms-brass)" />
          <rect x="162" y="218" width="8" height="22" rx="2" fill="url(#ms-brass)" />
          {/* Corner Rivets */}
          {[
            [184, 154],
            [308, 154],
            [184, 244],
            [308, 244],
          ].map(([rx, ry], idx) => (
            <circle key={idx} cx={rx} cy={ry} r="2.6" fill="#94a3b8" />
          ))}
          {/* Brass Rotary Combination Dial */}
          <circle cx="246" cy="199" r="30" fill="#0f172a" stroke="url(#ms-brass)" strokeWidth="4" />
          <circle cx="246" cy="199" r="20" fill="#1e293b" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="246" cy="199" r="7" fill="url(#ms-brass)" />
          <polygon points="246,164 242,171 250,171" fill="#ef4444" />
          {/* Golden glow crack if escaped */}
          {safeSolved && (
            <rect x="316" y="142" width="8" height="114" rx="2" fill="#fde047" filter="url(#ms-uv-glow)" />
          )}
        </g>

        {/* Carved Stone Fireplace with Animated Fire & Seeded Hearth Stars */}
        <g filter="url(#ms-soft-shadow)">
          {/* Warm Firelight Spill */}
          <circle cx="470" cy="210" r="105" fill="url(#ms-hearth-light)" className="ms-hearth-glow" />
          {/* Chimney Breast & Pillars */}
          <rect x="388" y="106" width="164" height="156" rx="3" fill="url(#ms-stone)" stroke="#1e293b" strokeWidth="2.5" />
          {/* Mantelpiece */}
          <rect x="376" y="96" width="188" height="16" rx="3" fill="#4c2313" stroke="#261108" strokeWidth="2" />
          {/* Seeded Brass Stars Inlaid on Fireplace Frieze (1..3) */}
          <rect x="412" y="118" width="116" height="24" rx="3" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
          {Array.from({ length: hearthStars }).map((_, idx) => {
            const spacing = 30;
            const startX = 470 - ((hearthStars - 1) * spacing) / 2;
            const sx = startX + idx * spacing;
            return (
              <polygon
                key={idx}
                points={`${sx},122 ${sx + 2.8},128 ${sx + 9},128.5 ${sx + 4.2},132.5 ${sx + 5.6},138.5 ${sx},135 ${sx - 5.6},138.5 ${sx - 4.2},132.5 ${sx - 9},128.5 ${sx - 2.8},128`}
                fill="url(#ms-brass)"
                stroke="#fef08a"
                strokeWidth="0.7"
              />
            );
          })}

          {/* Firebox Opening */}
          <path d="M416 262 L416 176 Q470 156 524 176 L524 262 Z" fill="#0c0a09" stroke="#1e293b" strokeWidth="3" />
          {/* Stacked Firewood Logs */}
          <rect x="434" y="242" width="72" height="10" rx="4" fill="#451a03" transform="rotate(-6 470 247)" />
          <rect x="438" y="246" width="66" height="10" rx="4" fill="#291206" transform="rotate(5 470 251)" />

          {/* Animated Layered Flames */}
          <g className="ms-fire">
            <path d="M446 246 Q452 204 470 184 Q488 204 494 246 Z" fill="#ea580c" />
            <path d="M438 246 Q442 220 456 208 Q464 224 462 246 Z" fill="#f97316" />
            <path d="M478 246 Q482 218 494 206 Q502 224 498 246 Z" fill="#f97316" />
          </g>
          <g className="ms-fire-inner">
            <path d="M456 246 Q462 214 470 200 Q478 214 484 246 Z" fill="#fde047" />
          </g>

          {/* Hearth Floor Slab */}
          <rect x="372" y="256" width="196" height="12" rx="2" fill="#475569" stroke="#1e293b" strokeWidth="1.5" />
        </g>
      </g>
    </g>
  );
}

export const midnightStudyScene: RoomSceneBundle = {
  Defs: MidnightStudyDefs,
  Scene: MidnightStudySceneContent,
};
