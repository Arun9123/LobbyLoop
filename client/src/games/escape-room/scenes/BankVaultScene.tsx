import type { RoomSceneBundle, RoomSceneProps } from './types';

function BankVaultDefs() {
  return (
    <>
      <style>{`
        @keyframes bvLaserHum {
          0%, 100% { opacity: 0.72; }
          50% { opacity: 1; }
        }
        @keyframes bvAlarmBlink {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; }
        }
        @keyframes bvCamPan {
          0%, 100% { transform: rotate(-16deg); }
          50% { transform: rotate(16deg); }
        }
        @keyframes bvScanline {
          0% { transform: translateY(0px); }
          100% { transform: translateY(48px); }
        }
        @keyframes bvGlint {
          0%, 82%, 100% { opacity: 0.28; transform: scale(0.85); }
          90% { opacity: 1; transform: scale(1.25); }
        }
        .bv-laser {
          animation: bvLaserHum 1.1s ease-in-out infinite;
        }
        .bv-alarm {
          animation: bvAlarmBlink 1.2s ease-in-out infinite;
        }
        .bv-cam {
          transform-box: fill-box;
          transform-origin: top center;
          animation: bvCamPan 5s ease-in-out infinite;
        }
        .bv-scan {
          animation: bvScanline 2.6s linear infinite;
        }
        .bv-glint {
          transform-box: fill-box;
          transform-origin: center;
          animation: bvGlint 2.6s ease-in-out infinite;
        }
      `}</style>

      {/* Brushed Titanium Vault Wall */}
      <linearGradient id="bv-wall-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1e293b" />
        <stop offset="45%" stopColor="#334155" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>

      {/* Polished Dark Marble Floor */}
      <linearGradient id="bv-floor-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0f172a" />
        <stop offset="50%" stopColor="#1e293b" />
        <stop offset="100%" stopColor="#090d16" />
      </linearGradient>

      <pattern id="bv-marble" width="80" height="40" patternUnits="userSpaceOnUse">
        <rect width="80" height="40" fill="none" stroke="#334155" strokeWidth="1" opacity="0.45" />
        <path d="M8 32 Q28 18 52 24 T76 10" fill="none" stroke="#64748b" strokeWidth="0.7" opacity="0.22" />
      </pattern>

      <linearGradient id="bv-steel-light" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#e2e8f0" />
        <stop offset="45%" stopColor="#94a3b8" />
        <stop offset="100%" stopColor="#475569" />
      </linearGradient>

      <linearGradient id="bv-steel-dark" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#475569" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>

      <linearGradient id="bv-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#eab308" />
        <stop offset="100%" stopColor="#a16207" />
      </linearGradient>

      <radialGradient id="bv-led-cone" cx="50%" cy="0%" r="75%">
        <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.26" />
        <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.07" />
        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
      </radialGradient>

      <radialGradient id="bv-red-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ef4444" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
      </radialGradient>

      <radialGradient id="bv-emerald-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#10b981" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
      </radialGradient>

      <filter id="bv-shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#020617" floodOpacity="0.6" />
      </filter>

      <filter id="bv-neon" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="2.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </>
  );
}

/** Rolled cyan architectural Vault Blueprint rendered at its seeded location. */
function HiddenBlueprintScroll({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate})`}>
      <rect x="-18" y="-5" width="36" height="10" rx="4" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="1.2" />
      <ellipse cx="-16" cy="0" rx="2.5" ry="4.8" fill="#dbeafe" stroke="#3b82f6" strokeWidth="0.9" />
      <rect x="-2" y="-5.5" width="4" height="11" rx="1" fill="#f8fafc" />
      <g className="bv-glint" transform="translate(12, -5)">
        <path d="M0 -4.5 L1.2 -1.2 L4.5 0 L1.2 1.2 L0 4.5 L-1.2 1.2 L-4.5 0 L-1.2 -1.2 Z" fill="#bfdbfe" />
      </g>
    </g>
  );
}

const MIRROR_ROT: Record<number, number> = { 1: -45, 2: 0, 3: 45 };

function BankVaultSceneContent({ state, offsetX }: RoomSceneProps) {
  const data = state.puzzleData;
  const lasersDisarmed = state.solvedPuzzles.includes('laser_grid');
  const alarmBypassed = state.solvedPuzzles.includes('alarm_bypass');
  const vaultOpened = state.solvedPuzzles.includes('vault_code');
  const hasBlueprint = state.inventory.includes('vault-blueprint');
  const hasKeycard = state.inventory.includes('vault-keycard');
  const bpLoc = String(data.blueprintLocation ?? 'blueprint');
  const camSector = Number(data.camSector ?? 4);
  const boxDigit = Number(data.boxDigit ?? 3);
  const targetMirrors = (data.targetMirrors as number[] | undefined) ?? [1, 2, 3];

  return (
    <g transform={`translate(${offsetX}, 0)`}>
      {/* ==================== VAULT ARCHITECTURE SHELL ==================== */}
      <rect width="2400" height="248" fill="url(#bv-wall-grad)" />

      {/* Architectural Reinforced Wall Panels & Brushed Horizontal Grooves */}
      {Array.from({ length: 16 }).map((_, i) => (
        <rect
          key={i}
          x={i * 150 + 8}
          y="24"
          width="134"
          height="214"
          rx="3"
          fill="none"
          stroke="#475569"
          strokeWidth="1.2"
          opacity="0.4"
        />
      ))}

      {/* Ceiling Security Beam & Recessed LED Light Strips */}
      <rect y="0" width="2400" height="22" fill="#0f172a" />
      {[300, 900, 1500, 2100].map((lx) => (
        <g key={lx}>
          <ellipse cx={lx} cy="24" rx="185" ry="125" fill="url(#bv-led-cone)" pointerEvents="none" />
          <rect x={lx - 68} y="15" width="136" height="5" rx="2" fill="#e0f2fe" opacity="0.88" />
        </g>
      ))}

      {/* Steel Baseboard Trim */}
      <rect y="240" width="2400" height="8" fill="#0f172a" />
      <line x1="0" y1="241" x2="2400" y2="241" stroke="#64748b" strokeWidth="1.2" />

      {/* Polished Marble Vault Floor */}
      <rect y="248" width="2400" height="72" fill="url(#bv-floor-grad)" />
      <rect y="248" width="2400" height="72" fill="url(#bv-marble)" />

      {/* Titanium Corner Pilasters */}
      {[0, 600, 1200, 1800].map((wx) => (
        <g key={wx}>
          <rect x={wx - 8} y="22" width="16" height="226" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
          <line x1={wx} y1="22" x2={wx} y2="248" stroke="#64748b" strokeWidth="1" opacity="0.5" />
        </g>
      ))}

      {/* ==================== NORTH WALL (0..600) ==================== */}
      <g>
        {/* Overhead Sweeping Dome Camera */}
        <g transform="translate(244, 22)">
          <rect x="-14" y="0" width="28" height="8" rx="2" fill="#334155" />
          <g className="bv-cam">
            <path d="M-11 8 A11 11 0 0 0 11 8 Z" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
            <circle cx="0" cy="13" r="3.2" fill="#38bdf8" />
            <circle cx="5" cy="10" r="1.5" fill="#ef4444" className="bv-alarm" />
          </g>
        </g>

        {/* Security Console Desk */}
        <g filter="url(#bv-shadow)">
          <rect x="44" y="192" width="168" height="12" rx="3" fill="#475569" stroke="#0f172a" strokeWidth="2" />
          <rect x="52" y="204" width="152" height="52" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
          <rect x="64" y="214" width="128" height="32" rx="2" fill="#0f172a" opacity="0.65" />
          {/* Keyboard */}
          <rect x="82" y="186" width="66" height="6" rx="1.5" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
          {!hasBlueprint && bpLoc === 'security-desk' && (
            <HiddenBlueprintScroll x={176} y={187} rotate={-8} />
          )}
        </g>

        {/* Mounted Dual-Feed CCTV Monitor */}
        <g filter="url(#bv-shadow)">
          <rect x="118" y="170" width="20" height="22" fill="#334155" />
          <rect x="64" y="84" width="128" height="90" rx="7" fill="#0f172a" stroke="#64748b" strokeWidth="3" />
          <rect x="74" y="94" width="108" height="66" rx="3" fill="#021f18" stroke="#0f766e" strokeWidth="1.5" />
          {/* Animated Scanline Bar */}
          <rect x="74" y="98" width="108" height="5" fill="#34d399" opacity="0.14" className="bv-scan" />
          {/* REC Blinking Dot */}
          <circle cx="84" cy="104" r="3" fill="#ef4444" className="bv-alarm" />
          <text x="92" y="107" fill="#a7f3d0" fontSize="7.5" fontWeight="700" fontFamily="monospace">
            CAM-04 REC
          </text>
          <text x="128" y="128" textAnchor="middle" fill="#34d399" fontSize="14" fontWeight="900" fontFamily="monospace">
            SEC-0{camSector}
          </text>
          <text x="128" y="146" textAnchor="middle" fill="#5eead4" fontSize="8.5" fontWeight="700" fontFamily="monospace">
            BOX #{boxDigit} AJAR
          </text>
        </g>

        {/* Optical Laser Mirror Chamber */}
        <g filter="url(#bv-shadow)">
          <rect x="312" y="54" width="228" height="182" rx="10" fill="#0f172a" stroke="#64748b" strokeWidth="3" />
          {/* Subtle Optical Grid Background */}
          <rect x="324" y="66" width="204" height="158" rx="5" fill="#060c18" stroke="#1e293b" strokeWidth="1.5" />
          {[375, 426, 477].map((gx) => (
            <line key={gx} x1={gx} y1="66" x2={gx} y2="224" stroke="#1e293b" strokeWidth="1" />
          ))}
          {[106, 145, 184].map((gy) => (
            <line key={gy} x1="324" y1={gy} x2="528" y2={gy} stroke="#1e293b" strokeWidth="1" />
          ))}

          {/* Emitter & Receiver Diodes */}
          <rect x="320" y="88" width="12" height="18" rx="2" fill={lasersDisarmed ? '#10b981' : '#ef4444'} />
          <rect x="520" y="186" width="12" height="18" rx="2" fill={lasersDisarmed ? '#10b981' : '#475569'} />

          {/* Active Shimmering Red Laser Beams (or Calm Emerald Alignment once disarmed) */}
          {!lasersDisarmed ? (
            <g className="bv-laser" filter="url(#bv-neon)">
              <polyline
                points="332,97 492,97 362,145 492,195 332,195"
                fill="none"
                stroke="#ef4444"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="332,97 492,97 362,145 492,195 332,195"
                fill="none"
                stroke="#fecaca"
                strokeWidth="1"
              />
            </g>
          ) : (
            <g opacity="0.85" filter="url(#bv-neon)">
              <polyline
                points="332,97 492,97 362,145 492,195 520,195"
                fill="none"
                stroke="#10b981"
                strokeWidth="2.2"
                strokeDasharray="6 4"
              />
            </g>
          )}

          {/* 3 Optical Mirror Pedestals */}
          {[
            { cx: 492, cy: 97, rot: lasersDisarmed ? MIRROR_ROT[targetMirrors[0]] : -20 },
            { cx: 362, cy: 145, rot: lasersDisarmed ? MIRROR_ROT[targetMirrors[1]] : 25 },
            { cx: 492, cy: 195, rot: lasersDisarmed ? MIRROR_ROT[targetMirrors[2]] : -30 },
          ].map((m, idx) => (
            <g key={idx} transform={`translate(${m.cx}, ${m.cy})`}>
              <circle r="11" fill="#1e293b" stroke="#64748b" strokeWidth="1.8" />
              <line
                x1="-9"
                y1="0"
                x2="9"
                y2="0"
                stroke="#38bdf8"
                strokeWidth="3.5"
                strokeLinecap="round"
                transform={`rotate(${m.rot})`}
              />
            </g>
          ))}

          {/* Status Strip */}
          <rect x="384" y="50" width="84" height="14" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1" />
          <text
            x="426"
            y="60"
            textAnchor="middle"
            fill={lasersDisarmed ? '#34d399' : '#f87171'}
            fontSize="7.5"
            fontWeight="800"
            fontFamily="monospace"
          >
            {lasersDisarmed ? 'GRID DISARMED' : 'LASER ACTIVE'}
          </text>
        </g>
      </g>

      {/* ==================== EAST WALL (600..1200) ==================== */}
      <g transform="translate(600, 0)">
        {/* Safety Deposit Box Vault Wall (12 Numbered Brushed-Steel Boxes) */}
        <g filter="url(#bv-shadow)">
          <rect x="50" y="50" width="254" height="192" rx="6" fill="#1e293b" stroke="#64748b" strokeWidth="3" />
          {Array.from({ length: 12 }).map((_, i) => {
            const boxNum = i + 1;
            const row = Math.floor(i / 4);
            const col = i % 4;
            const bx = 62 + col * 60;
            const by = 62 + row * 58;
            const isTargetAjar = boxNum === boxDigit;

            return (
              <g key={boxNum}>
                {/* Recessed Interior if Ajar */}
                {isTargetAjar && (
                  <g>
                    <rect x={bx} y={by} width="50" height="48" rx="3" fill="#090d16" stroke="#14b8a6" strokeWidth="1.5" />
                    {!hasKeycard && (
                      <rect x={bx + 12} y={by + 28} width="24" height="13" rx="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
                    )}
                  </g>
                )}
                {/* Metallic Box Face (shifted slightly if ajar!) */}
                <g transform={isTargetAjar ? 'translate(-4, -5)' : undefined}>
                  <rect
                    x={bx}
                    y={by}
                    width="50"
                    height="48"
                    rx="3"
                    fill={isTargetAjar ? 'url(#bv-gold)' : 'url(#bv-steel-light)'}
                    stroke="#334155"
                    strokeWidth="1.6"
                  />
                  <rect x={bx + 6} y={by + 6} width="20" height="11" rx="1.5" fill="#1e293b" />
                  <text
                    x={bx + 16}
                    y={by + 14}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="7.5"
                    fontWeight="800"
                    fontFamily="monospace"
                  >
                    #{boxNum}
                  </text>
                  <circle cx={bx + 39} cy={by + 25} r="4" fill="#1e293b" stroke="#475569" strokeWidth="1" />
                  <rect x={bx + 38} y={by + 23} width="2" height="5" fill="#94a3b8" />
                </g>
              </g>
            );
          })}

          {/* Laser Perimeter Curtain over Deposit Boxes until lasersDisarmed! */}
          {!lasersDisarmed && (
            <g className="bv-laser" filter="url(#bv-neon)" pointerEvents="none">
              {[86, 144, 202].map((ly) => (
                <line
                  key={ly}
                  x1="48"
                  y1={ly}
                  x2="306"
                  y2={ly}
                  stroke="#ef4444"
                  strokeWidth="2.2"
                  strokeDasharray="10 4"
                />
              ))}
            </g>
          )}
        </g>

        {/* Architect's Drafting Table */}
        <g filter="url(#bv-shadow)">
          {/* Steel A-Frame Legs */}
          <line x1="374" y1="184" x2="362" y2="256" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
          <line x1="526" y1="184" x2="538" y2="256" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
          <line x1="368" y1="228" x2="532" y2="228" stroke="#334155" strokeWidth="4" />
          {/* Tilted Drafting Surface */}
          <polygon points="354,186 546,186 534,140 366,140" fill="#cbd5e1" stroke="#334155" strokeWidth="2.5" />
          <polygon points="368,178 532,178 524,148 376,148" fill="#1e3a8a" opacity="0.22" />
          {/* T-Square Ruler */}
          <rect x="378" y="168" width="90" height="4" rx="1" fill="#475569" />
          {!hasBlueprint && bpLoc === 'blueprint' && (
            <HiddenBlueprintScroll x={454} y={162} rotate={-4} />
          )}
        </g>
      </g>

      {/* ==================== SOUTH WALL (1200..1800) ==================== */}
      <g transform="translate(1200, 0)">
        {/* Twin Steel Guard Lockers */}
        <g filter="url(#bv-shadow)">
          <rect x="52" y="56" width="120" height="196" rx="4" fill="url(#bv-steel-dark)" stroke="#0f172a" strokeWidth="2.5" />
          <line x1="112" y1="56" x2="112" y2="252" stroke="#0f172a" strokeWidth="2.5" />
          {/* Air Louvers */}
          {[72, 80, 88].map((ly) => (
            <g key={ly}>
              <rect x="64" y={ly} width="36" height="3.5" rx="1" fill="#0f172a" />
              <rect x="124" y={ly} width="36" height="3.5" rx="1" fill="#0f172a" />
            </g>
          ))}
          {/* Locker Handles & Padlocks */}
          <rect x="98" y="142" width="5" height="22" rx="1.5" fill="#94a3b8" />
          <rect x="158" y="142" width="5" height="22" rx="1.5" fill="#94a3b8" />
          {!hasBlueprint && bpLoc === 'guard-locker' && (
            <HiddenBlueprintScroll x={136} y={240} rotate={6} />
          )}
        </g>

        {/* Lockdown Alarm & Keycard Swipe Panel */}
        <g filter="url(#bv-shadow)">
          <circle
            cx="296"
            cy="118"
            r="56"
            fill={alarmBypassed ? 'url(#bv-emerald-glow)' : 'url(#bv-red-glow)'}
            className={alarmBypassed ? undefined : 'bv-alarm'}
          />
          <rect x="232" y="84" width="128" height="112" rx="8" fill="#0f172a" stroke="#64748b" strokeWidth="3" />
          {/* Top Beacon Lens */}
          <circle
            cx="296"
            cy="114"
            r="16"
            fill={alarmBypassed ? '#10b981' : lasersDisarmed ? '#f59e0b' : '#ef4444'}
            stroke="#cbd5e1"
            strokeWidth="2.5"
          />
          {/* Digital Status Strip */}
          <rect x="248" y="140" width="96" height="22" rx="3" fill="#1e293b" stroke="#334155" strokeWidth="1" />
          <text
            x="296"
            y="154"
            textAnchor="middle"
            fill={alarmBypassed ? '#34d399' : lasersDisarmed ? '#fbbf24' : '#f87171'}
            fontSize="8.5"
            fontWeight="800"
            fontFamily="monospace"
          >
            {alarmBypassed ? 'BYPASSED' : lasersDisarmed ? 'SWIPE CARD' : 'LOCKDOWN'}
          </text>
          {/* Keycard Swipe Slot */}
          <rect x="262" y="172" width="68" height="12" rx="2" fill="#020617" stroke="#38bdf8" strokeWidth="1.2" />
          <line x1="270" y1="178" x2="322" y2="178" stroke="#38bdf8" strokeWidth="1.5" opacity="0.7" />
        </g>

        {/* 3-Drawer Steel Filing Cabinet */}
        <g filter="url(#bv-shadow)">
          <rect x="424" y="96" width="120" height="156" rx="4" fill="#334155" stroke="#0f172a" strokeWidth="2.5" />
          {[108, 156, 204].map((dy, idx) => (
            <g key={dy} transform={idx === 1 && !hasBlueprint && bpLoc === 'filing-cabinet' ? 'translate(-4, 4)' : undefined}>
              <rect x="436" y={dy} width="96" height="40" rx="2" fill="#475569" stroke="#1e293b" strokeWidth="1.5" />
              {/* Brass Label Plate & Pull Handle */}
              <rect x="470" y={dy + 7} width="28" height="10" rx="1" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
              <rect x="468" y={dy + 25} width="32" height="5" rx="2" fill="#cbd5e1" />
            </g>
          ))}
          {!hasBlueprint && bpLoc === 'filing-cabinet' && (
            <HiddenBlueprintScroll x={484} y={154} rotate={-5} />
          )}
        </g>
      </g>

      {/* ==================== WEST WALL (1800..2400) ==================== */}
      <g transform="translate(1800, 0)">
        {/* Armored Gold Bullion Cart (Decoy) */}
        <g filter="url(#bv-shadow)">
          <rect x="42" y="212" width="94" height="12" rx="3" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="58" cy="242" r="10" fill="#1e293b" stroke="#64748b" strokeWidth="2.5" />
          <circle cx="120" cy="242" r="10" fill="#1e293b" stroke="#64748b" strokeWidth="2.5" />
          <rect x="54" y="224" width="6" height="12" fill="#475569" />
          <rect x="116" y="224" width="6" height="12" fill="#475569" />
          {/* Stacked Gold Bars */}
          {[
            [52, 198],
            [78, 198],
            [104, 198],
            [64, 184],
            [90, 184],
            [77, 170],
          ].map(([gx, gy], idx) => (
            <polygon
              key={idx}
              points={`${gx},${gy + 12} ${gx + 22},${gy + 12} ${gx + 19},${gy} ${gx + 3},${gy}`}
              fill="url(#bv-gold)"
              stroke="#713f12"
              strokeWidth="1"
            />
          ))}
          {/* Bulletproof Polycarbonate Case */}
          <rect x="44" y="148" width="90" height="64" rx="4" fill="#bae6fd" fillOpacity="0.12" stroke="#94a3b8" strokeWidth="1.5" />
        </g>

        {/* Massive Circular Titanium Bank Vault Door */}
        <g filter="url(#bv-shadow)">
          {/* Outer Armored Bulkhead Frame */}
          <rect x="184" y="42" width="352" height="206" rx="16" fill="#1e293b" stroke="#0f172a" strokeWidth="4" />
          <rect x="196" y="54" width="328" height="182" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />

          {/* Heavy Hinge Arms (Left) */}
          <rect x="178" y="88" width="32" height="20" rx="4" fill="url(#bv-steel-light)" stroke="#1e293b" strokeWidth="2" />
          <rect x="178" y="182" width="32" height="20" rx="4" fill="url(#bv-steel-light)" stroke="#1e293b" strokeWidth="2" />

          {/* Status Ring Glow (Red/Amber -> Emerald once alarmBypassed!) */}
          <circle
            cx="326"
            cy="145"
            r="84"
            fill="none"
            stroke={alarmBypassed ? '#10b981' : '#ef4444'}
            strokeWidth="3.5"
            opacity="0.75"
            filter="url(#bv-neon)"
          />

          {/* Circular Titanium Vault Door + Hydraulic Locking Bolts */}
          <circle cx="326" cy="145" r="78" fill="url(#bv-steel-light)" stroke="#1e293b" strokeWidth="5" />
          {/* 8 Perimeter Locking Bolts (retract inward when vaultOpened!) */}
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i * 45 * Math.PI) / 180;
            const dist = vaultOpened ? 60 : 75;
            return (
              <circle
                key={i}
                cx={326 + dist * Math.cos(a)}
                cy={145 + dist * Math.sin(a)}
                r="5.5"
                fill="#0f172a"
                stroke="#e2e8f0"
                strokeWidth="1.5"
              />
            );
          })}

          <circle cx="326" cy="145" r="56" fill="#1e293b" stroke="#64748b" strokeWidth="3" />

          {/* 5-Spoke Titanium Combination Wheel */}
          <g transform={`translate(326, 145) rotate(${vaultOpened ? 72 : 0})`}>
            <circle r="44" fill="none" stroke="url(#bv-steel-light)" strokeWidth="7" />
            {[0, 72, 144, 216, 288].map((deg) => (
              <line
                key={deg}
                x1="0"
                y1="0"
                x2="0"
                y2="-42"
                stroke="#cbd5e1"
                strokeWidth="5"
                strokeLinecap="round"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle r="14" fill="#334155" stroke="#e2e8f0" strokeWidth="2.5" />
            <circle r="5" fill={alarmBypassed ? '#10b981' : '#ef4444'} />
          </g>

          {/* Mounted Security Combination Panel */}
          <rect
            x="436"
            y="92"
            width="68"
            height="108"
            rx="8"
            fill="#0f172a"
            stroke={alarmBypassed ? '#14b8a6' : '#475569'}
            strokeWidth="2.5"
          />
          <rect x="444" y="102" width="52" height="22" rx="3" fill={alarmBypassed ? '#064e3b' : '#1e293b'} />
          <text
            x="470"
            y="116"
            textAnchor="middle"
            fill={alarmBypassed ? '#34d399' : '#f87171'}
            fontSize="8"
            fontWeight="800"
            fontFamily="monospace"
          >
            {vaultOpened ? 'UNLOCKED' : alarmBypassed ? 'READY' : 'LOCKED'}
          </text>
          {Array.from({ length: 9 }).map((_, idx) => (
            <rect
              key={idx}
              x={447 + (idx % 3) * 16}
              y={134 + Math.floor(idx / 3) * 15}
              width="12"
              height="10"
              rx="2"
              fill={alarmBypassed ? '#334155' : '#1e293b'}
            />
          ))}
        </g>
      </g>
    </g>
  );
}

export const bankVaultScene: RoomSceneBundle = {
  Defs: BankVaultDefs,
  Scene: BankVaultSceneContent,
};
