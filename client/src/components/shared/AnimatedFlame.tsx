import { useId } from 'react';

export function AnimatedFlame({
  active = true,
  className = 'w-16 h-16',
}: {
  active?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const outerGrad = `flame-outer-${uid}`;
  const midGrad = `flame-mid-${uid}`;
  const innerGrad = `flame-inner-${uid}`;
  const glowGrad = `flame-glow-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={glowGrad} cx="50%" cy="62%" r="44%">
          <stop offset="0%" stopColor={active ? '#FB923C' : '#94A3B8'} stopOpacity="0.32" />
          <stop offset="100%" stopColor={active ? '#FB923C' : '#94A3B8'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={outerGrad} x1="32" y1="6" x2="32" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={active ? '#FACC15' : '#CBD5E1'} />
          <stop offset="45%" stopColor={active ? '#F97316' : '#94A3B8'} />
          <stop offset="100%" stopColor={active ? '#DC2626' : '#64748B'} />
        </linearGradient>
        <linearGradient id={midGrad} x1="32" y1="16" x2="32" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={active ? '#FDE047' : '#E2E8F0'} />
          <stop offset="100%" stopColor={active ? '#FB923C' : '#94A3B8'} />
        </linearGradient>
        <linearGradient id={innerGrad} x1="32" y1="28" x2="32" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={active ? '#FFFFFF' : '#F8FAFC'} />
          <stop offset="100%" stopColor={active ? '#FEF08A' : '#CBD5E1'} />
        </linearGradient>
      </defs>

      {active && (
        <style>{`
          @keyframes ll-flame-sway-${uid} {
            0%, 100% { transform: scaleY(1) scaleX(1) skewX(0deg); }
            20% { transform: scaleY(1.11) scaleX(0.95) skewX(-5deg); }
            45% { transform: scaleY(0.93) scaleX(1.05) skewX(4deg); }
            70% { transform: scaleY(1.09) scaleX(0.96) skewX(-3.5deg); }
            85% { transform: scaleY(0.96) scaleX(1.03) skewX(3deg); }
          }
          @keyframes ll-flame-core-${uid} {
            0%, 100% { transform: scale(1) translateY(0px); opacity: 0.92; }
            50% { transform: scale(1.14) translateY(-1.5px); opacity: 1; }
          }
          @keyframes ll-spark-${uid} {
            0% { transform: translateY(2px) scale(0.8); opacity: 0.2; }
            50% { transform: translateY(-4px) scale(1.25); opacity: 1; }
            100% { transform: translateY(-7px) scale(0.7); opacity: 0; }
          }
          .ll-outer-${uid} {
            transform-origin: 32px 56px;
            animation: ll-flame-sway-${uid} 2.2s ease-in-out infinite;
          }
          .ll-core-${uid} {
            transform-origin: 32px 53px;
            animation: ll-flame-core-${uid} 1.5s ease-in-out infinite;
          }
          .ll-spark-a-${uid} {
            animation: ll-spark-${uid} 1.8s ease-out infinite;
          }
          .ll-spark-b-${uid} {
            animation: ll-spark-${uid} 2.3s ease-out 0.45s infinite;
          }
        `}</style>
      )}

      {/* Ambient Glow */}
      <circle cx="32" cy="39" r="24" fill={`url(#${glowGrad})`} />

      {/* Floating Sparks */}
      {active && (
        <>
          <circle className={`ll-spark-a-${uid}`} cx="20" cy="18" r="1.6" fill="#FBBF24" />
          <circle className={`ll-spark-b-${uid}`} cx="45" cy="21" r="1.3" fill="#FB923C" />
        </>
      )}

      {/* Outer Flame Silhouette */}
      <path
        className={active ? `ll-outer-${uid}` : undefined}
        d="M34 6C34 6 39.5 14.5 39 21.5C41.8 19.6 43.2 16.5 43.2 16.5C47.2 21.8 49.5 28.4 49.5 35.5C49.5 47.4 41.7 57 32 57C22.3 57 14.5 47.4 14.5 35.5C14.5 26.8 19.5 19.4 24.4 15C23.9 21.2 27.6 24.8 30.2 24.8C27.8 17.6 34 6 34 6Z"
        fill={`url(#${outerGrad})`}
      />

      {/* Mid Flame Layer */}
      <path
        className={active ? `ll-outer-${uid}` : undefined}
        d="M32.5 17C32.5 17 42.5 25.5 42.5 37.5C42.5 46.6 37.8 54 32 54C26.2 54 21.5 46.6 21.5 37.5C21.5 30.8 25.2 25.5 28 22.5C27.6 26.8 30 29.2 31.8 29.2C30.4 24.5 32.5 17 32.5 17Z"
        fill={`url(#${midGrad})`}
      />

      {/* Bright Inner Core */}
      <path
        className={active ? `ll-core-${uid}` : undefined}
        d="M32 30C32 30 37.5 35.4 37.5 42.5C37.5 48.2 35 53 32 53C29 53 26.5 48.2 26.5 42.5C26.5 35.4 32 30 32 30Z"
        fill={`url(#${innerGrad})`}
      />
    </svg>
  );
}
