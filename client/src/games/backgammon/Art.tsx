import type { BgColor } from './rules';

export function BgDieSvg({
  value,
  used = false,
  size = 30,
}: {
  value: number;
  used?: boolean;
  size?: number;
}) {
  const pips: Record<number, Array<[number, number]>> = {
    1: [[15, 15]],
    2: [[8.5, 8.5], [21.5, 21.5]],
    3: [[8.5, 8.5], [15, 15], [21.5, 21.5]],
    4: [[8.5, 8.5], [21.5, 8.5], [8.5, 21.5], [21.5, 21.5]],
    5: [[8.5, 8.5], [21.5, 8.5], [15, 15], [8.5, 21.5], [21.5, 21.5]],
    6: [[8.5, 7.5], [21.5, 7.5], [8.5, 15], [21.5, 15], [8.5, 22.5], [21.5, 22.5]],
  };

  return (
    <svg width={size} height={size} viewBox="0 0 30 30" fill="none" opacity={used ? 0.35 : 1} aria-hidden="true">
      <rect x="1.5" y="1.5" width="27" height="27" rx="6.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.8" />
      {(pips[value] ?? []).map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.5" fill="#0F172A" />
      ))}
    </svg>
  );
}

export function BgChecker({
  color,
  selected = false,
  badge,
}: {
  color: BgColor;
  selected?: boolean;
  badge?: number;
}) {
  return (
    <div
      className={[
        'w-5 h-5 sm:w-[22px] sm:h-[22px] rounded-full border-2 flex items-center justify-center shadow-xs shrink-0 transition-transform',
        color === 'blue'
          ? 'bg-indigo-600 border-indigo-900'
          : 'bg-rose-500 border-rose-900',
        selected ? 'ring-2 ring-amber-300 scale-110' : '',
      ].join(' ')}
    >
      {badge !== undefined && badge > 5 && (
        <span className="text-[9px] font-black text-white leading-none">{badge}</span>
      )}
    </div>
  );
}

export function BackgammonCardArt({ className = 'w-full h-full' }: { className?: string }) {
  const triW = 17;
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#FFFBEB" />
      <rect x="16" y="12" width="128" height="96" rx="10" fill="#78350F" />
      <rect x="22" y="18" width="54" height="84" rx="4" fill="#FEF3C7" />
      <rect x="84" y="18" width="54" height="84" rx="4" fill="#FEF3C7" />
      {/* Triangles top & bottom */}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <polygon
            points={`${24 + i * triW},18 ${24 + (i + 1) * triW},18 ${24 + (i + 0.5) * triW},52`}
            fill={i % 2 === 0 ? '#92400E' : '#F59E0B'}
            fillOpacity={i % 2 === 0 ? 0.92 : 0.4}
          />
          <polygon
            points={`${86 + i * triW},18 ${86 + (i + 1) * triW},18 ${86 + (i + 0.5) * triW},52`}
            fill={i % 2 === 0 ? '#F59E0B' : '#92400E'}
            fillOpacity={i % 2 === 0 ? 0.4 : 0.92}
          />
          <polygon
            points={`${24 + i * triW},102 ${24 + (i + 1) * triW},102 ${24 + (i + 0.5) * triW},68`}
            fill={i % 2 === 0 ? '#F59E0B' : '#92400E'}
            fillOpacity={i % 2 === 0 ? 0.4 : 0.92}
          />
          <polygon
            points={`${86 + i * triW},102 ${86 + (i + 1) * triW},102 ${86 + (i + 0.5) * triW},68`}
            fill={i % 2 === 0 ? '#92400E' : '#F59E0B'}
            fillOpacity={i % 2 === 0 ? 0.92 : 0.4}
          />
        </g>
      ))}
      {/* Checkers */}
      <circle cx="32.5" cy="26" r="6" fill="#4F46E5" stroke="#312E81" strokeWidth="1.5" />
      <circle cx="32.5" cy="39" r="6" fill="#4F46E5" stroke="#312E81" strokeWidth="1.5" />
      <circle cx="128.5" cy="26" r="6" fill="#F43F5E" stroke="#9F1239" strokeWidth="1.5" />
      <circle cx="128.5" cy="39" r="6" fill="#F43F5E" stroke="#9F1239" strokeWidth="1.5" />
      <circle cx="49.5" cy="94" r="6" fill="#F43F5E" stroke="#9F1239" strokeWidth="1.5" />
      <circle cx="111.5" cy="94" r="6" fill="#4F46E5" stroke="#312E81" strokeWidth="1.5" />
      {/* Mini die */}
      <rect x="68" y="49" width="24" height="24" rx="5" fill="#FFFFFF" stroke="#475569" strokeWidth="1.5" />
      <circle cx="75" cy="56" r="2" fill="#0F172A" />
      <circle cx="80" cy="61" r="2" fill="#0F172A" />
      <circle cx="85" cy="66" r="2" fill="#0F172A" />
    </svg>
  );
}
