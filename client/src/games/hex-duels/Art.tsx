function getHexVertices(cx: number, cy: number, r: number): Array<[number, number]> {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

function midPt(a: [number, number], b: [number, number]): [number, number] {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

function ptsToStr(pts: Array<[number, number]>): string {
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

export function HexDuelsCardArt({ className = 'w-full h-full' }: { className?: string }) {
  const size = 4;
  const r = 9.4;
  const dx = Math.sqrt(3) * r;
  const dy = 1.5 * r;
  const ox = 41;
  const oy = 31;

  const center = (row: number, col: number) => ({
    x: ox + (col + row * 0.5) * dx,
    y: oy + row * dy,
  });

  const blueWin = new Set(['0,1', '1,1', '2,1', '3,1']);
  const redStones = new Set(['1,0', '2,0', '2,2', '1,3']);

  const blueBorderPaths: string[] = [];
  const redBorderPaths: string[] = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const { x, y } = center(row, col);
      const v = getHexVertices(x, y, r);

      if (row === 0) {
        const start = col === 0 ? midPt(v[4], v[5]) : v[4];
        blueBorderPaths.push(ptsToStr([start, v[5], v[0]]));
      }
      if (row === size - 1) {
        const end = col === size - 1 ? midPt(v[2], v[1]) : v[1];
        blueBorderPaths.push(ptsToStr([v[3], v[2], end]));
      }
      if (col === 0) {
        const pts: Array<[number, number]> = [];
        if (row === 0) pts.push(midPt(v[4], v[5]));
        pts.push(v[4], v[3]);
        if (row < size - 1) pts.push(v[2]);
        redBorderPaths.push(ptsToStr(pts));
      }
      if (col === size - 1) {
        const pts: Array<[number, number]> = [];
        if (row > 0) pts.push(v[5]);
        pts.push(v[0], v[1]);
        if (row === size - 1) pts.push(midPt(v[1], v[2]));
        redBorderPaths.push(ptsToStr(pts));
      }
    }
  }

  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#EEF2FF" />
      <rect x="14" y="10" width="132" height="100" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />

      {/* 4x4 Hex Grid */}
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2, 3].map((col) => {
          const { x, y } = center(row, col);
          const key = `${row},${col}`;
          const isBlue = blueWin.has(key);
          const isRed = redStones.has(key);
          const v = getHexVertices(x, y, r - 0.5);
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

      {/* Zig-zag outer hex edges (Blue Top/Bottom, Red Left/Right) */}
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
