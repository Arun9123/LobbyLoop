export function WordCrossCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#F5F3FF" />
      {/* Mini crossword */}
      {[
        { x: 42, y: 20, ch: 'S' },
        { x: 62, y: 20, ch: 'T' },
        { x: 82, y: 20, ch: 'A' },
        { x: 102, y: 20, ch: 'R' },
        { x: 62, y: 40, ch: 'E' },
        { x: 62, y: 60, ch: 'A' },
        { x: 62, y: 80, ch: 'R' },
      ].map((c, i) => (
        <g key={i}>
          <rect x={c.x} y={c.y} width="18" height="18" rx="4" fill="#6366F1" />
          <text x={c.x + 9} y={c.y + 13} textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800">
            {c.ch}
          </text>
        </g>
      ))}
      <rect x="82" y="60" width="18" height="18" rx="4" fill="#E2E8F0" />
      <rect x="102" y="60" width="18" height="18" rx="4" fill="#E2E8F0" />
    </svg>
  );
}
