export function LudoCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#FEFCE8" />
      <rect x="34" y="14" width="92" height="92" rx="10" fill="white" stroke="#CBD5E1" strokeWidth="2" />
      {/* 4 colored corner yards */}
      <rect x="37" y="17" width="33" height="33" rx="5" fill="#4F46E5" />
      <rect x="90" y="17" width="33" height="33" rx="5" fill="#F43F5E" />
      <rect x="37" y="70" width="33" height="33" rx="5" fill="#F59E0B" />
      <rect x="90" y="70" width="33" height="33" rx="5" fill="#10B981" />
      {/* Inner white yard pads with 2x2 tokens */}
      <rect x="42" y="22" width="23" height="23" rx="4" fill="white" fillOpacity="0.92" />
      <circle cx="48.5" cy="28.5" r="3.5" fill="#4F46E5" />
      <circle cx="58.5" cy="28.5" r="3.5" fill="#4F46E5" />
      <circle cx="48.5" cy="38.5" r="3.5" fill="#4F46E5" />
      <circle cx="58.5" cy="38.5" r="3.5" fill="#4F46E5" />

      <rect x="95" y="22" width="23" height="23" rx="4" fill="white" fillOpacity="0.92" />
      <circle cx="101.5" cy="28.5" r="3.5" fill="#F43F5E" />
      <circle cx="111.5" cy="28.5" r="3.5" fill="#F43F5E" />
      <circle cx="101.5" cy="38.5" r="3.5" fill="#F43F5E" />
      <circle cx="111.5" cy="38.5" r="3.5" fill="#F43F5E" />

      <rect x="42" y="75" width="23" height="23" rx="4" fill="white" fillOpacity="0.92" />
      <circle cx="48.5" cy="81.5" r="3.5" fill="#F59E0B" />
      <circle cx="58.5" cy="81.5" r="3.5" fill="#F59E0B" />
      <circle cx="48.5" cy="91.5" r="3.5" fill="#F59E0B" />
      <circle cx="58.5" cy="91.5" r="3.5" fill="#F59E0B" />

      <rect x="95" y="75" width="23" height="23" rx="4" fill="white" fillOpacity="0.92" />
      <circle cx="101.5" cy="81.5" r="3.5" fill="#10B981" />
      <circle cx="111.5" cy="81.5" r="3.5" fill="#10B981" />
      <circle cx="101.5" cy="91.5" r="3.5" fill="#10B981" />
      <circle cx="111.5" cy="91.5" r="3.5" fill="#10B981" />

      {/* Home stretch lanes extended to connect to each house */}
      <rect x="76.5" y="24" width="7" height="26" fill="#F43F5E" fillOpacity="0.28" />
      <rect x="83.5" y="24" width="6.5" height="7" fill="#F43F5E" fillOpacity="0.28" />

      <rect x="76.5" y="70" width="7" height="26" fill="#F59E0B" fillOpacity="0.28" />
      <rect x="70" y="89" width="6.5" height="7" fill="#F59E0B" fillOpacity="0.28" />

      <rect x="44" y="56.5" width="26" height="7" fill="#4F46E5" fillOpacity="0.28" />
      <rect x="44" y="50" width="7" height="6.5" fill="#4F46E5" fillOpacity="0.28" />

      <rect x="90" y="56.5" width="26" height="7" fill="#10B981" fillOpacity="0.28" />
      <rect x="109" y="63.5" width="7" height="6.5" fill="#10B981" fillOpacity="0.28" />

      {/* Center 4-triangle home */}
      <polygon points="70,50 90,50 80,60" fill="#F43F5E" />
      <polygon points="90,50 90,70 80,60" fill="#10B981" />
      <polygon points="70,70 90,70 80,60" fill="#F59E0B" />
      <polygon points="70,50 70,70 80,60" fill="#4F46E5" />
      <circle cx="80" cy="60" r="3" fill="white" />
    </svg>
  );
}
