import type { TutorialSlide } from '../../types/game';

function UnscrewBoltSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="30" y="14" width="140" height="102" rx="14" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
      <line x1="65" y1="65" x2="135" y2="65" stroke="#0EA5E9" strokeWidth="22" strokeLinecap="round" />
      <circle cx="65" cy="65" r="8" fill="#CBD5E1" stroke="#4F46E5" strokeWidth="2.5" />
      <circle cx="135" cy="65" r="8" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
      {/* Empty target hole */}
      <circle cx="100" cy="34" r="9" fill="#92400E" opacity="0.4" />
      <circle cx="100" cy="34" r="12" stroke="#4F46E5" strokeWidth="2" strokeDasharray="3 3" className="animate-tut-pulse" />
      <path d="M68 54 L94 38" stroke="#4F46E5" strokeWidth="2" strokeLinecap="round" className="animate-tut-draw" />
    </svg>
  );
}

function DropPlankSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="30" y="14" width="140" height="102" rx="14" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
      <circle cx="65" cy="48" r="7" fill="#78350F" opacity="0.45" />
      <circle cx="135" cy="48" r="7" fill="#78350F" opacity="0.45" />
      <g className="animate-tut-drop">
        <line x1="65" y1="78" x2="135" y2="78" stroke="#F43F5E" strokeWidth="22" strokeLinecap="round" opacity="0.85" />
        <circle cx="65" cy="78" r="6" fill="#78350F" opacity="0.55" />
        <circle cx="135" cy="78" r="6" fill="#78350F" opacity="0.55" />
      </g>
    </svg>
  );
}

function BlockedHoleSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="30" y="14" width="140" height="102" rx="14" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
      {/* Middle hole covered by plank */}
      <circle cx="100" cy="65" r="8" fill="#78350F" opacity="0.35" />
      <line x1="55" y1="65" x2="145" y2="65" stroke="#10B981" strokeWidth="24" strokeLinecap="round" opacity="0.92" />
      <circle cx="55" cy="65" r="8" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
      <circle cx="145" cy="65" r="8" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
      <text x="100" y="69" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">×</text>
    </svg>
  );
}

export const nutsAndBoltsTutorial: TutorialSlide[] = [
  {
    title: 'Move Bolts to Open Holes',
    description:
      'Tap any accessible bolt, then tap an empty peg hole to unscrew and relocate it.',
    Illustration: UnscrewBoltSvg,
  },
  {
    title: 'Clear Covered Holes',
    description:
      'Planks passing over a hole block it until that plank drops. Unscrew top planks first!',
    Illustration: BlockedHoleSvg,
  },
  {
    title: 'Drop All Plates to Win',
    description:
      'Once every bolt holding a plate is removed, the plate falls off. Drop every plate first in Online Rooms!',
    Illustration: DropPlankSvg,
  },
];
