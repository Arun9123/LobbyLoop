import type { TutorialSlide } from '../../types/game';

const flatHexPts = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i);
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

function ConnectEdgesSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      {/* Slanted Blue Top & Bottom, Vertical Red Left & Right */}
      <line x1="68" y1="18" x2="132" y2="44" stroke="#4F46E5" strokeWidth="4" strokeLinecap="round" />
      <line x1="68" y1="86" x2="132" y2="112" stroke="#4F46E5" strokeWidth="4" strokeLinecap="round" />
      <line x1="68" y1="22" x2="68" y2="82" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
      <line x1="132" y1="48" x2="132" y2="108" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
      {[
        { x: 100, y: 36, f: '#4F46E5' },
        { x: 100, y: 55, f: '#4F46E5' },
        { x: 100, y: 74, f: '#4F46E5' },
        { x: 100, y: 93, f: '#4F46E5' },
      ].map((h, i) => (
        <polygon
          key={i}
          points={flatHexPts(h.x, h.y, 9.8)}
          fill={h.f}
          stroke="#FACC15"
          strokeWidth="2"
          className="animate-tut-pop"
        />
      ))}
    </svg>
  );
}

function PieRuleSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <polygon points={flatHexPts(68, 65, 22)} fill="#4F46E5" />
      <path d="M96 56 H116 M110 50 L116 56 L110 62 M116 74 H96 M102 68 L96 74 L102 80" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="animate-tut-pulse" />
      <polygon points={flatHexPts(142, 65, 22)} fill="#F43F5E" />
    </svg>
  );
}

export const hexDuelsTutorial: TutorialSlide[] = [
  {
    title: 'Bridge Your Opposite Sides',
    description:
      'Blue connects Top to Bottom; Red connects Left to Right. Take turns claiming any empty hex—draws are mathematically impossible!',
    Illustration: ConnectEdgesSvg,
  },
  {
    title: 'Fairness with Pie Swap',
    description:
      'On Move 2, the second player can tap Pie Swap to take over the opening stone and swap sides, keeping every duel balanced.',
    Illustration: PieRuleSvg,
  },
];
