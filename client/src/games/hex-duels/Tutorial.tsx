import type { TutorialSlide } from '../../types/game';

const hexPts = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

function ConnectEdgesSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <line x1="64" y1="20" x2="126" y2="20" stroke="#4F46E5" strokeWidth="4" strokeLinecap="round" />
      <line x1="80" y1="110" x2="142" y2="110" stroke="#4F46E5" strokeWidth="4" strokeLinecap="round" />
      <line x1="56" y1="26" x2="72" y2="104" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
      <line x1="134" y1="26" x2="150" y2="104" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
      {[
        { x: 95, y: 36, f: '#4F46E5' },
        { x: 103, y: 56, f: '#4F46E5' },
        { x: 96, y: 76, f: '#4F46E5' },
        { x: 105, y: 95, f: '#4F46E5' },
      ].map((h, i) => (
        <polygon
          key={i}
          points={hexPts(h.x, h.y, 10.5)}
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
      <polygon points={hexPts(72, 65, 22)} fill="#4F46E5" />
      <path d="M98 56 H118 M112 50 L118 56 L112 62 M118 74 H98 M104 68 L98 74 L104 80" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="animate-tut-pulse" />
      <polygon points={hexPts(142, 65, 22)} fill="#F43F5E" />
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
