export function MazeCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#EEF2FF" />
      <rect x="32" y="12" width="96" height="96" rx="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.8" />
      {/* Subtle 6x6 floor grid */}
      {[1, 2, 3, 4, 5].map((i) => (
        <g key={i} stroke="#E2E8F0" strokeWidth="0.8">
          <line x1={32 + i * 16} y1="12" x2={32 + i * 16} y2="108" />
          <line x1="32" y1={12 + i * 16} x2="128" y2={12 + i * 16} />
        </g>
      ))}
      {/* Unique solution trail following open corridors */}
      <path
        d="M40 20 L56 20 L56 36 L40 36 L40 52 L40 68 L56 68 L56 52 L72 52 L72 36 L88 36 L88 20 L104 20 L104 36 L104 52 L120 52 L120 68 L104 68 L104 84 L88 84 L88 100 L104 100 L120 100"
        stroke="#818CF8"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="3.5 3.5"
      />
      {/* Verified 6x6 perfect maze walls (exactly 1 simple path) */}
      <path
        d="M32 28 H48 M80 12 V28 M64 28 H80 M64 28 V44 M48 44 H64 M96 28 V44 M80 44 H96 M112 28 V44 M112 44 H128 M48 44 V60 M64 60 H80 M96 44 V60 M96 60 H112 M64 60 V76 M48 76 H64 M64 76 H80 M96 60 V76 M80 76 H96 M112 76 H128 M48 92 H64 M80 76 V92 M96 92 H112 M112 92 H128 M64 92 V108 M80 92 V108"
        stroke="#1E293B"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Start & Goal markers */}
      <circle cx="40" cy="20" r="4.6" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="1.2" />
      <circle cx="120" cy="100" r="4.6" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.2" />
    </svg>
  );
}
