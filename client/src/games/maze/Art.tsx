export function MazeCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#EEF2FF" />
      <rect x="34" y="14" width="92" height="92" rx="12" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
      {/* Stylized maze walls */}
      <path
        d="M57 14 V60 M80 37 V83 M103 14 V37 M57 83 H103 M34 60 H57 M80 60 H126"
        stroke="#1E293B"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Solution trail */}
      <path
        d="M45 26 V48 H68 V94 H114 V72"
        stroke="#A5B4FC"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="4 4"
      />
      <circle cx="45" cy="26" r="6" fill="#4F46E5" />
      <circle cx="114" cy="94" r="6" fill="#10B981" />
    </svg>
  );
}
