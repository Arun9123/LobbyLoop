import { useId } from 'react';

export function RubyIcon({ className = 'w-4 h-4' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const gradMain = `ruby-main-${uid}`;
  const gradTop = `ruby-top-${uid}`;
  const gradSide = `ruby-side-${uid}`;
  const sheenGrad = `ruby-sheen-grad-${uid}`;
  const clipId = `ruby-clip-${uid}`;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradMain} x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="45%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id={gradTop} x1="16" y1="4" x2="16" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE4E6" />
          <stop offset="100%" stopColor="#F43F5E" />
        </linearGradient>
        <linearGradient id={gradSide} x1="4" y1="12" x2="16" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
        <linearGradient id={sheenGrad} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipId}>
          <polygon points="9,4 23,4 29,12 16,28 3,12" />
        </clipPath>
        <style>{`
          @keyframes ll-ruby-sheen-${uid} {
            0% {
              transform: translateX(-34px);
            }
            48% {
              transform: translateX(36px);
            }
            100% {
              transform: translateX(36px);
            }
          }
          .ll-ruby-sheen-${uid} {
            animation: ll-ruby-sheen-${uid} 2.1s ease-in-out infinite;
          }
        `}</style>
      </defs>

      {/* Outer Gem Silhouette */}
      <polygon
        points="9,4 23,4 29,12 16,28 3,12"
        fill={`url(#${gradMain})`}
        stroke="#9F1239"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Top Crown Facets */}
      <polygon points="9,4 23,4 20,12 12,12" fill={`url(#${gradTop})`} />
      <polygon points="9,4 12,12 3,12" fill="#FDA4AF" opacity="0.85" />
      <polygon points="23,4 29,12 20,12" fill="#E11D48" opacity="0.9" />
      {/* Lower Pavilion Facets */}
      <polygon points="3,12 12,12 16,28" fill={`url(#${gradSide})`} />
      <polygon points="20,12 29,12 16,28" fill="#881337" opacity="0.85" />
      <polygon points="12,12 20,12 16,28" fill="#F43F5E" opacity="0.9" />
      {/* Specular Sparkle */}
      <polygon points="10.5,6 15,6 13.5,9.5" fill="#FFFFFF" opacity="0.7" />
      {/* Moving Reflection Sheen */}
      <g clipPath={`url(#${clipId})`}>
        <polygon
          className={`ll-ruby-sheen-${uid}`}
          points="2,2 12,2 4,30 -6,30"
          fill={`url(#${sheenGrad})`}
        />
      </g>
    </svg>
  );
}
