import type { TutorialSlide } from '../../types/game';

function DrawEdgeSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <rect x="44" y="14" width="112" height="102" rx="14" fill="#fff" stroke="#e2e8f0" strokeWidth="2" />
      <line x1="70" y1="40" x2="100" y2="40" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
      <line x1="70" y1="40" x2="70" y2="70" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
      <line x1="100" y1="40" x2="130" y2="40" stroke="#4f46e5" strokeWidth="5" strokeLinecap="round" className="animate-tut-draw" />
      {[70, 100, 130].map((x) =>
        [40, 70, 100].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" fill="#0f172a" />)
      )}
    </svg>
  );
}

function ClaimBoxSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <rect x="44" y="14" width="112" height="102" rx="14" fill="#fff" stroke="#e2e8f0" strokeWidth="2" />
      <rect x="70" y="40" width="30" height="30" rx="3" fill="#e0e7ff" className="animate-tut-pop" />
      <text x="85" y="60" textAnchor="middle" fill="#4f46e5" fontSize="13" fontWeight="800" className="animate-tut-pop">
        +1
      </text>
      <line x1="70" y1="40" x2="100" y2="40" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
      <line x1="70" y1="40" x2="70" y2="70" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
      <line x1="70" y1="70" x2="100" y2="70" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
      <line x1="100" y1="40" x2="100" y2="70" stroke="#4f46e5" strokeWidth="5" strokeLinecap="round" className="animate-tut-draw" />
      {[70, 100, 130].map((x) =>
        [40, 70, 100].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" fill="#0f172a" />)
      )}
    </svg>
  );
}

function ChainBonusSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <rect x="44" y="14" width="112" height="102" rx="14" fill="#fff" stroke="#e2e8f0" strokeWidth="2" />
      <rect x="70" y="40" width="30" height="30" fill="#e0e7ff" />
      <rect x="100" y="40" width="30" height="30" fill="#e0e7ff" className="animate-tut-pop" />
      <text x="115" y="60" textAnchor="middle" fill="#4f46e5" fontSize="12" fontWeight="800" className="animate-tut-pop">
        +2
      </text>
      <line x1="70" y1="40" x2="130" y2="40" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="70" y1="70" x2="130" y2="70" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="70" y1="40" x2="70" y2="70" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="130" y1="40" x2="130" y2="70" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
      {/* Shared middle edge completes two boxes at once */}
      <line x1="100" y1="40" x2="100" y2="70" stroke="#4f46e5" strokeWidth="5" strokeLinecap="round" className="animate-tut-draw" />
      {[70, 100, 130].map((x) =>
        [40, 70, 100].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" fill="#0f172a" />)
      )}
    </svg>
  );
}

function MostBoxesWinSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <rect x="44" y="14" width="112" height="102" rx="14" fill="#fff" stroke="#e2e8f0" strokeWidth="2" />
      <rect x="70" y="40" width="30" height="30" fill="#e0e7ff" />
      <rect x="100" y="40" width="30" height="30" fill="#e0e7ff" />
      <rect x="70" y="70" width="30" height="30" fill="#e0e7ff" />
      <rect x="100" y="70" width="30" height="30" fill="#ffe4e6" />
      <line x1="70" y1="40" x2="130" y2="40" stroke="#64748b" strokeWidth="3.5" />
      <line x1="70" y1="70" x2="130" y2="70" stroke="#64748b" strokeWidth="3.5" />
      <line x1="70" y1="100" x2="130" y2="100" stroke="#64748b" strokeWidth="3.5" />
      <line x1="70" y1="40" x2="70" y2="100" stroke="#64748b" strokeWidth="3.5" />
      <line x1="100" y1="40" x2="100" y2="100" stroke="#64748b" strokeWidth="3.5" />
      <line x1="130" y1="40" x2="130" y2="100" stroke="#64748b" strokeWidth="3.5" />
      {[70, 100, 130].map((x) =>
        [40, 70, 100].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" fill="#0f172a" />)
      )}
    </svg>
  );
}

export const dotsAndBoxesTutorial: TutorialSlide[] = [
  {
    title: '5×5 Grid of Boxes',
    description: 'The board is a 6×6 grid of dots forming 25 boxes. On your turn, tap between two adjacent dots to draw a horizontal or vertical edge.',
    Illustration: DrawEdgeSvg,
  },
  {
    title: 'Complete a Box to Score',
    description: 'Drawing the 4th side of any 1×1 square claims that box in your color (+1 point) and immediately grants you an extra turn.',
    Illustration: ClaimBoxSvg,
  },
  {
    title: 'Chain Boxes & Double Claims',
    description: 'Keep playing as long as you keep closing boxes. One shared edge can even close two adjacent boxes at once!',
    Illustration: ChainBonusSvg,
  },
  {
    title: 'Most Boxes Wins',
    description: 'When all 25 boxes are claimed, the player with the highest score wins (or it’s a draw if tied).',
    Illustration: MostBoxesWinSvg,
  },
];
