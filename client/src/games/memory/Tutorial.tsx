import type { TutorialSlide } from '../../types/game';
import { MemoryIconSvg } from './Art';

function FlipTwoSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="40" y="28" width="52" height="64" rx="10" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.5" />
      <MemoryIconSvg symbolId={0} x={50} y={44} width={32} height={32} />
      <rect x="108" y="28" width="52" height="64" rx="10" fill="#4F46E5" stroke="#312E81" strokeWidth="2.5" />
      <text x="134" y="68" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="900">
        ?
      </text>
    </svg>
  );
}

function MatchBonusSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="34" y="24" width="54" height="62" rx="10" fill="#FFE4E6" stroke="#10B981" strokeWidth="2.5" />
      <MemoryIconSvg symbolId={1} x={45} y={39} width={32} height={32} />
      <rect x="112" y="24" width="54" height="62" rx="10" fill="#FFE4E6" stroke="#10B981" strokeWidth="2.5" />
      <MemoryIconSvg symbolId={1} x={123} y={39} width={32} height={32} />
      <text x="100" y="106" textAnchor="middle" fill="#059669" fontSize="9.5" fontWeight="800">
        Match = +1 Pair & Bonus Turn!
      </text>
    </svg>
  );
}

function WinMostPairsSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="24" y="20" width="152" height="80" rx="14" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
      <circle cx="68" cy="54" r="16" fill="#4F46E5" />
      <text x="68" y="59" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="900">
        6
      </text>
      <circle cx="132" cy="54" r="16" fill="#F43F5E" />
      <text x="132" y="59" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="900">
        5
      </text>
      <text x="100" y="88" textAnchor="middle" fill="#334155" fontSize="9.5" fontWeight="800">
        Most pairs out of 11 wins!
      </text>
    </svg>
  );
}

export const memoryTutorial: TutorialSlide[] = [
  {
    title: 'Flip Two Cards',
    description:
      'On your turn, tap any two face-down cards to reveal their colorful icons and remember where each symbol is hiding.',
    Illustration: FlipTwoSvg,
  },
  {
    title: 'Match to Go Again',
    description:
      'If both cards match, you claim the pair and immediately earn a bonus turn. If not, they flip back over and play passes.',
    Illustration: MatchBonusSvg,
  },
  {
    title: 'Collect the Most Pairs',
    description:
      'There are 11 random pairs picked from 20 colorful symbols every game. Match more pairs than your opponent to win!',
    Illustration: WinMostPairsSvg,
  },
];
