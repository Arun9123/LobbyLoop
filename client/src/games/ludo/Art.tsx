export function LudoCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#FEFCE8" />
      <rect x="34" y="14" width="92" height="92" rx="10" fill="white" stroke="#E2E8F0" strokeWidth="2" />
      {/* 4 colored corners */}
      <rect x="38" y="18" width="32" height="32" rx="5" fill="#4F46E5" />
      <rect x="90" y="18" width="32" height="32" rx="5" fill="#F43F5E" />
      <rect x="38" y="70" width="32" height="32" rx="5" fill="#F59E0B" />
      <rect x="90" y="70" width="32" height="32" rx="5" fill="#10B981" />
      {/* Center home */}
      <rect x="70" y="50" width="20" height="20" rx="3" fill="#0F172A" />
      <circle cx="80" cy="60" r="4" fill="white" />
      {/* Corner tokens */}
      <circle cx="54" cy="34" r="5" fill="white" />
      <circle cx="106" cy="34" r="5" fill="white" />
      <circle cx="54" cy="86" r="5" fill="white" />
      <circle cx="106" cy="86" r="5" fill="white" />
    </svg>
  );
}
