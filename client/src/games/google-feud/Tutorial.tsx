import type { TutorialSlide } from '../../types/game';

function SearchPromptSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="24" y="24" width="152" height="28" rx="14" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="2.5" />
      <text x="40" y="42" fill="#1E293B" fontSize="11" fontWeight="700">Why is my dog...</text>
      <rect x="28" y="62" width="144" height="22" rx="8" fill="#4F46E5" className="animate-tut-pop" />
      <text x="40" y="77" fill="#FFFFFF" fontSize="10" fontWeight="700">1. shaking</text>
      <text x="162" y="77" textAnchor="end" fill="#FDE68A" fontSize="10" fontWeight="800">10,000</text>
      <rect x="28" y="90" width="144" height="20" rx="8" fill="#E2E8F0" />
    </svg>
  );
}

function StrikesSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      {[56, 100, 144].map((cx, idx) => (
        <g key={cx} className={idx === 2 ? 'animate-tut-pop' : ''}>
          <rect x={cx - 16} y="48" width="32" height="32" rx="10" fill={idx < 3 ? '#F43F5E' : '#E2E8F0'} />
          <path d={`M${cx - 7} 57 L${cx + 7} 71 M${cx + 7} 57 L${cx - 7} 71`} stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}

export const googleFeudTutorial: TutorialSlide[] = [
  {
    title: 'Guess Top Autocomplete Answers',
    description:
      'Read the search prompt and guess what finishes it! Higher-ranked answers (#1–#10) score up to 10,000 points.',
    Illustration: SearchPromptSvg,
  },
  {
    title: 'Watch Your 3 Strikes',
    description:
      'Players take turns guessing. 3 wrong guesses knock you out of the round—highest total score after 3 rounds wins!',
    Illustration: StrikesSvg,
  },
];
