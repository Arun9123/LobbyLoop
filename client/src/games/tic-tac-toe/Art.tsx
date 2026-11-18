export function TicTacToeCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" rx="16" fill="#EEF2FF" />
      {/* Grid lines */}
      <line x1="60" y1="20" x2="60" y2="100" stroke="#C7D2FE" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="100" y1="20" x2="100" y2="100" stroke="#C7D2FE" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="28" y1="46" x2="132" y2="46" stroke="#C7D2FE" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="28" y1="74" x2="132" y2="74" stroke="#C7D2FE" strokeWidth="3.5" strokeLinecap="round" />
      {/* X top-left */}
      <path d="M36 25L50 39M50 25L36 39" stroke="#4F46E5" strokeWidth="4.5" strokeLinecap="round" />
      {/* O top-right */}
      <circle cx="116" cy="32" r="8" stroke="#F43F5E" strokeWidth="4.5" />
      {/* X center */}
      <path d="M73 53L87 67M87 53L73 67" stroke="#4F46E5" strokeWidth="4.5" strokeLinecap="round" />
      {/* O bottom-left */}
      <circle cx="43" cy="88" r="8" stroke="#F43F5E" strokeWidth="4.5" />
      {/* X bottom-right */}
      <path d="M109 81L123 95M123 81L109 95" stroke="#4F46E5" strokeWidth="4.5" strokeLinecap="round" />
      {/* Win strike */}
      <line x1="32" y1="21" x2="128" y2="99" stroke="#6366F1" strokeWidth="3" strokeLinecap="round" strokeDasharray="5 5" opacity="0.7" />
    </svg>
  );
}

export function MarkX({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-label="X">
      <path
        d="M12 12L36 36M36 12L12 36"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MarkO({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-label="O">
      <circle cx="24" cy="24" r="13" stroke="currentColor" strokeWidth="6" />
    </svg>
  );
}
