export function YatzyDieSvg({
  value,
  held = false,
  size = 44,
}: {
  value: number;
  held?: boolean;
  size?: number;
}) {
  const pips: Record<number, Array<[number, number]>> = {
    1: [[22, 22]],
    2: [[13, 13], [31, 31]],
    3: [[13, 13], [22, 22], [31, 31]],
    4: [[13, 13], [31, 13], [13, 31], [31, 31]],
    5: [[13, 13], [31, 13], [22, 22], [13, 31], [31, 31]],
    6: [[13, 11], [31, 11], [13, 22], [31, 22], [13, 33], [31, 33]],
  };

  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="40"
        height="40"
        rx="10"
        fill={held ? '#FEF3C7' : '#FFFFFF'}
        stroke={held ? '#F59E0B' : '#CBD5E1'}
        strokeWidth={held ? '3' : '2.2'}
      />
      {(pips[value] ?? []).map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3.6" fill={held ? '#92400E' : '#0F172A'} />
      ))}
    </svg>
  );
}

export function YatzyCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="yatzy-bg" x1="0" y1="0" x2="160" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B45A34" />
          <stop offset="100%" stopColor="#8C3E21" />
        </linearGradient>
      </defs>
      {/* Warm terracotta backdrop filling full viewport */}
      <rect width="160" height="120" fill="url(#yatzy-bg)" />

      {/* Smaller tilted cream scorecard shifted down-right, covering top-right & bottom-right cleanly */}
      <g transform="translate(104, 78) rotate(-20) scale(0.85)">
        {/* Card body */}
        <rect x="-59" y="-60" width="169" height="200" rx="14" fill="#FDF3DF" stroke="#E7D4B5" strokeWidth="2" />

        {/* Vertical connecting lane bars */}
        <rect x="2" y="-46" width="5" height="176" rx="2.5" fill="#E8C9A2" />
        <rect x="40" y="-46" width="5" height="176" rx="2.5" fill="#E8C9A2" />

        {/* Row 1: Die 1 (Ones) + Red + Sky 3 */}
        <rect x="-49" y="-47" width="32" height="32" rx="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.8" />
        <circle cx="-33" cy="-31" r="3.4" fill="#1E293B" />
        <rect x="-12" y="-47" width="32" height="32" rx="7" fill="#EF4444" />
        <rect x="26" y="-47" width="32" height="32" rx="7" fill="#0EA5E9" />
        <text x="42" y="-24.5" textAnchor="middle" fill="#FFFFFF" fontSize="17" fontWeight="900">
          3
        </text>

        {/* Row 2: Die 2 (Twos) + Red 4 + Sky */}
        <rect x="-49" y="-9" width="32" height="32" rx="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.8" />
        <circle cx="-40" cy="0" r="3" fill="#1E293B" />
        <circle cx="-26" cy="14" r="3" fill="#1E293B" />
        <rect x="-12" y="-9" width="32" height="32" rx="7" fill="#EF4444" />
        <text x="4" y="13.5" textAnchor="middle" fill="#FFFFFF" fontSize="17" fontWeight="900">
          4
        </text>
        <rect x="26" y="-9" width="32" height="32" rx="7" fill="#0EA5E9" />

        {/* Row 3: Die 3 (Threes) + Red 9 + Sky 6 */}
        <rect x="-49" y="29" width="32" height="32" rx="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.8" />
        <circle cx="-41" cy="37" r="2.8" fill="#1E293B" />
        <circle cx="-33" cy="45" r="2.8" fill="#1E293B" />
        <circle cx="-25" cy="53" r="2.8" fill="#1E293B" />
        <rect x="-12" y="29" width="32" height="32" rx="7" fill="#EF4444" />
        <text x="4" y="51.5" textAnchor="middle" fill="#FFFFFF" fontSize="17" fontWeight="900">
          9
        </text>
        <rect x="26" y="29" width="32" height="32" rx="7" fill="#0EA5E9" />
        <text x="42" y="51.5" textAnchor="middle" fill="#FFFFFF" fontSize="17" fontWeight="900">
          6
        </text>

        {/* Row 4 extending past the bottom edge */}
        <rect x="-49" y="67" width="32" height="32" rx="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.8" />
        <circle cx="-40" cy="76" r="2.7" fill="#1E293B" />
        <circle cx="-26" cy="76" r="2.7" fill="#1E293B" />
        <circle cx="-40" cy="90" r="2.7" fill="#1E293B" />
        <circle cx="-26" cy="90" r="2.7" fill="#1E293B" />
        <rect x="-12" y="67" width="32" height="32" rx="7" fill="#EF4444" />
        <rect x="26" y="67" width="32" height="32" rx="7" fill="#0EA5E9" />

        {/* Subtle divider separating upper and lower scorecard sections */}
        <line x1="66" y1="-48" x2="66" y2="112" stroke="#E2C7A2" strokeWidth="2" />

        {/* Right-side Lower Section badges (3x, 4x, Full House, Straight) */}
        <rect x="74" y="-47" width="30" height="32" rx="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.6" />
        <text x="89" y="-25.5" textAnchor="middle" fill="#1E293B" fontSize="13.5" fontWeight="900">
          3×
        </text>

        <rect x="74" y="-9" width="30" height="32" rx="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.6" />
        <text x="89" y="12.5" textAnchor="middle" fill="#1E293B" fontSize="13.5" fontWeight="900">
          4×
        </text>

        {/* Full House icon */}
        <rect x="74" y="29" width="30" height="32" rx="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.6" />
        <path d="M81 46 L89 39 L97 46 V53 H91.5 V48 H86.5 V53 H81 Z" fill="#1E293B" />

        {/* Small Straight ascending bars */}
        <rect x="74" y="67" width="30" height="32" rx="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.6" />
        <rect x="80" y="86" width="3.5" height="6" rx="1" fill="#1E293B" />
        <rect x="85" y="82" width="3.5" height="10" rx="1" fill="#1E293B" />
        <rect x="90" y="78" width="3.5" height="14" rx="1" fill="#1E293B" />
        <rect x="95" y="74" width="3.5" height="18" rx="1" fill="#1E293B" />
      </g>
    </svg>
  );
}
