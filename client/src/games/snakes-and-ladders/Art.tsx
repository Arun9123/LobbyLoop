import { LADDERS, SNAKES, squareToGridCoord } from './rules';

export function DieFaceSvg({ value, size = 36 }: { value: number; size?: number }) {
  const pips: Record<number, Array<[number, number]>> = {
    1: [[18, 18]],
    2: [[10, 10], [26, 26]],
    3: [[10, 10], [18, 18], [26, 26]],
    4: [[10, 10], [26, 10], [10, 26], [26, 26]],
    5: [[10, 10], [26, 10], [18, 18], [10, 26], [26, 26]],
    6: [[10, 9], [26, 9], [10, 18], [26, 18], [10, 27], [26, 27]],
  };
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="32" height="32" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2.2" />
      {(pips[value] ?? []).map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3.1" fill="#0F172A" />
      ))}
    </svg>
  );
}

const SNAKE_PALETTE = ['#F43F5E', '#8B5CF6', '#EC4899', '#EA580C', '#059669', '#E11D48', '#7C3AED', '#DC2626'];

export function SnlOverlaySvg() {
  const center = (sq: number) => {
    const { row, col } = squareToGridCoord(sq);
    return { x: col * 36 + 18, y: row * 36 + 18 };
  };

  return (
    <svg viewBox="0 0 360 360" className="absolute inset-0 w-full h-full pointer-events-none" fill="none" aria-hidden="true">
      {/* Ladders */}
      {Object.entries(LADDERS).map(([fromStr, to]) => {
        const a = center(Number(fromStr));
        const b = center(to);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * 6;
        const ny = (dx / len) * 6;
        const steps = Math.max(3, Math.floor(len / 18));

        return (
          <g key={`l-${fromStr}`} opacity="0.92">
            {/* Soft shadow */}
            <line x1={a.x + nx} y1={a.y + ny + 1.5} x2={b.x + nx} y2={b.y + ny + 1.5} stroke="#78350F" strokeOpacity="0.25" strokeWidth="4.5" strokeLinecap="round" />
            <line x1={a.x - nx} y1={a.y - ny + 1.5} x2={b.x - nx} y2={b.y - ny + 1.5} stroke="#78350F" strokeOpacity="0.25" strokeWidth="4.5" strokeLinecap="round" />
            {/* Rungs */}
            {Array.from({ length: steps - 1 }).map((_, i) => {
              const t = (i + 1) / steps;
              const rx = a.x + dx * t;
              const ry = a.y + dy * t;
              return (
                <line
                  key={i}
                  x1={rx + nx}
                  y1={ry + ny}
                  x2={rx - nx}
                  y2={ry - ny}
                  stroke="#F59E0B"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              );
            })}
            {/* Side rails */}
            <line x1={a.x + nx} y1={a.y + ny} x2={b.x + nx} y2={b.y + ny} stroke="#92400E" strokeWidth="3.6" strokeLinecap="round" />
            <line x1={a.x - nx} y1={a.y - ny} x2={b.x - nx} y2={b.y - ny} stroke="#92400E" strokeWidth="3.6" strokeLinecap="round" />
            <line x1={a.x + nx} y1={a.y + ny} x2={b.x + nx} y2={b.y + ny} stroke="#FBBF24" strokeWidth="1.4" strokeLinecap="round" />
            <line x1={a.x - nx} y1={a.y - ny} x2={b.x - nx} y2={b.y - ny} stroke="#FBBF24" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        );
      })}

      {/* Snakes */}
      {Object.entries(SNAKES).map(([fromStr, to], idx) => {
        const head = center(Number(fromStr));
        const tail = center(to);
        const dx = tail.x - head.x;
        const dy = tail.y - head.y;
        const len = Math.hypot(dx, dy) || 1;
        const px = -dy / len;
        const py = dx / len;
        const amp = Math.min(24, Math.max(10, len * 0.14));
        const dir = idx % 2 === 0 ? 1 : -1;
        const c1x = head.x + dx * 0.33 + px * amp * dir;
        const c1y = head.y + dy * 0.33 + py * amp * dir;
        const c2x = head.x + dx * 0.66 - px * amp * dir;
        const c2y = head.y + dy * 0.66 - py * amp * dir;
        const color = SNAKE_PALETTE[idx % SNAKE_PALETTE.length];
        const pathD = `M ${head.x} ${head.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tail.x} ${tail.y}`;

        return (
          <g key={`s-${fromStr}`} opacity="0.9">
            <path d={pathD} stroke="#0F172A" strokeOpacity="0.18" strokeWidth="7.5" strokeLinecap="round" transform="translate(0, 1.5)" />
            <path d={pathD} stroke={color} strokeWidth="6.2" strokeLinecap="round" />
            <path d={pathD} stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.8" strokeDasharray="3 6" strokeLinecap="round" />
            {/* Head */}
            <circle cx={head.x} cy={head.y} r="6.2" fill={color} stroke="#FFFFFF" strokeWidth="1.2" />
            <circle cx={head.x - 2} cy={head.y - 1.5} r="1.2" fill="#FFFFFF" />
            <circle cx={head.x + 2} cy={head.y - 1.5} r="1.2" fill="#FFFFFF" />
            <circle cx={head.x - 2} cy={head.y - 1.5} r="0.6" fill="#0F172A" />
            <circle cx={head.x + 2} cy={head.y - 1.5} r="0.6" fill="#0F172A" />
          </g>
        );
      })}
    </svg>
  );
}

export function SnakesAndLaddersCardArt({ className = 'w-full h-full' }: { className?: string }) {
  const cells = [
    '#FEF3C7', '#ECFDF5', '#E0F2FE', '#FFE4E6',
    '#E0F2FE', '#FFE4E6', '#FEF3C7', '#ECFDF5',
    '#ECFDF5', '#FEF3C7', '#FFE4E6', '#E0F2FE',
  ];

  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#ECFDF5" />
      <rect x="26" y="14" width="108" height="92" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2.5" />
      {/* 4x3 mini grid */}
      {Array.from({ length: 3 }).map((_, r) =>
        Array.from({ length: 4 }).map((__, c) => (
          <rect
            key={`${r}-${c}`}
            x={30 + c * 25}
            y={18 + r * 28}
            width="25"
            height="28"
            fill={cells[r * 4 + c]}
            stroke="#FFFFFF"
            strokeWidth="1"
          />
        ))
      )}
      {/* Diagonal wooden ladder */}
      <g strokeLinecap="round">
        <line x1="48" y1="88" x2="78" y2="28" stroke="#92400E" strokeWidth="4" />
        <line x1="60" y1="92" x2="90" y2="32" stroke="#92400E" strokeWidth="4" />
        {[0.2, 0.4, 0.6, 0.8].map((t, i) => (
          <line
            key={i}
            x1={48 + 30 * t}
            y1={88 - 60 * t}
            x2={60 + 30 * t}
            y2={92 - 60 * t}
            stroke="#F59E0B"
            strokeWidth="3"
          />
        ))}
      </g>
      {/* Coiled rose snake */}
      <path d="M118 30 C100 42, 134 62, 108 88" stroke="#F43F5E" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M118 30 C100 42, 134 62, 108 88" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="3 6" strokeLinecap="round" />
      <circle cx="118" cy="30" r="6.5" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="1.2" />
      <circle cx="116" cy="28.5" r="1.2" fill="#FFFFFF" />
      <circle cx="120" cy="28.5" r="1.2" fill="#FFFFFF" />
      {/* Die chip */}
      <circle cx="44" cy="92" r="5.5" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="1.5" />
    </svg>
  );
}
