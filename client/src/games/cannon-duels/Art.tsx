export function CannonDuelsCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      {/* Daylight sky */}
      <rect width="160" height="120" fill="#E0F2FE" />
      <circle cx="34" cy="24" r="9" fill="#FFFFFF" fillOpacity="0.9" />
      <circle cx="44" cy="24" r="7" fill="#FFFFFF" fillOpacity="0.9" />
      <circle cx="122" cy="26" r="8" fill="#FFFFFF" fillOpacity="0.85" />

      {/* Rolling green + brown terrain */}
      <path
        d="M0 92 Q36 80 62 72 Q80 62 98 72 Q126 84 160 88 L160 120 L0 120 Z"
        fill="#78350F"
      />
      <path
        d="M0 92 Q36 80 62 72 Q80 62 98 72 Q126 84 160 88"
        stroke="#16A34A"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />

      {/* Trajectory arc */}
      <path
        d="M36 74 Q80 18 124 68"
        stroke="#F97316"
        strokeWidth="1.8"
        strokeDasharray="4 3"
        strokeLinecap="round"
      />
      <circle cx="80" cy="40" r="3.5" fill="#F97316" />
      <circle cx="80" cy="40" r="1.5" fill="#FDE047" />

      {/* Blast ring near Red tank */}
      <circle cx="122" cy="74" r="9" fill="#FB923C" fillOpacity="0.35" stroke="#EF4444" strokeWidth="1.2" strokeDasharray="2.5 2" />

      {/* P1 Indigo Tank (left) */}
      <g transform="translate(26, 78)">
        <line x1="0" y1="-2" x2="10" y2="-9" stroke="#312E81" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="-8" y="-3" width="16" height="6" rx="3" fill="#4F46E5" />
        <circle cx="0" cy="-3" r="4" fill="#312E81" />
      </g>

      {/* P2 Rose Tank (right) */}
      <g transform="translate(132, 78)">
        <line x1="0" y1="-2" x2="-10" y2="-9" stroke="#9F1239" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="-8" y="-3" width="16" height="6" rx="3" fill="#F43F5E" />
        <circle cx="0" cy="-3" r="4" fill="#9F1239" />
      </g>
    </svg>
  );
}
