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
const SNAKE_BELLY = ['#FDA4AF', '#C4B5FD', '#F9A8D4', '#FDBA74', '#6EE7B7', '#FDA4AF', '#C4B5FD', '#FCA5A5'];

export interface Point2D {
  x: number;
  y: number;
}

export interface CubicCurve {
  p0: Point2D;
  p1: Point2D;
  p2: Point2D;
  p3: Point2D;
}

/** Center coordinates in the 360x360 board overlay SVG space. */
export function squareCenter360(sq: number): Point2D {
  const { row, col } = squareToGridCoord(sq);
  return { x: col * 36 + 18, y: row * 36 + 18 };
}

/** Deterministic cubic Bezier curve used for both snake rendering and token slide animation. */
export function getSnakeCurve(fromSq: number, toSq: number, idx: number): CubicCurve {
  const head = squareCenter360(fromSq);
  const tail = squareCenter360(toSq);
  const dx = tail.x - head.x;
  const dy = tail.y - head.y;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;
  const amp = Math.min(26, Math.max(12, len * 0.16));
  const dir = idx % 2 === 0 ? 1 : -1;

  return {
    p0: head,
    p1: {
      x: head.x + dx * 0.33 + px * amp * dir,
      y: head.y + dy * 0.33 + py * amp * dir,
    },
    p2: {
      x: head.x + dx * 0.66 - px * amp * dir,
      y: head.y + dy * 0.66 - py * amp * dir,
    },
    p3: tail,
  };
}

export function sampleCubicBezier(curve: CubicCurve, t: number): Point2D {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * curve.p0.x + 3 * uu * t * curve.p1.x + 3 * u * tt * curve.p2.x + ttt * curve.p3.x,
    y: uuu * curve.p0.y + 3 * uu * t * curve.p1.y + 3 * u * tt * curve.p2.y + ttt * curve.p3.y,
  };
}

export function SnlOverlaySvg() {
  return (
    <svg viewBox="0 0 360 360" className="absolute inset-0 w-full h-full pointer-events-none" fill="none" aria-hidden="true">
      {/* Ladders */}
      {Object.entries(LADDERS).map(([fromStr, to]) => {
        const a = squareCenter360(Number(fromStr));
        const b = squareCenter360(to);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * 6.5;
        const ny = (dx / len) * 6.5;
        const steps = Math.max(3, Math.floor(len / 17));

        return (
          <g key={`l-${fromStr}`} opacity="0.95">
            {/* Ground shadow */}
            <line x1={a.x + nx + 1} y1={a.y + ny + 2.2} x2={b.x + nx + 1} y2={b.y + ny + 2.2} stroke="#451A03" strokeOpacity="0.22" strokeWidth="5.2" strokeLinecap="round" />
            <line x1={a.x - nx + 1} y1={a.y - ny + 2.2} x2={b.x - nx + 1} y2={b.y - ny + 2.2} stroke="#451A03" strokeOpacity="0.22" strokeWidth="5.2" strokeLinecap="round" />
            {/* Rung shadows + wooden rungs */}
            {Array.from({ length: steps - 1 }).map((_, i) => {
              const t = (i + 1) / steps;
              const rx = a.x + dx * t;
              const ry = a.y + dy * t;
              return (
                <g key={i}>
                  <line
                    x1={rx + nx}
                    y1={ry + ny + 1.2}
                    x2={rx - nx}
                    y2={ry - ny + 1.2}
                    stroke="#451A03"
                    strokeOpacity="0.22"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <line
                    x1={rx + nx}
                    y1={ry + ny}
                    x2={rx - nx}
                    y2={ry - ny}
                    stroke="#92400E"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <line
                    x1={rx + nx}
                    y1={ry + ny}
                    x2={rx - nx}
                    y2={ry - ny}
                    stroke="#FBBF24"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
            {/* Side rails with wood grain highlight */}
            <line x1={a.x + nx} y1={a.y + ny} x2={b.x + nx} y2={b.y + ny} stroke="#78350F" strokeWidth="4.2" strokeLinecap="round" />
            <line x1={a.x - nx} y1={a.y - ny} x2={b.x - nx} y2={b.y - ny} stroke="#78350F" strokeWidth="4.2" strokeLinecap="round" />
            <line x1={a.x + nx} y1={a.y + ny} x2={b.x + nx} y2={b.y + ny} stroke="#F59E0B" strokeWidth="2.1" strokeLinecap="round" />
            <line x1={a.x - nx} y1={a.y - ny} x2={b.x - nx} y2={b.y - ny} stroke="#F59E0B" strokeWidth="2.1" strokeLinecap="round" />
            <line x1={a.x + nx} y1={a.y + ny} x2={b.x + nx} y2={b.y + ny} stroke="#FEF3C7" strokeOpacity="0.65" strokeWidth="0.7" strokeLinecap="round" />
            <line x1={a.x - nx} y1={a.y - ny} x2={b.x - nx} y2={b.y - ny} stroke="#FEF3C7" strokeOpacity="0.65" strokeWidth="0.7" strokeLinecap="round" />
          </g>
        );
      })}

      {/* Snakes */}
      {Object.entries(SNAKES).map(([fromStr, to], idx) => {
        const fromSq = Number(fromStr);
        const curve = getSnakeCurve(fromSq, to, idx);
        const { p0: head, p1: c1, p2: c2, p3: tail } = curve;
        const color = SNAKE_PALETTE[idx % SNAKE_PALETTE.length];
        const belly = SNAKE_BELLY[idx % SNAKE_BELLY.length];
        const pathD = `M ${head.x} ${head.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${tail.x} ${tail.y}`;

        // Head facing angle (away from body)
        const hx = head.x - c1.x;
        const hy = head.y - c1.y;
        const headAngleDeg = (Math.atan2(hy, hx) * 180) / Math.PI;

        // Tapered scale spots along body
        const spotSamples = [0.18, 0.34, 0.5, 0.66, 0.8];

        return (
          <g key={`s-${fromStr}`} opacity="0.94">
            {/* Soft drop shadow */}
            <path d={pathD} stroke="#0F172A" strokeOpacity="0.2" strokeWidth="8.2" strokeLinecap="round" transform="translate(0, 1.8)" />
            {/* Main body outline + color */}
            <path d={pathD} stroke="#0F172A" strokeOpacity="0.22" strokeWidth="7.4" strokeLinecap="round" />
            <path d={pathD} stroke={color} strokeWidth="6.2" strokeLinecap="round" />
            {/* Inner highlight belly stripe */}
            <path d={pathD} stroke={belly} strokeOpacity="0.55" strokeWidth="2.2" strokeDasharray="4 6" strokeLinecap="round" />
            {/* Tapered diamond scale dots */}
            {spotSamples.map((t, sIdx) => {
              const pt = sampleCubicBezier(curve, t);
              const r = 2.0 - sIdx * 0.22;
              return <circle key={sIdx} cx={pt.x} cy={pt.y} r={r} fill="#FFFFFF" fillOpacity="0.55" />;
            })}
            {/* Tail tip */}
            <circle cx={tail.x} cy={tail.y} r="2.2" fill={color} />
            {/* Head oriented outward with forked tongue & expressive eyes */}
            <g transform={`translate(${head.x}, ${head.y}) rotate(${headAngleDeg})`}>
              {/* Forked tongue */}
              <path
                d="M5.5 0 L10.2 0 M10.2 0 L12.5 -2 M10.2 0 L12.5 2"
                stroke="#EF4444"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Head shape */}
              <ellipse cx="0" cy="0" rx="7.2" ry="5.8" fill={color} stroke="#FFFFFF" strokeWidth="1.25" />
              <ellipse cx="2.2" cy="0" rx="2.8" ry="2.2" fill={belly} fillOpacity="0.35" />
              {/* Eyes */}
              <circle cx="1.2" cy="-2.4" r="1.55" fill="#FFFFFF" />
              <circle cx="1.2" cy="2.4" r="1.55" fill="#FFFFFF" />
              <circle cx="1.8" cy="-2.4" r="0.85" fill="#0F172A" />
              <circle cx="1.8" cy="2.4" r="0.85" fill="#0F172A" />
              {/* Snout nostrils */}
              <circle cx="5" cy="-1.2" r="0.5" fill="#0F172A" fillOpacity="0.65" />
              <circle cx="5" cy="1.2" r="0.5" fill="#0F172A" fillOpacity="0.65" />
            </g>
          </g>
        );
      })}
    </svg>
  );
}

export function SnakesAndLaddersCardArt({ className = 'w-full h-full' }: { className?: string }) {
  const cells = [
    '#FDE047', '#E0F2FE', '#FFE4E6', '#DCFCE7',
    '#DCFCE7', '#FEF9C3', '#E0F2FE', '#FFE4E6',
    '#FFE4E6', '#DCFCE7', '#FEF9C3', '#E0F2FE',
    '#E0F2FE', '#FFE4E6', '#DCFCE7', '#FEF9C3',
  ];
  const nums = [
    '100', '99', '98', '97',
    '93', '94', '95', '96',
    '12', '11', '10', '9',
    '1', '2', '3', '4',
  ];

  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#ECFDF5" />

      {/* Emerald wooden board frame */}
      <rect x="20" y="9" width="120" height="102" rx="12" fill="#065F46" />
      <rect x="25" y="14" width="110" height="92" rx="8" fill="#FFFFFF" />

      {/* 4x4 pastel grid with subtle numbers */}
      {Array.from({ length: 4 }).map((_, r) =>
        Array.from({ length: 4 }).map((__, c) => {
          const i = r * 4 + c;
          const x = 27 + c * 26.5;
          const y = 16 + r * 22;
          return (
            <g key={`${r}-${c}`}>
              <rect
                x={x}
                y={y}
                width="26.5"
                height="22"
                fill={cells[i]}
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
              <text
                x={x + 3.2}
                y={y + 8.5}
                fill={i === 0 ? '#92400E' : '#475569'}
                fillOpacity={i === 0 ? '1' : '0.62'}
                fontSize={i === 0 ? '6.2' : '6'}
                fontWeight="800"
              >
                {nums[i]}
              </text>
            </g>
          );
        })
      )}

      {/* Subtle gold star on square 100 */}
      <path
        d="M46 25.5 L47.4 28.4 L50.6 28.8 L48.3 31 L48.9 34.2 L46 32.6 L43.1 34.2 L43.7 31 L41.4 28.8 L44.6 28.4 Z"
        fill="#F59E0B"
        stroke="#B45309"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />

      {/* Detailed wooden ladder climbing left-center */}
      <g strokeLinecap="round">
        {/* Shadow */}
        <line x1="48" y1="95" x2="72" y2="27" stroke="#451A03" strokeOpacity="0.22" strokeWidth="5.2" />
        <line x1="60" y1="99" x2="84" y2="31" stroke="#451A03" strokeOpacity="0.22" strokeWidth="5.2" />
        {/* Rungs */}
        {[0.18, 0.36, 0.54, 0.72, 0.88].map((t, i) => (
          <g key={i}>
            <line
              x1={47 + 24 * t}
              y1={93 - 68 * t}
              x2={59 + 24 * t}
              y2={97 - 68 * t}
              stroke="#78350F"
              strokeWidth="3.6"
            />
            <line
              x1={47 + 24 * t}
              y1={93 - 68 * t}
              x2={59 + 24 * t}
              y2={97 - 68 * t}
              stroke="#FBBF24"
              strokeWidth="1.8"
            />
          </g>
        ))}
        {/* Side rails + wood highlight */}
        <line x1="47" y1="93" x2="71" y2="25" stroke="#78350F" strokeWidth="4.4" />
        <line x1="59" y1="97" x2="83" y2="29" stroke="#78350F" strokeWidth="4.4" />
        <line x1="47" y1="93" x2="71" y2="25" stroke="#F59E0B" strokeWidth="2.2" />
        <line x1="59" y1="97" x2="83" y2="29" stroke="#F59E0B" strokeWidth="2.2" />
        <line x1="47" y1="93" x2="71" y2="25" stroke="#FEF3C7" strokeOpacity="0.7" strokeWidth="0.7" />
        <line x1="59" y1="97" x2="83" y2="29" stroke="#FEF3C7" strokeOpacity="0.7" strokeWidth="0.7" />
      </g>

      {/* Main coral-rose coiled snake */}
      <g>
        <path
          d="M114 27 C94 38, 134 56, 102 74 C88 82, 114 94, 121 97"
          stroke="#0F172A"
          strokeOpacity="0.2"
          strokeWidth="8.5"
          strokeLinecap="round"
          transform="translate(0, 2)"
        />
        <path
          d="M114 27 C94 38, 134 56, 102 74 C88 82, 114 94, 121 97"
          stroke="#F43F5E"
          strokeWidth="7.2"
          strokeLinecap="round"
        />
        <path
          d="M114 27 C94 38, 134 56, 102 74 C88 82, 114 94, 121 97"
          stroke="#FDA4AF"
          strokeOpacity="0.7"
          strokeWidth="2.4"
          strokeDasharray="4 6"
          strokeLinecap="round"
        />
        {/* Snake head with forked tongue */}
        <g transform="translate(114, 27) rotate(-28)">
          <path d="M6 0 L11 0 M11 0 L13.5 -2 M11 0 L13.5 2" stroke="#EF4444" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="0" cy="0" rx="7.5" ry="6" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="1.4" />
          <circle cx="1.5" cy="-2.4" r="1.6" fill="#FFFFFF" />
          <circle cx="1.5" cy="2.4" r="1.6" fill="#FFFFFF" />
          <circle cx="2.1" cy="-2.4" r="0.85" fill="#0F172A" />
          <circle cx="2.1" cy="2.4" r="0.85" fill="#0F172A" />
        </g>
      </g>

      {/* Glossy player pawns (clean — no numbers) */}
      <g>
        <circle cx="40" cy="96" r="6.2" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="1.8" />
        <circle cx="38" cy="94" r="1.8" fill="#FFFFFF" fillOpacity="0.45" />
      </g>
      <g>
        <circle cx="94" cy="49" r="5.8" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="1.8" />
        <circle cx="92.2" cy="47.2" r="1.6" fill="#FFFFFF" fillOpacity="0.45" />
      </g>

      {/* Crisp mini die showing 6 in bottom-right corner */}
      <g transform="translate(120, 81) rotate(12)">
        <rect x="0" y="0" width="24" height="24" rx="6" fill="#0F172A" fillOpacity="0.16" transform="translate(1, 2)" />
        <rect x="0" y="0" width="24" height="24" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.6" />
        <circle cx="7" cy="6.2" r="2.1" fill="#0F172A" />
        <circle cx="17" cy="6.2" r="2.1" fill="#0F172A" />
        <circle cx="7" cy="12" r="2.1" fill="#0F172A" />
        <circle cx="17" cy="12" r="2.1" fill="#0F172A" />
        <circle cx="7" cy="17.8" r="2.1" fill="#0F172A" />
        <circle cx="17" cy="17.8" r="2.1" fill="#0F172A" />
      </g>
    </svg>
  );
}
