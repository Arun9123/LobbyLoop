export function OrbClusterSvg({
  color,
  dots,
  size = 44,
}: {
  color: 'blue' | 'red';
  dots: number;
  size?: number;
}) {
  const fill = color === 'blue' ? '#4F46E5' : '#F43F5E';
  const dark = color === 'blue' ? '#312E81' : '#9F1239';
  const light = color === 'blue' ? '#A5B4FC' : '#FDA4AF';

  const pipCoords: Record<number, Array<[number, number]>> = {
    1: [[22, 22]],
    2: [[15, 22], [29, 22]],
    3: [[22, 14.5], [15, 27.5], [29, 27.5]],
  };

  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <circle cx="22" cy="23.5" r="17" fill={dark} fillOpacity="0.28" />
      <circle cx="22" cy="22" r="17" fill={fill} stroke={dark} strokeWidth="1.8" />
      <ellipse cx="16.5" cy="14.5" rx="6" ry="3.2" fill={light} fillOpacity="0.55" transform="rotate(-28 16.5 14.5)" />
      {(pipCoords[dots] ?? []).map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3.6" fill="#FFFFFF" />
      ))}
    </svg>
  );
}

export function ColorWarsCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#F1F5F9" />
      <rect x="28" y="12" width="104" height="96" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2.5" />
      {/* 3x3 cells */}
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect
            key={`${r}-${c}`}
            x={36 + c * 30}
            y={18 + r * 29}
            width="27"
            height="26"
            rx="7"
            fill="#F8FAFC"
            stroke="#E2E8F0"
            strokeWidth="1.4"
          />
        ))
      )}
      {/* Blue 3-dot orb bursting rays */}
      <line x1="80" y1="60" x2="80" y2="33" stroke="#4F46E5" strokeWidth="2" strokeDasharray="3 2" />
      <line x1="80" y1="60" x2="109" y2="60" stroke="#4F46E5" strokeWidth="2" strokeDasharray="3 2" />
      <line x1="80" y1="60" x2="50" y2="60" stroke="#4F46E5" strokeWidth="2" strokeDasharray="3 2" />
      {/* Orbs */}
      <circle cx="80" cy="60" r="11" fill="#4F46E5" stroke="#312E81" strokeWidth="1.5" />
      <circle cx="80" cy="55.5" r="2.2" fill="#FFFFFF" />
      <circle cx="75.5" cy="63" r="2.2" fill="#FFFFFF" />
      <circle cx="84.5" cy="63" r="2.2" fill="#FFFFFF" />

      <circle cx="50" cy="31" r="9.5" fill="#4F46E5" stroke="#312E81" strokeWidth="1.4" />
      <circle cx="50" cy="31" r="2.5" fill="#FFFFFF" />

      <circle cx="110" cy="60" r="10.5" fill="#F43F5E" stroke="#9F1239" strokeWidth="1.5" />
      <circle cx="106.5" cy="60" r="2.2" fill="#FFFFFF" />
      <circle cx="113.5" cy="60" r="2.2" fill="#FFFFFF" />

      <circle cx="80" cy="89" r="10.5" fill="#F43F5E" stroke="#9F1239" strokeWidth="1.5" />
      <circle cx="80" cy="85" r="2" fill="#FFFFFF" />
      <circle cx="76.2" cy="91.5" r="2" fill="#FFFFFF" />
      <circle cx="83.8" cy="91.5" r="2" fill="#FFFFFF" />
    </svg>
  );
}
