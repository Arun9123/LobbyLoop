import type { TutorialSlide } from '../../types/game';
import { DieFaceSvg } from './Art';

function RollRaceSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="24" y="20" width="152" height="80" rx="14" fill="#ECFDF5" stroke="#86EFAC" strokeWidth="2" />
      <g transform="translate(46, 40)">
        <DieFaceSvg value={6} size={40} />
      </g>
      <path d="M98 60 H136 M128 52 L137 60 L128 68" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="152" cy="60" r="12" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="2" />
      <text x="152" y="64" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="900">
        1
      </text>
      <text x="100" y="94" textAnchor="middle" fill="#166534" fontSize="9" fontWeight="700">
        Roll a 6 for an instant bonus roll!
      </text>
    </svg>
  );
}

function ClimbSlideSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="20" y="16" width="160" height="88" rx="14" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
      {/* Mini ladder */}
      <line x1="56" y1="84" x2="72" y2="30" stroke="#92400E" strokeWidth="4" strokeLinecap="round" />
      <line x1="70" y1="88" x2="86" y2="34" stroke="#92400E" strokeWidth="4" strokeLinecap="round" />
      {[0.25, 0.5, 0.75].map((t, i) => (
        <line key={i} x1={56 + 16 * t} y1={84 - 54 * t} x2={70 + 16 * t} y2={88 - 54 * t} stroke="#F59E0B" strokeWidth="3" />
      ))}
      <text x="64" y="98" textAnchor="middle" fill="#059669" fontSize="8.5" fontWeight="800">
        Ladder UP ↑
      </text>
      {/* Mini snake */}
      <path d="M134 32 C116 46, 152 64, 128 84" stroke="#F43F5E" strokeWidth="6" strokeLinecap="round" />
      <circle cx="134" cy="32" r="5.5" fill="#F43F5E" />
      <text x="134" y="98" textAnchor="middle" fill="#E11D48" fontSize="8.5" fontWeight="800">
        Snake DOWN ↓
      </text>
    </svg>
  );
}

function ExactHundredSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="64" y="24" width="72" height="72" rx="14" fill="#FDE047" stroke="#EAB308" strokeWidth="3" />
      <text x="100" y="68" textAnchor="middle" fill="#78350F" fontSize="26" fontWeight="900">
        100
      </text>
      <text x="100" y="109" textAnchor="middle" fill="#475569" fontSize="9.5" fontWeight="700">
        Land on exact 100 to claim victory!
      </text>
    </svg>
  );
}

export const snakesAndLaddersTutorial: TutorialSlide[] = [
  {
    title: 'Roll & Advance',
    description:
      'Tap Roll Dice on your turn to race across the 10×10 board from 1 to 100. Rolling a 6 always grants a bonus roll!',
    Illustration: RollRaceSvg,
  },
  {
    title: 'Ladders Up, Snakes Down',
    description:
      'Land on the bottom of a ladder to leap ahead. Watch out for snake heads—landing on one slides you right back down to its tail.',
    Illustration: ClimbSlideSvg,
  },
  {
    title: 'Exact Roll to Win',
    description:
      'You must land exactly on square 100 to win. If you roll too high, you stay on your current square until your next turn.',
    Illustration: ExactHundredSvg,
  },
];
