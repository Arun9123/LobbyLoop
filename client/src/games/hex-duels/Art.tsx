export function HexDuelsCardArt({ className = 'w-full h-full' }: { className?: string }) {
  const hex = (cx: number, cy: number, r: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 180) * (60 * i - 30);
      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    }).join(' ');

  const cells: Array<{ r: number; c: number; fill: string }> = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      let fill = '#F1F5F9';
      if ((r === 0 && c === 1) || (r === 1 && c === 1) || (r === 2 && c === 1)) {
        fill = '#4F46E5';
      } else if ((r === 1 && c === 0) || (r === 1 && c === 2)) {
        fill = '#F43F5E';
      }
      cells.push({ r, c, fill });
    }
  }

  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#F8FAFC" />
      <line x1="42" y1="22" x2="100" y2="22" stroke="#4F46E5" strokeWidth="4" strokeLinecap="round" />
      <line x1="60" y1="98" x2="118" y2="98" stroke="#4F46E5" strokeWidth="4" strokeLinecap="round" />
      <line x1="36" y1="28" x2="54" y2="92" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
      <line x1="106" y1="28" x2="124" y2="92" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
      {cells.map((cell, i) => {
        const cx = 52 + (cell.c + cell.r * 0.5) * 22;
        const cy = 36 + cell.r * 21;
        return (
          <polygon
            key={i}
            points={hex(cx, cy, 11.5)}
            fill={cell.fill}
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
        );
      })}
    </svg>
  );
}
