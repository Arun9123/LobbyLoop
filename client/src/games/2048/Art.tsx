export function Game2048CardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#FFF7ED" />
      <rect x="34" y="14" width="92" height="92" rx="14" fill="#CBD5E1" />
      {[
        { x: 40, y: 20, bg: '#FFFFFF', txt: '2', tc: '#1E293B' },
        { x: 82, y: 20, bg: '#FDBA74', txt: '8', tc: '#FFFFFF' },
        { x: 40, y: 62, bg: '#FBBF24', txt: '256', tc: '#1E293B' },
        { x: 82, y: 62, bg: '#10B981', txt: '2048', tc: '#FFFFFF' },
      ].map((t, idx) => (
        <g key={idx}>
          <rect x={t.x} y={t.y} width="38" height="38" rx="8" fill={t.bg} />
          <text
            x={t.x + 19}
            y={t.y + 24}
            textAnchor="middle"
            fill={t.tc}
            fontSize={t.txt.length >= 4 ? '11' : t.txt.length === 3 ? '13' : '16'}
            fontWeight="800"
          >
            {t.txt}
          </text>
        </g>
      ))}
    </svg>
  );
}
