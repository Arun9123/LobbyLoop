export function GoogleFeudCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#EFF6FF" />
      {/* Search bar */}
      <rect x="20" y="20" width="120" height="24" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <circle cx="34" cy="32" r="5" stroke="#3B82F6" strokeWidth="2" />
      <line x1="37.5" y1="35.5" x2="41" y2="39" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" />
      <text x="48" y="36" fill="#334155" fontSize="9.5" fontWeight="700">How do I...</text>
      {/* Autocomplete ranked pills */}
      <rect x="24" y="52" width="112" height="16" rx="6" fill="#4F46E5" />
      <text x="34" y="63" fill="#FFFFFF" fontSize="8.5" fontWeight="700">1. screenshot</text>
      <text x="128" y="63" textAnchor="end" fill="#FDE68A" fontSize="8.5" fontWeight="800">10,000</text>
      <rect x="24" y="72" width="112" height="16" rx="6" fill="#E2E8F0" />
      <rect x="24" y="92" width="112" height="14" rx="6" fill="#E2E8F0" opacity="0.7" />
    </svg>
  );
}
