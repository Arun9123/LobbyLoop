export function ColorSortCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#F0F9FF" />
      {/* 3 stylized test tubes */}
      {[
        { x: 34, colors: ['#F43F5E', '#F43F5E', '#0EA5E9', '#F59E0B'] },
        { x: 68, colors: ['#10B981', '#8B5CF6'] },
        { x: 102, colors: ['#F59E0B', '#F59E0B', '#8B5CF6', '#10B981'] },
      ].map((t, idx) => (
        <g key={idx}>
          <defs>
            <clipPath id={`cs-tube-clip-${idx}`}>
              <rect x={t.x + 2.5} y="24.5" width="19" height="71" rx="9.5" />
            </clipPath>
          </defs>
          <rect
            x={t.x}
            y="22"
            width="24"
            height="76"
            rx="12"
            fill="#FFFFFF"
            stroke="#94A3B8"
            strokeWidth="2.5"
          />
          <g clipPath={`url(#cs-tube-clip-${idx})`}>
            {t.colors.map((c, j) => (
              <rect
                key={j}
                x={t.x + 2.5}
                y={j === 0 ? 79 : 79 - j * 15}
                width="19"
                height={j === 0 ? 17 : 13.5}
                rx={j === 0 ? 0 : 1.5}
                fill={c}
              />
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
}
