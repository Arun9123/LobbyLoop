export function NutsAndBoltsCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#FFFBEB" />
      <rect x="26" y="14" width="108" height="92" rx="14" fill="#FDE68A" stroke="#D97706" strokeWidth="2.5" />
      {/* Bottom plank */}
      <line x1="48" y1="78" x2="112" y2="78" stroke="#0EA5E9" strokeWidth="18" strokeLinecap="round" />
      {/* Top diagonal plank */}
      <line x1="48" y1="42" x2="112" y2="78" stroke="#F43F5E" strokeWidth="18" strokeLinecap="round" />
      {/* Upper horizontal plank */}
      <line x1="48" y1="42" x2="112" y2="42" stroke="#10B981" strokeWidth="18" strokeLinecap="round" />
      {/* Bolts */}
      {[
        [48, 42],
        [112, 42],
        [48, 78],
        [112, 78],
      ].map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy} r="6.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
          <circle cx={cx} cy={cy} r="2.5" fill="#475569" />
        </g>
      ))}
    </svg>
  );
}
