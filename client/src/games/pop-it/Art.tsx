export const POP_IT_ROW_COLORS = [
  { bg: '#F43F5E', light: '#FDA4AF', dark: '#BE123C', popped: '#FFE4E6' },
  { bg: '#F59E0B', light: '#FCD34D', dark: '#B45309', popped: '#FEF3C7' },
  { bg: '#10B981', light: '#6EE7B7', dark: '#047857', popped: '#D1FAE5' },
  { bg: '#0EA5E9', light: '#7DD3FC', dark: '#0369A1', popped: '#E0F2FE' },
  { bg: '#6366F1', light: '#A5B4FC', dark: '#4338CA', popped: '#E0E7FF' },
  { bg: '#A855F7', light: '#D8B4FE', dark: '#7E22CE', popped: '#F3E8FF' },
] as const;

export function PopItCardArt({ className = 'w-full h-full' }: { className?: string }) {
  const rows = [
    { count: 3, y: 27, color: '#F43F5E', popped: [false, true, false] },
    { count: 4, y: 49, color: '#F59E0B', popped: [false, false, true, false] },
    { count: 4, y: 71, color: '#10B981', popped: [true, false, false, false] },
    { count: 3, y: 93, color: '#6366F1', popped: [false, false, true] },
  ];

  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <defs>
        <clipPath id="pop-it-octagon-clip">
          <path d="M53 15 H107 L127 35 V85 L107 105 H53 L33 85 V35 Z" />
        </clipPath>
      </defs>
      <rect width="160" height="120" fill="#FDF2F8" />
      {/* Silicone octagon frame */}
      <path
        d="M52 12 H108 L130 34 V86 L108 108 H52 L30 86 V34 Z"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="3"
      />
      {/* Rainbow horizontal strips cleanly clipped to the board interior */}
      <g clipPath="url(#pop-it-octagon-clip)">
        <rect x="30" y="15" width="100" height="23" fill="#FFE4E6" />
        <rect x="30" y="38" width="100" height="22" fill="#FEF3C7" />
        <rect x="30" y="60" width="100" height="22" fill="#D1FAE5" />
        <rect x="30" y="82" width="100" height="23" fill="#E0E7FF" />
      </g>

      {rows.map((r, rIdx) => {
        const spacing = 22;
        const startX = 80 - ((r.count - 1) * spacing) / 2;
        return r.popped.map((isPopped, cIdx) => {
          const cx = startX + cIdx * spacing;
          return isPopped ? (
            <g key={`${rIdx}-${cIdx}`}>
              <circle cx={cx} cy={r.y} r="8.2" fill="#000000" fillOpacity="0.12" />
              <circle cx={cx} cy={r.y + 0.8} r="7" fill={r.color} fillOpacity="0.45" />
            </g>
          ) : (
            <g key={`${rIdx}-${cIdx}`}>
              <circle cx={cx} cy={r.y + 1.4} r="8.4" fill="#0F172A" fillOpacity="0.18" />
              <circle cx={cx} cy={r.y} r="8.2" fill={r.color} />
              <ellipse
                cx={cx - 2.3}
                cy={r.y - 2.7}
                rx="2.6"
                ry="1.6"
                fill="#FFFFFF"
                fillOpacity="0.55"
                transform={`rotate(-25 ${cx - 2.3} ${r.y - 2.7})`}
              />
            </g>
          );
        });
      })}
    </svg>
  );
}
