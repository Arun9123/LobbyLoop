const STONE_COLORS = ['#4F46E5', '#F43F5E', '#10B981', '#F59E0B', '#0EA5E9', '#A855F7'];

export function StoneCluster({ count, large = false }: { count: number; large?: boolean }) {
  const show = Math.min(count, large ? 16 : 9);
  const offsets: Array<[number, number]> = large
    ? [
        [20, 50], [34, 34], [34, 66], [50, 50], [50, 28], [50, 72],
        [66, 34], [66, 66], [80, 50], [27, 50], [42, 42], [42, 58],
        [58, 42], [58, 58], [73, 50], [14, 50],
      ]
    : [
        [50, 50], [34, 40], [66, 60], [35, 63], [65, 37],
        [50, 28], [50, 72], [27, 50], [73, 50],
      ];

  return (
    <svg
      viewBox={large ? '0 0 100 100' : '0 0 100 100'}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      {Array.from({ length: show }).map((_, i) => {
        const [cx, cy] = offsets[i];
        const color = STONE_COLORS[(i * 7 + count) % STONE_COLORS.length];
        const r = large ? 9 : 12;
        return (
          <g key={i}>
            <circle cx={cx} cy={cy + 2} r={r} fill="#000000" fillOpacity="0.28" />
            <circle cx={cx} cy={cy} r={r} fill={color} stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.2" />
            <circle cx={cx - r * 0.25} cy={cy - r * 0.25} r={r * 0.27} fill="#FFFFFF" fillOpacity="0.6" />
          </g>
        );
      })}
    </svg>
  );
}

export function MancalaCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#FFFBEB" />
      {/* Tall wooden board */}
      <rect x="44" y="8" width="72" height="104" rx="18" fill="#B45309" stroke="#78350F" strokeWidth="3" />
      {/* Top store */}
      <rect x="53" y="15" width="54" height="15" rx="7.5" fill="#78350F" />
      <circle cx="70" cy="22.5" r="3.6" fill="#F43F5E" />
      <circle cx="80" cy="21.5" r="3.6" fill="#0EA5E9" />
      <circle cx="90" cy="23.5" r="3.6" fill="#F59E0B" />
      {/* Bottom store */}
      <rect x="53" y="90" width="54" height="15" rx="7.5" fill="#78350F" />
      <circle cx="70" cy="97.5" r="3.6" fill="#4F46E5" />
      <circle cx="80" cy="96.5" r="3.6" fill="#10B981" />
      <circle cx="90" cy="98.5" r="3.6" fill="#A855F7" />
      {/* 4x2 pits */}
      {[0, 1, 2, 3].map((r) =>
        [0, 1].map((c) => {
          const cx = c === 0 ? 66 : 94;
          const cy = 40 + r * 14;
          return (
            <g key={`${r}-${c}`}>
              <circle cx={cx} cy={cy} r="6" fill="#78350F" />
              <circle cx={cx - 1.8} cy={cy - 1.2} r="2.1" fill={STONE_COLORS[(r * 2 + c) % STONE_COLORS.length]} />
              <circle cx={cx + 1.8} cy={cy + 1.2} r="2.1" fill={STONE_COLORS[(r * 2 + c + 3) % STONE_COLORS.length]} />
            </g>
          );
        })
      )}
    </svg>
  );
}
