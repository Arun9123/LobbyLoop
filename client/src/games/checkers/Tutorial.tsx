import type { TutorialSlide } from '../../types/game';
import { CheckerPieceSvg, CHECKERS_DARK, CHECKERS_LIGHT } from './Art';

function DiagonalMoveSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="44" y="14" width="112" height="92" rx="10" fill="#78350F" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <rect key={`${r}-${c}`} x={50 + c * 25} y={20 + r * 27} width="25" height="27" fill={(r + c) % 2 === 0 ? CHECKERS_LIGHT : CHECKERS_DARK} />
        ))
      )}
      <g transform="translate(77, 50)">
        <CheckerPieceSvg color="blue" king={false} size={22} />
      </g>
      <circle cx="62.5" cy="33.5" r="4" fill="#10B981" />
      <circle cx="112.5" cy="33.5" r="4" fill="#10B981" />
    </svg>
  );
}

function MandatoryJumpSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="44" y="14" width="112" height="92" rx="10" fill="#78350F" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect key={`${r}-${c}`} x={62 + c * 26} y={20 + r * 26} width="26" height="26" fill={(r + c) % 2 === 0 ? CHECKERS_LIGHT : CHECKERS_DARK} />
        ))
      )}
      <g transform="translate(64, 74)">
        <CheckerPieceSvg color="blue" king={false} size={22} />
      </g>
      <g transform="translate(90, 48)">
        <CheckerPieceSvg color="red" king={false} size={22} />
      </g>
      <circle cx="127" cy="33" r="5" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.5" />
      <path d="M76 84 Q100 50 124 36" stroke="#FDE047" strokeWidth="2.5" strokeDasharray="3 2" />
    </svg>
  );
}

function KingPromoSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="24" y="20" width="152" height="80" rx="14" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
      <g transform="translate(76, 30)">
        <CheckerPieceSvg color="blue" king size={48} />
      </g>
      <text x="100" y="90" textAnchor="middle" fill="#92400E" fontSize="9.5" fontWeight="800">
        Kings move & jump backward too!
      </text>
    </svg>
  );
}

export const checkersTutorial: TutorialSlide[] = [
  {
    title: 'Diagonal Steps',
    description:
      'Pieces sit on the dark squares and slide 1 square diagonally forward. Blue moves first from the bottom; Red moves down from the top.',
    Illustration: DiagonalMoveSvg,
  },
  {
    title: 'Mandatory Jumps & Chains',
    description:
      'If a jump capture is available, you must take it! If the same piece can jump again after landing (without being kinged), keep chaining jumps.',
    Illustration: MandatoryJumpSvg,
  },
  {
    title: 'Crown a King',
    description:
      'Reach the opponent’s back row to crown a King—Kings move and capture diagonally in all four directions. Capture or trap all rivals to win!',
    Illustration: KingPromoSvg,
  },
];
