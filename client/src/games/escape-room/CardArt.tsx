export function EscapeRoomCardArt({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="160" height="120" fill="#0F172A" />
      <rect x="48" y="20" width="64" height="80" rx="8" fill="#1E293B" stroke="#6366F1" strokeWidth="2.5" />
      <rect x="56" y="28" width="48" height="64" rx="4" fill="#312E81" opacity="0.55" />
      <circle cx="80" cy="56" r="10" fill="#F59E0B" />
      <path d="M76 62 L84 62 L86 78 L74 78 Z" fill="#F59E0B" />
      <circle cx="80" cy="56" r="4" fill="#0F172A" />
      <circle cx="124" cy="40" r="11" stroke="#38BDF8" strokeWidth="2.5" fill="#0F172A" />
      <line x1="132" y1="48" x2="142" y2="58" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
      <circle cx="28" cy="34" r="3" fill="#818CF8" />
      <circle cx="22" cy="82" r="2.5" fill="#38BDF8" />
      <circle cx="136" cy="88" r="3" fill="#F59E0B" />
    </svg>
  );
}
