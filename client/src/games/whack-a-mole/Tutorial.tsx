import type { TutorialSlide } from '../../types/game';
import { MoleSvg } from './Art';

function MolesSlideSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="20" y="16" width="160" height="88" rx="16" fill="#DCFCE7" stroke="#86EFAC" strokeWidth="2" />
      <MoleSvg kind="mole" x={36} y={24} width={60} height={60} />
      <MoleSvg kind="gold" x={106} y={24} width={60} height={60} />
      <text x="66" y="96" textAnchor="middle" fill="#166534" fontSize="9.5" fontWeight="800">
        +10 pts
      </text>
      <text x="136" y="96" textAnchor="middle" fill="#B45309" fontSize="9.5" fontWeight="800">
        +25 pts
      </text>
    </svg>
  );
}

function BombsSlideSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="20" y="16" width="160" height="88" rx="16" fill="#FFF1F2" stroke="#FECDD3" strokeWidth="2" />
      <MoleSvg kind="bomb" x={68} y={20} width={64} height={64} />
      <text x="100" y="96" textAnchor="middle" fill="#BE123C" fontSize="9.5" fontWeight="800">
        Avoid bombs! (-20 & resets combo)
      </text>
    </svg>
  );
}

function ComboSlideSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="20" y="16" width="160" height="88" rx="16" fill="#FEF3C7" stroke="#FCD34D" strokeWidth="2" />
      <text x="100" y="54" textAnchor="middle" fill="#B45309" fontSize="22" fontWeight="900">
        ×2  →  ×3
      </text>
      <text x="100" y="76" textAnchor="middle" fill="#78350F" fontSize="9.5" fontWeight="700">
        Chain 4+ hits for ×2, 8+ hits for ×3
      </text>
      <text x="100" y="92" textAnchor="middle" fill="#92400E" fontSize="8.5" fontWeight="600">
        Outscore opponents across 20 waves!
      </text>
    </svg>
  );
}

export const whackAMoleTutorial: TutorialSlide[] = [
  {
    title: 'Whack the Moles Fast',
    description:
      'Moles pop out across 20 speeding waves. Smash brown moles for +10 points and golden-helmet moles for +25 points before they duck back down.',
    Illustration: MolesSlideSvg,
  },
  {
    title: 'Dodge Decoy Bombs',
    description:
      'Red-striped bombs pop up alongside moles. Hitting a bomb costs 20 points and breaks your combo streak—stay sharp!',
    Illustration: BombsSlideSvg,
  },
  {
    title: 'Build Combos to Win',
    description:
      'Hit consecutive moles without missing to climb up to a ×3 score multiplier. In Room Multiplayer, everyone races simultaneously—highest score wins!',
    Illustration: ComboSlideSvg,
  },
];
