export function HexDuelsCardArt({ className = 'w-full h-full' }: { className?: string }) {
  const r = 9.2;
  const dx = Math.sqrt(3) * r;
  const dy = 1.5 * r;
  const ox = 41;
  const oy = 31;

  const center = (row: number, col: number) => ({
    x: ox + (col + row * 0.5) * dx,
    y: oy + row * dy,
  });

  const hex = (cx: number, cy: number, rad: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 180) * (60 * i - 30);
      return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`;
    }).join(' ');

  const blueWin = new Set(['0,1', '1,1', '2,1', '3,1']);
  const redStones = new Set(['1,0', '2,0', '2,2', '1,3']);
  const tl = center(0, 0);
  const tr = center(0, 3);
  const bl = center(3, 0);
  const br = center(3, 3);

  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#EEF2FF" />
      <rect x="14" y="10" width="132" height="100" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />

      {/* Rhombus edge rails */}
      <line x1={tl.x - 9} y1={tl.y - 11.5} x2={tr.x + 7} y2={tr.y - 11.5} stroke="#4F46E5" strokeWidth="4.5" strokeLinecap="round" />
      <line x1={bl.x - 7} y1={bl.y + 11.5} x2={br.x + 9} y2={br.y + 11.5} stroke="#4F46E5" strokeWidth="4.5" strokeLinecap="round" />
      <line x1={tl.x - 10.5} y1={tl.y - 8} x2={bl.x - 10.5} y2={bl.y + 8} stroke="#F43F5E" strokeWidth="4.5" strokeLinecap="round" />
      <line x1={tr.x + 10.5} y1={tr.y - 8} x2={br.x + 10.5} y2={br.y + 8} stroke="#F43F5E" strokeWidth="4.5" strokeLinecap="round" />

      {/* 4x4 Hex Grid */}
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2, 3].map((col) => {
          const { x, y } = center(row, col);
          const key = `${row},${col}`;
          const isBlue = blueWin.has(key);
          const isRed = redStones.has(key);
          return (
            <polygon
              key={key}
              points={hex(x, y, r - 0.7)}
              fill={isBlue ? '#4F46E5' : isRed ? '#F43F5E' : '#F1F5F9'}
              stroke={isBlue ? '#FACC15' : isRed ? '#BE123C' : '#CBD5E1'}
              strokeWidth={isBlue ? 1.8 : 1.1}
            />
          );
        })
      )}
    </svg>
  );
}
