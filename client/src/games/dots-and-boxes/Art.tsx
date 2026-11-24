export function DotsAndBoxesCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" rx="16" fill="#F0FDF4" />
      {/* Claimed boxes */}
      <rect x="44" y="24" width="36" height="36" rx="4" fill="#E0E7FF" />
      <rect x="80" y="60" width="36" height="36" rx="4" fill="#FFE4E6" />
      {/* Edges */}
      <line x1="44" y1="24" x2="80" y2="24" stroke="#4F46E5" strokeWidth="4" strokeLinecap="round" />
      <line x1="44" y1="60" x2="80" y2="60" stroke="#4F46E5" strokeWidth="4" strokeLinecap="round" />
      <line x1="44" y1="24" x2="44" y2="60" stroke="#4F46E5" strokeWidth="4" strokeLinecap="round" />
      <line x1="80" y1="24" x2="80" y2="60" stroke="#4F46E5" strokeWidth="4" strokeLinecap="round" />

      <line x1="80" y1="60" x2="116" y2="60" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
      <line x1="80" y1="96" x2="116" y2="96" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
      <line x1="80" y1="60" x2="80" y2="96" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
      <line x1="116" y1="60" x2="116" y2="96" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />

      {/* Dots (3x3 stylized) */}
      {[44, 80, 116].map((cx) =>
        [24, 60, 96].map((cy) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5" fill="#0F172A" />
        ))
      )}
    </svg>
  );
}
