import type { TutorialSlide } from '../../types/game';

function WheelConnectSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <circle cx="100" cy="65" r="46" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
      <polyline points="100,28 134,76 66,76" fill="none" stroke="#6366F1" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.45" className="animate-tut-draw" />
      {[
        { x: 100, y: 28, ch: 'S', active: true },
        { x: 134, y: 76, ch: 'T', active: true },
        { x: 66, y: 76, ch: 'A', active: true },
        { x: 100, y: 98, ch: 'R', active: false },
      ].map((n, i) => (
        <g key={i}>
          <circle cx={n.x} cy={n.y} r="13" fill={n.active ? '#4F46E5' : '#FFFFFF'} stroke="#CBD5E1" strokeWidth="1.5" />
          <text x={n.x} y={n.y + 4} textAnchor="middle" fill={n.active ? '#FFFFFF' : '#1E293B'} fontSize="11" fontWeight="800">
            {n.ch}
          </text>
        </g>
      ))}
    </svg>
  );
}

function CrosswordFillSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={56 + i * 23} y="32" width="20" height="20" rx="5" fill="#4F46E5" className="animate-tut-pop" />
          <text x={66 + i * 23} y="46" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
            {'STAR'[i]}
          </text>
        </g>
      ))}
      {[1, 2, 3].map((j) => (
        <rect key={j} x="79" y={32 + j * 23} width="20" height="20" rx="5" fill="#E2E8F0" />
      ))}
    </svg>
  );
}

export const wordCrossTutorial: TutorialSlide[] = [
  {
    title: 'Connect Wheel Letters',
    description:
      'Drag across letters on the wheel (or tap / type on your keyboard) to spell words from the given letter bank.',
    Illustration: WheelConnectSvg,
  },
  {
    title: 'Fill the Crossword Grid',
    description:
      'Matching words snap into the intersecting grid above. Use Shuffle or up to 2 Hints if you get stuck — first to finish wins!',
    Illustration: CrosswordFillSvg,
  },
];
