function getFlatHexVertices(cx: number, cy: number, r: number): Array<[number, number]> {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

function ptsToStr(pts: Array<[number, number]>): string {
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

export function HexDuelsCardArt({ className = 'w-full h-full' }: { className?: string }) {
  const size = 4;
  const r = 9.2;
  const dx = 1.5 * r;
  const dy = Math.sqrt(3) * r;
  const ox = (160 - (size - 1) * dx) / 2;
  const oy = 60 - ((size - 1) * 0.75) * dy;

  const center = (row: number, col: number) => ({
    x: ox + col * dx,
    y: oy + (row + col * 0.5) * dy,
  });

  const blueWin = new Set(['0,1', '1,1', '2,1', '3,1']);
  const redStones = new Set(['1,0', '2,0', '1,2', '2,3']);

  const blueBorderPaths: string[] = [];
  const redBorderPaths: string[] = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const { x, y } = center(row, col);
      const v = getFlatHexVertices(x, y, r);

      if (row === 0) {
        const pts = col === 0 ? [v[2], v[3], v[4], v[5], v[0]] : [v[4], v[5], v[0]];
        blueBorderPaths.push(ptsToStr(pts));
      }
      if (row === size - 1) {
        const pts = col === size - 1 ? [v[3], v[2], v[1], v[0], v[5]] : [v[3], v[2], v[1]];
        blueBorderPaths.push(ptsToStr(pts));
      }
      if (col === 0 && row > 0) {
        const pts: Array<[number, number]> = [v[4], v[3]];
        if (row < size - 1) pts.push(v[2]);
        redBorderPaths.push(ptsToStr(pts));
      }
      if (col === size - 1 && row < size - 1) {
        const pts: Array<[number, number]> = [];
        if (row > 0) pts.push(v[5]);
        pts.push(v[0], v[1]);
        redBorderPaths.push(ptsToStr(pts));
      }
    }
  }

  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#EEF2FF" />
      <rect x="26" y="8" width="108" height="104" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />

      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2, 3].map((col) => {
          const { x, y } = center(row, col);
          const key = `${row},${col}`;
          const isBlue = blueWin.has(key);
          const isRed = redStones.has(key);
          const v = getFlatHexVertices(x, y, r - 0.5);
          return (
            <polygon
              key={key}
              points={ptsToStr(v)}
              fill={isBlue ? '#4F46E5' : isRed ? '#F43F5E' : '#F1F5F9'}
              stroke={isBlue ? '#FACC15' : isRed ? '#BE123C' : '#CBD5E1'}
              strokeWidth={isBlue ? 1.5 : 1}
            />
          );
        })
      )}

      {blueBorderPaths.map((pts, i) => (
        <polyline
          key={`b-${i}`}
          points={pts}
          fill="none"
          stroke="#4F46E5"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {redBorderPaths.map((pts, i) => (
        <polyline
          key={`r-${i}`}
          points={pts}
          fill="none"
          stroke="#F43F5E"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
