export function CarromCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#FFFBEB" />
      {/* Square rosewood Carrom board centered */}
      <rect x="28" y="8" width="104" height="104" rx="11" fill="#78350F" stroke="#451A03" strokeWidth="1.5" />
      {/* Warm maple playing surface */}
      <rect x="35" y="15" width="90" height="90" rx="5" fill="#FEF3C7" stroke="#FDE68A" strokeWidth="1" />
      {/* 4 corner pockets */}
      {[
        [40, 20],
        [120, 20],
        [40, 100],
        [120, 100],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="5.5" fill="#0F172A" />
      ))}

      {/* Baselines */}
      <line x1="50" y1="26" x2="110" y2="26" stroke="#B45309" strokeWidth="1.2" />
      <circle cx="50" cy="26" r="2.2" fill="#DC2626" />
      <circle cx="110" cy="26" r="2.2" fill="#DC2626" />

      <line x1="50" y1="94" x2="110" y2="94" stroke="#B45309" strokeWidth="1.2" />
      <circle cx="50" cy="94" r="2.2" fill="#DC2626" />
      <circle cx="110" cy="94" r="2.2" fill="#DC2626" />

      {/* Center floral ring */}
      <circle cx="80" cy="60" r="14" stroke="#DC2626" strokeOpacity="0.45" strokeWidth="1.2" />
      <circle cx="80" cy="60" r="5" fill="#DC2626" fillOpacity="0.16" />

      {/* Red Queen + surrounding White & Black coins */}
      <circle cx="80" cy="60" r="4.2" fill="#E11D48" stroke="#9F1239" strokeWidth="0.8" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i * Math.PI) / 3;
        const cx = 80 + Math.cos(a) * 9.5;
        const cy = 60 + Math.sin(a) * 9.5;
        const isW = i % 2 === 0;
        return (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r="3.8"
            fill={isW ? '#FFFFFF' : '#1E293B'}
            stroke={isW ? '#94A3B8' : '#475569'}
            strokeWidth="0.9"
          />
        );
      })}

      {/* Aim path & Striker on bottom baseline */}
      <line x1="68" y1="94" x2="78" y2="66" stroke="#4F46E5" strokeOpacity="0.65" strokeWidth="1.4" strokeDasharray="3 2.5" />
      <circle cx="68" cy="94" r="5.2" fill="#4F46E5" stroke="#C7D2FE" strokeWidth="1.5" />
    </svg>
  );
}
