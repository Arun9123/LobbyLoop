import type { TutorialSlide } from '../../types/game';
import { BgDieSvg } from './Art';

function MovementSlideSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="20" y="18" width="160" height="84" rx="12" fill="#FEF3C7" stroke="#78350F" strokeWidth="3" />
      <g transform="translate(36, 30)">
        <BgDieSvg value={4} size={28} />
      </g>
      <g transform="translate(70, 30)">
        <BgDieSvg value={2} size={28} />
      </g>
      <path d="M116 44 H158 M150 38 L159 44 L150 50" stroke="#4F46E5" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <text x="100" y="84" textAnchor="middle" fill="#78350F" fontSize="9.5" fontWeight="800">
        Blue moves 24→1 · Red moves 1→24
      </text>
      <text x="100" y="96" textAnchor="middle" fill="#92400E" fontSize="8" fontWeight="700">
        Doubles give 4 moves!
      </text>
    </svg>
  );
}

function HitBarSlideSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="20" y="18" width="160" height="84" rx="12" fill="#FFF1F2" stroke="#FECDD3" strokeWidth="2" />
      <rect x="86" y="18" width="28" height="84" fill="#78350F" />
      <circle cx="100" cy="54" r="9" fill="#F43F5E" stroke="#9F1239" strokeWidth="1.5" />
      <text x="100" y="75" textAnchor="middle" fill="#FDE68A" fontSize="7.5" fontWeight="900">
        BAR
      </text>
      <circle cx="54" cy="60" r="10" fill="#4F46E5" />
      <path d="M68 60 H84" stroke="#E11D48" strokeWidth="2.5" strokeDasharray="3 2" />
      <text x="148" y="56" textAnchor="middle" fill="#9F1239" fontSize="8" fontWeight="800">
        2+ blocks
      </text>
      <text x="148" y="68" textAnchor="middle" fill="#9F1239" fontSize="8" fontWeight="800">
        1 gets hit!
      </text>
    </svg>
  );
}

function BearOffSlideSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="20" y="18" width="160" height="84" rx="12" fill="#ECFDF5" stroke="#86EFAC" strokeWidth="2" />
      <text x="100" y="54" textAnchor="middle" fill="#065F46" fontSize="18" fontWeight="900">
        15 / 15 OFF
      </text>
      <text x="100" y="78" textAnchor="middle" fill="#047857" fontSize="9.5" fontWeight="800">
        Bring all checkers home, then Bear Off!
      </text>
    </svg>
  );
}

export const backgammonTutorial: TutorialSlide[] = [
  {
    title: 'Roll & Move Opposite Ways',
    description:
      'Blue moves from point 24 down toward 1; Red moves from 1 up toward 24. Roll 2 dice each turn—doubles let you play 4 moves!',
    Illustration: MovementSlideSvg,
  },
  {
    title: 'Block Points & Hit Blots',
    description:
      'You cannot land on a point with 2+ opponent checkers. Landing on a single checker (a blot) sends it to the Bar—it must re-enter before moving anything else.',
    Illustration: HitBarSlideSvg,
  },
  {
    title: 'Bear Off to Win',
    description:
      'Once all your checkers are inside your 6-point home board, start bearing them off! First player to bear off all 15 checkers wins.',
    Illustration: BearOffSlideSvg,
  },
];
