import type { FleetShipDef } from './rules';

export function BattleshipCardArt({ className = 'w-full h-full' }: { className?: string }) {
  // Zoomed-out 7x5 radar grid (16x16 cells at x=24..136, y=20..100)
  // so every ship sits comfortably inside with a full empty border margin.
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#EFF6FF" />
      {/* Radar frame */}
      <rect x="18" y="12" width="124" height="96" rx="12" fill="#1E293B" />
      {/* Grid lines (7 cols x 5 rows) */}
      {[40, 56, 72, 88, 104, 120].map((x) => (
        <line key={`v-${x}`} x1={x} y1="20" x2={x} y2="100" stroke="#334155" strokeWidth="1.2" />
      ))}
      {[36, 52, 68, 84].map((y) => (
        <line key={`h-${y}`} x1="24" y1={y} x2="136" y2={y} stroke="#334155" strokeWidth="1.2" />
      ))}
      <rect x="24" y="20" width="112" height="80" rx="4" stroke="#334155" strokeWidth="1.2" />

      {/* 4-cell Battleship (horizontal, blue) — row 1, cols 1..4 */}
      <g color="#6366F1">
        <ShipSvg id="battleship" x={40} y={36} width={64} height={16} />
      </g>
      {/* 3-cell Submarine (horizontal, red) — row 3, cols 1..3 */}
      <g color="#F43F5E">
        <ShipSvg id="submarine" x={40} y={68} width={48} height={16} />
      </g>
      {/* 2-cell Destroyer (vertical, red) — col 5, rows 2..3 */}
      <g color="#F43F5E" transform="translate(120, 52) rotate(90)">
        <ShipSvg id="destroyer" x={0} y={0} width={32} height={16} />
      </g>

      {/* High-contrast orange hit markers centered on cells */}
      <circle cx="64" cy="44" r="3.4" fill="#F97316" stroke="#FFFFFF" strokeWidth="1.2" />
      <circle cx="80" cy="44" r="3.4" fill="#F97316" stroke="#FFFFFF" strokeWidth="1.2" />
      <circle cx="64" cy="76" r="3.4" fill="#F97316" stroke="#FFFFFF" strokeWidth="1.2" />
      <circle cx="112" cy="60" r="3.4" fill="#F97316" stroke="#FFFFFF" strokeWidth="1.2" />

      {/* Subtle slate miss markers */}
      <circle cx="80" cy="28" r="2.6" fill="#94A3B8" />
      <circle cx="64" cy="60" r="2.6" fill="#94A3B8" />
      <circle cx="112" cy="44" r="2.6" fill="#94A3B8" />
    </svg>
  );
}

/**
 * Ship SVGs use exact `length * 20` by `20` viewBoxes (matching the grid cell ratio)
 * so every ship spans cleanly through both end-cell centers (x = 10 and x = W - 10)
 * on both horizontal and rotated vertical placements.
 */
export function ShipSvg({
  id,
  className = 'w-14 h-5',
  x,
  y,
  width,
  height,
}: {
  id: FleetShipDef['id'];
  className?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}) {
  switch (id) {
    case 'carrier':
      return (
        <svg viewBox="0 0 100 20" x={x} y={y} width={width} height={height} fill="none" className={className} aria-hidden="true">
          <path d="M5 4.5h88l5 5.5-5 5.5H5l-3-5.5 3-5.5Z" fill="currentColor" />
          <rect x="58" y="1" width="14" height="4" rx="1.2" fill="currentColor" opacity="0.8" />
          <line x1="12" y1="10" x2="88" y2="10" stroke="white" strokeWidth="1.3" strokeDasharray="4 3" opacity="0.55" />
        </svg>
      );
    case 'battleship':
      return (
        <svg viewBox="0 0 80 20" x={x} y={y} width={width} height={height} fill="none" className={className} aria-hidden="true">
          <path d="M5 4.5h68l5 5.5-5 5.5H5l-3-5.5 3-5.5Z" fill="currentColor" />
          <rect x="24" y="1.5" width="10" height="3.5" rx="1" fill="currentColor" opacity="0.85" />
          <rect x="44" y="1.5" width="12" height="3.5" rx="1" fill="currentColor" opacity="0.85" />
          <circle cx="18" cy="10" r="1.9" fill="white" opacity="0.55" />
          <circle cx="60" cy="10" r="1.9" fill="white" opacity="0.55" />
        </svg>
      );
    case 'cruiser':
      return (
        <svg viewBox="0 0 60 20" x={x} y={y} width={width} height={height} fill="none" className={className} aria-hidden="true">
          <path d="M5 5h48l5 5-5 5H5l-3-5 3-5Z" fill="currentColor" />
          <rect x="22" y="1.8" width="14" height="3.5" rx="1.2" fill="currentColor" opacity="0.82" />
        </svg>
      );
    case 'submarine':
      return (
        <svg viewBox="0 0 60 20" x={x} y={y} width={width} height={height} fill="none" className={className} aria-hidden="true">
          <rect x="2" y="5" width="56" height="10" rx="5" fill="currentColor" />
          <rect x="25" y="1.5" width="10" height="4" rx="1.5" fill="currentColor" />
          <line x1="30" y1="0" x2="30" y2="2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'destroyer':
      return (
        <svg viewBox="0 0 40 20" x={x} y={y} width={width} height={height} fill="none" className={className} aria-hidden="true">
          <path d="M5 5h28l5 5-5 5H5l-3-5 3-5Z" fill="currentColor" />
          <rect x="15" y="2" width="9" height="3.2" rx="1" fill="currentColor" opacity="0.82" />
        </svg>
      );
  }
}
