export function MazeCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#EEF2FF" />
      <rect x="34" y="14" width="92" height="92" rx="12" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
      {/* Stylized maze walls */}
      <path
        d="M57 14 V37 M80 14 V60 M103 37 V83 M34 60 H57 M57 60 V83 M80 83 H103"
        stroke="#1E293B"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Solution trail following open corridors */}
      <path
        d="M45.5 25.5 V48.5 H68.5 V94.5 H114.5"
        stroke="#A5B4FC"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="4 4"
      />
      <circle cx="45.5" cy="25.5" r="6" fill="#4F46E5" />
      <circle cx="114.5" cy="94.5" r="6" fill="#10B981" />
    </svg>
  );
}
