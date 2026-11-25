export function OthelloCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" rx="16" fill="#ECFDF5" />
      <rect x="34" y="14" width="92" height="92" rx="12" fill="#065F46" />
      {/* 4x4 stylized grid */}
      {[57, 80, 103].map((x) => (
        <line key={`v-${x}`} x1={x} y1="18" x2={x} y2="102" stroke="#047857" strokeWidth="2" />
      ))}
      {[37, 60, 83].map((y) => (
        <line key={`h-${y}`} x1="38" y1={y} x2="122" y2={y} stroke="#047857" strokeWidth="2" />
      ))}
      {/* Discs */}
      <circle cx="68.5" cy="48.5" r="8" fill="#10B981" />
      <circle cx="91.5" cy="48.5" r="8" fill="#0F172A" />
      <circle cx="68.5" cy="71.5" r="8" fill="#0F172A" />
      <circle cx="91.5" cy="71.5" r="8" fill="#10B981" />
      <circle cx="45.5" cy="48.5" r="8" fill="#0F172A" opacity="0.85" />
      <circle cx="114.5" cy="71.5" r="8" fill="#10B981" opacity="0.85" />
    </svg>
  );
}
