export function TicTacToeCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" rx="16" fill="#EEF2FF" />
      {/* Square 3x3 grid (90x90 centered: x=35..125, y=15..105) */}
      <line x1="65" y1="15" x2="65" y2="105" stroke="#C7D2FE" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="95" y1="15" x2="95" y2="105" stroke="#C7D2FE" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="35" y1="45" x2="125" y2="45" stroke="#C7D2FE" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="35" y1="75" x2="125" y2="75" stroke="#C7D2FE" strokeWidth="3.5" strokeLinecap="round" />

      {/* Red X in 1st box (top-left: center 50,30) */}
      <path d="M43 23L57 37M57 23L43 37" stroke="#F43F5E" strokeWidth="4.2" strokeLinecap="round" />
      {/* Red X in 9th box (bottom-right: center 110,90) */}
      <path d="M103 83L117 97M117 83L103 97" stroke="#F43F5E" strokeWidth="4.2" strokeLinecap="round" />

      {/* Blue O's winning on the right diagonal: (110,30), (80,60), (50,90) */}
      <circle cx="110" cy="30" r="8" stroke="#4F46E5" strokeWidth="4.2" />
      <circle cx="80" cy="60" r="8" stroke="#4F46E5" strokeWidth="4.2" />
      <circle cx="50" cy="90" r="8" stroke="#4F46E5" strokeWidth="4.2" />

      {/* Blue dotted win line along the right diagonal */}
      <line
        x1="118"
        y1="22"
        x2="42"
        y2="98"
        stroke="#4F46E5"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="5 5"
        opacity="0.85"
      />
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
