export function ColorSortCardArt({ className = 'w-full h-full' }: { className?: string }) {
  const tubes = [
    { x: 34, balls: ['#F43F5E', '#F43F5E', '#0EA5E9', '#F59E0B'] },
    { x: 68, balls: ['#10B981', '#8B5CF6'] },
    { x: 102, balls: ['#F59E0B', '#F59E0B', '#8B5CF6', '#10B981'] },
  ];

  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#F0F9FF" />
      {tubes.map((t, idx) => (
        <g key={idx}>
          <rect
            x={t.x}
            y="22"
            width="24"
            height="78"
            rx="12"
            fill="#FFFFFF"
            stroke="#94A3B8"
            strokeWidth="2.4"
          />
          {/* Rim */}
          <rect
            x={t.x - 2}
            y="19"
            width="28"
            height="5"
            rx="2.5"
            fill="#FFFFFF"
            stroke="#94A3B8"
            strokeWidth="2"
          />
          {t.balls.map((c, j) => {
            const cy = 88 - j * 17.5;
            return (
              <g key={j}>
                <circle cx={t.x + 12} cy={cy} r="7.6" fill={c} />
                <ellipse
                  cx={t.x + 9.6}
                  cy={cy - 2.6}
                  rx="2.4"
                  ry="1.4"
                  fill="#FFFFFF"
                  fillOpacity="0.6"
                  transform={`rotate(-25 ${t.x + 9.6} ${cy - 2.6})`}
                />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
