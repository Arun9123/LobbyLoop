import type { TutorialSlide } from '../../types/game';

function SlideAndMergeSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="30" y="34" width="140" height="62" rx="14" fill="#CBD5E1" />
      <rect x="38" y="42" width="46" height="46" rx="10" fill="#FDBA74" />
      <text x="61" y="71" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800">8</text>
      <path d="M90 65 H110" stroke="#4F46E5" strokeWidth="3" strokeLinecap="round" className="animate-tut-draw" />
      <rect x="116" y="42" width="46" height="46" rx="10" fill="#FB923C" className="animate-tut-pop" />
      <text x="139" y="71" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800">16</text>
    </svg>
  );
}

function CornerStrategySvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="52" y="14" width="96" height="96" rx="14" fill="#CBD5E1" />
      <rect x="58" y="20" width="40" height="40" rx="8" fill="#FBBF24" />
      <text x="78" y="45" textAnchor="middle" fill="#1E293B" fontSize="14" fontWeight="800">512</text>
      <rect x="102" y="20" width="40" height="40" rx="8" fill="#FDE047" />
      <text x="122" y="45" textAnchor="middle" fill="#1E293B" fontSize="14" fontWeight="800">256</text>
      <rect x="58" y="64" width="40" height="40" rx="8" fill="#FDBA74" />
      <text x="78" y="89" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800">128</text>
      <rect x="102" y="64" width="40" height="40" rx="8" fill="#FFFFFF" />
      <text x="122" y="89" textAnchor="middle" fill="#1E293B" fontSize="14" fontWeight="800">4</text>
    </svg>
  );
}

function Reach2048Svg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="64" y="29" width="72" height="72" rx="16" fill="#10B981" className="animate-tut-pop" />
      <text x="100" y="72" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="900">2048</text>
      <rect x="58" y="23" width="84" height="84" rx="20" stroke="#34D399" strokeWidth="2.5" strokeDasharray="4 4" className="animate-tut-pulse" />
    </svg>
  );
}

export const game2048Tutorial: TutorialSlide[] = [
  {
    title: 'Slide & Merge Tiles',
    description:
      'Swipe or use Arrow keys / WASD to slide all tiles at once. Matching numbers merge into their sum!',
    Illustration: SlideAndMergeSvg,
  },
  {
    title: 'Keep Your Biggest Tile Cornered',
    description:
      'Every slide spawns a new 2 or 4. Keep your highest tile anchored in one corner to build long merge chains.',
    Illustration: CornerStrategySvg,
  },
  {
    title: 'Reach 2048 to Win',
    description:
      'Solo lets you continue in Endless mode after 2048. In Online Rooms, first to 2048 (or highest score if boards lock) wins!',
    Illustration: Reach2048Svg,
  },
];
