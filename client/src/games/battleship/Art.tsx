import type { FleetShipDef } from './rules';

export function BattleshipCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#EFF6FF" />
      {/* Radar grid */}
      <rect x="24" y="14" width="112" height="92" rx="12" fill="#1E293B" />
      {[46, 68, 90, 112].map((x) => (
        <line key={`v-${x}`} x1={x} y1="18" x2={x} y2="102" stroke="#334155" strokeWidth="1.5" />
      ))}
      {[37, 60, 83].map((y) => (
        <line key={`h-${y}`} x1="28" y1={y} x2="132" y2={y} stroke="#334155" strokeWidth="1.5" />
      ))}
      {/* 4-tile Battleship (exact game SVG) */}
      <g color="#6366F1">
        <svg x="26" y="20" width="84" height="22" viewBox="0 0 84 24" fill="none">
          <path d="M8 7h64l10 5-10 5H8l-6-5 6-5Z" fill="currentColor" />
          <rect x="26" y="4" width="10" height="4" rx="1" fill="currentColor" />
          <rect x="46" y="4" width="12" height="4" rx="1" fill="currentColor" />
          <circle cx="22" cy="12" r="2.2" fill="white" opacity="0.65" />
          <circle cx="60" cy="12" r="2.2" fill="white" opacity="0.65" />
        </svg>
      </g>
      {/* 2-tile Destroyer (exact game SVG) */}
      <g color="#38BDF8">
        <svg x="68" y="66" width="44" height="22" viewBox="0 0 52 24" fill="none">
          <path d="M5 8h36l9 4-9 4H5l-3-4 3-4Z" fill="currentColor" />
          <rect x="18" y="5" width="9" height="3.5" rx="1" fill="currentColor" opacity="0.8" />
        </svg>
      </g>
      {/* Hit markers */}
      <circle cx="57" cy="32" r="4.5" fill="#F43F5E" />
      <circle cx="79" cy="32" r="4.5" fill="#F43F5E" />
      {/* Miss marker */}
      <circle cx="101" cy="54" r="3.5" fill="#94A3B8" />
    </svg>
  );
}

export function ShipSvg({
  id,
  className = 'w-14 h-5',
}: {
  id: FleetShipDef['id'];
  className?: string;
}) {
  switch (id) {
    case 'carrier':
      return (
        <svg viewBox="0 0 100 24" fill="none" className={className} aria-hidden="true">
          <path d="M6 7h82l8 5-8 5H6l-4-5 4-5Z" fill="currentColor" />
          <rect x="58" y="2" width="14" height="5" rx="1.5" fill="currentColor" opacity="0.75" />
          <line x1="16" y1="12" x2="80" y2="12" stroke="white" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.6" />
        </svg>
      );
    case 'battleship':
      return (
        <svg viewBox="0 0 84 24" fill="none" className={className} aria-hidden="true">
          <path d="M8 7h64l10 5-10 5H8l-6-5 6-5Z" fill="currentColor" />
          <rect x="26" y="4" width="10" height="4" rx="1" fill="currentColor" />
          <rect x="46" y="4" width="12" height="4" rx="1" fill="currentColor" />
          <circle cx="22" cy="12" r="2.2" fill="white" opacity="0.65" />
          <circle cx="60" cy="12" r="2.2" fill="white" opacity="0.65" />
        </svg>
      );
    case 'cruiser':
      return (
        <svg viewBox="0 0 68 24" fill="none" className={className} aria-hidden="true">
          <path d="M6 8h50l10 4-10 4H6l-4-4 4-4Z" fill="currentColor" />
          <rect x="24" y="4" width="14" height="4" rx="1.5" fill="currentColor" opacity="0.8" />
        </svg>
      );
    case 'submarine':
      return (
        <svg viewBox="0 0 68 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="7" width="60" height="10" rx="5" fill="currentColor" />
          <rect x="28" y="3" width="10" height="5" rx="2" fill="currentColor" />
          <line x1="33" y1="0" x2="33" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'destroyer':
      return (
        <svg viewBox="0 0 52 24" fill="none" className={className} aria-hidden="true">
          <path d="M5 8h36l9 4-9 4H5l-3-4 3-4Z" fill="currentColor" />
          <rect x="18" y="5" width="9" height="3.5" rx="1" fill="currentColor" opacity="0.8" />
        </svg>
      );
  }
}
