export function WordCrossCardArt({ className = 'w-full h-full' }: { className?: string }) {
  const ox = 38;
  const oy = 18;
  const step = 21;
  const cells: Array<{ r: number; c: number; ch: string; accent?: boolean }> = [
    // Row 0: GAM_ (E removed)
    { r: 0, c: 0, ch: 'G', accent: true },
    { r: 0, c: 1, ch: 'A' },
    { r: 0, c: 2, ch: 'M', accent: true },
    // Row 1: O . O
    { r: 1, c: 0, ch: 'O' },
    { r: 1, c: 2, ch: 'O' },
    // Row 2: L_ON (I removed)
    { r: 2, c: 0, ch: 'L', accent: true },
    { r: 2, c: 2, ch: 'O', accent: true },
    { r: 2, c: 3, ch: 'N' },
    // Row 3: D . N
    { r: 3, c: 0, ch: 'D' },
    { r: 3, c: 2, ch: 'N' },
  ];

  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#F5F3FF" />
      {/* Subtle empty tile placeholders in background gaps */}
      {[
        [1, 1],
        [1, 3],
        [3, 1],
        [3, 3],
      ].map(([r, c]) => (
        <rect
          key={`gap-${r}-${c}`}
          x={ox + c * step}
          y={oy + r * step}
          width="19"
          height="19"
          rx="4.5"
          fill="#EDE9FE"
        />
      ))}
      {/* Open letter slots for E of GAME and I of LION */}
      {[
        [0, 3],
        [2, 1],
      ].map(([r, c]) => (
        <rect
          key={`blank-${r}-${c}`}
          x={ox + c * step}
          y={oy + r * step}
          width="19"
          height="19"
          rx="4.5"
          fill="#FFFFFF"
          stroke="#C4B5FD"
          strokeWidth="1.6"
        />
      ))}
      {/* Interlocking 4-word crossword */}
      {cells.map((cell, i) => (
        <g key={i}>
          <rect
            x={ox + cell.c * step}
            y={oy + cell.r * step}
            width="19"
            height="19"
            rx="4.5"
            fill={cell.accent ? '#4F46E5' : '#6366F1'}
          />
          <text
            x={ox + cell.c * step + 9.5}
            y={oy + cell.r * step + 13.3}
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="10.5"
            fontWeight="800"
          >
            {cell.ch}
          </text>
        </g>
      ))}
    </svg>
  );
}
