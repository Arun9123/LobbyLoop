import type { TargetKind } from './rules';

export function MoleSvg({
  kind,
  className = 'w-full h-full',
  width,
  height,
  x,
  y,
}: {
  kind: TargetKind;
  className?: string;
  width?: number;
  height?: number;
  x?: number;
  y?: number;
}) {
  if (kind === 'bomb') {
    return (
      <svg viewBox="0 0 64 64" width={width} height={height} x={x} y={y} fill="none" className={className} aria-hidden="true">
        {/* Fuse spark */}
        <path d="M36 16 Q42 8 48 11" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="49" cy="11" r="4.5" fill="#F59E0B" />
        <circle cx="49" cy="11" r="2.2" fill="#FEF08A" />
        {/* Cap */}
        <rect x="26" y="15" width="12" height="6" rx="2" fill="#475569" stroke="#0F172A" strokeWidth="1.8" />
        {/* Body */}
        <circle cx="32" cy="36" r="18" fill="#1E293B" stroke="#0F172A" strokeWidth="2.2" />
        <ellipse cx="25" cy="29" rx="5" ry="3.2" fill="#64748B" fillOpacity="0.65" transform="rotate(-30 25 29)" />
        {/* Warning stripe */}
        <path d="M16 37 H48" stroke="#F43F5E" strokeWidth="3.5" />
        <text x="32" y="49" textAnchor="middle" fill="#FCA5A5" fontSize="11" fontWeight="900">
          !
        </text>
      </svg>
    );
  }

  const isGold = kind === 'gold';
  const fur = isGold ? '#B45309' : '#78350F';
  const furLight = isGold ? '#D97706' : '#92400E';
  const snout = isGold ? '#FEF3C7' : '#FDE68A';

  return (
    <svg viewBox="0 0 64 64" width={width} height={height} x={x} y={y} fill="none" className={className} aria-hidden="true">
      {/* Ears */}
      <circle cx="19" cy="25" r="5.5" fill={fur} stroke="#451A03" strokeWidth="1.8" />
      <circle cx="45" cy="25" r="5.5" fill={fur} stroke="#451A03" strokeWidth="1.8" />
      {/* Body */}
      <path
        d="M14 54 V34 C14 21 22 15 32 15 C42 15 50 21 50 34 V54 Z"
        fill={fur}
        stroke="#451A03"
        strokeWidth="2"
      />
      <ellipse cx="32" cy="40" rx="14" ry="12" fill={furLight} />
      {/* Golden helmet for gold mole */}
      {isGold && (
        <g>
          <path
            d="M15 26 C15 14 23 8 32 8 C41 8 49 14 49 26 Z"
            fill="#FBBF24"
            stroke="#92400E"
            strokeWidth="2"
          />
          <rect x="13" y="24" width="38" height="4.5" rx="2.2" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
          <circle cx="32" cy="17" r="3.5" fill="#FEF08A" />
        </g>
      )}
      {/* Eyes */}
      <circle cx="25" cy="33" r="2.8" fill="#0F172A" />
      <circle cx="39" cy="33" r="2.8" fill="#0F172A" />
      <circle cx="24.2" cy="32" r="1" fill="#FFFFFF" />
      <circle cx="38.2" cy="32" r="1" fill="#FFFFFF" />
      {/* Snout */}
      <ellipse cx="32" cy="41.5" rx="8.5" ry="6" fill={snout} stroke="#92400E" strokeWidth="1.2" />
      <ellipse cx="32" cy="39.5" rx="3.4" ry="2.2" fill="#F43F5E" />
      {/* Teeth */}
      <rect x="29.5" y="43.5" width="2.4" height="3.2" rx="0.5" fill="#FFFFFF" stroke="#92400E" strokeWidth="0.6" />
      <rect x="32.1" y="43.5" width="2.4" height="3.2" rx="0.5" fill="#FFFFFF" stroke="#92400E" strokeWidth="0.6" />
    </svg>
  );
}

export function WhackAMoleCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <defs>
        {/* Clips the mole cleanly along the curved front lip of the left hole */}
        <clipPath id="wam-hole-clip">
          <path d="M20 20 H70 V84 A18 8 0 0 1 34 84 H20 Z" />
        </clipPath>
      </defs>
      <rect width="160" height="120" fill="#ECFDF5" />
      {/* Grass cabinet */}
      <rect x="20" y="34" width="120" height="72" rx="16" fill="#22C55E" stroke="#15803D" strokeWidth="3" />
      {/* Back row: 2 empty holes */}
      <ellipse cx="52" cy="54" rx="14.5" ry="6" fill="#451A03" />
      <ellipse cx="108" cy="54" rx="14.5" ry="6" fill="#451A03" />
      {/* Front row holes */}
      <ellipse cx="52" cy="84" rx="18" ry="8" fill="#451A03" />
      <ellipse cx="108" cy="84" rx="18" ry="8" fill="#451A03" />
      {/* Mole emerging seamlessly out of left hole (body extended into the dirt hole) */}
      <g clipPath="url(#wam-hole-clip)">
        <MoleSvg kind="gold" x={29} y={46} width={46} height={46} />
        <rect x="39.1" y="83.5" width="25.8" height="10.5" fill="#B45309" />
        <line x1="39.1" y1="83.5" x2="39.1" y2="94" stroke="#451A03" strokeWidth="1.44" />
        <line x1="64.9" y1="83.5" x2="64.9" y2="94" stroke="#451A03" strokeWidth="1.44" />
      </g>
      {/* Front rim of grass lip across the lower curve of the hole */}
      <path d="M34 84 A18 8 0 0 0 70 84" stroke="#15803D" strokeWidth="2.8" strokeLinecap="round" fill="none" />
      {/* Swinging wooden mallet */}
      <g transform="translate(108, 34) rotate(-32)">
        <rect x="-4" y="8" width="8" height="44" rx="3" fill="#D97706" stroke="#78350F" strokeWidth="2" />
        <rect x="-20" y="-12" width="40" height="24" rx="6" fill="#EF4444" stroke="#991B1B" strokeWidth="2.2" />
        <rect x="-20" y="-12" width="8" height="24" rx="3" fill="#FDE68A" stroke="#991B1B" strokeWidth="1.5" />
        <rect x="12" y="-12" width="8" height="24" rx="3" fill="#FDE68A" stroke="#991B1B" strokeWidth="1.5" />
      </g>
      {/* Impact stars */}
      <path d="M82 28 L86 22 M76 34 L69 32 M89 35 L95 39" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
