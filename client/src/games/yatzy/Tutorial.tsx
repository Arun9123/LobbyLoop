import type { TutorialSlide } from '../../types/game';
import { YatzyDieSvg } from './Art';

function RollHoldSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="16" y="20" width="168" height="80" rx="14" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="2" />
      <g transform="translate(26, 36)">
        <YatzyDieSvg value={6} held size={42} />
      </g>
      <g transform="translate(79, 36)">
        <YatzyDieSvg value={6} held size={42} />
      </g>
      <g transform="translate(132, 36)">
        <YatzyDieSvg value={2} size={42} />
      </g>
      <text x="100" y="92" textAnchor="middle" fill="#92400E" fontSize="9.5" fontWeight="800">
        Up to 3 rolls — tap dice to HOLD!
      </text>
    </svg>
  );
}

function BonusSectionSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="24" y="18" width="152" height="84" rx="14" fill="#ECFDF5" stroke="#86EFAC" strokeWidth="2" />
      <text x="100" y="50" textAnchor="middle" fill="#065F46" fontSize="16" fontWeight="900">
        Upper ≥ 63
      </text>
      <rect x="58" y="60" width="84" height="24" rx="12" fill="#10B981" />
      <text x="100" y="76" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="900">
        +35 BONUS
      </text>
    </svg>
  );
}

function YatzyJackpotSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="18" y="18" width="164" height="84" rx="14" fill="#EEF2FF" stroke="#A5B4FC" strokeWidth="2" />
      <text x="100" y="52" textAnchor="middle" fill="#4338CA" fontSize="22" fontWeight="900">
        5 OF A KIND
      </text>
      <text x="100" y="74" textAnchor="middle" fill="#1E293B" fontSize="11" fontWeight="800">
        Yatzy = 50 pts (+100 for extras!)
      </text>
      <text x="100" y="90" textAnchor="middle" fill="#64748B" fontSize="8.5" fontWeight="700">
        Fill all 13 categories — highest total wins.
      </text>
    </svg>
  );
}

export const yatzyTutorial: TutorialSlide[] = [
  {
    title: 'Roll & Hold Dice',
    description:
      'Each turn you get up to 3 rolls of 5 dice. Tap any die between rolls to lock it while re-rolling the rest to build strong combinations.',
    Illustration: RollHoldSvg,
  },
  {
    title: 'Score 13 Categories',
    description:
      'After rolling, pick any open category on your scorecard—live previews show exact points. Score 63+ across Ones–Sixes to unlock a +35 Upper Bonus!',
    Illustration: BonusSectionSvg,
  },
  {
    title: 'Hit a Yatzy!',
    description:
      'Five matching dice scores 50 points in Yatzy (and +100 bonus for each extra Yatzy rolled!). Highest total after 13 rounds wins.',
    Illustration: YatzyJackpotSvg,
  },
];
