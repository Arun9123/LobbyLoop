import type { TutorialSlide } from '../../types/game';

function SowCounterClockwiseSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="64" y="10" width="72" height="100" rx="18" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
      <rect x="74" y="17" width="52" height="14" rx="7" fill="#78350F" />
      <rect x="74" y="89" width="52" height="14" rx="7" fill="#78350F" />
      {[42, 60, 78].map((cy) => (
        <g key={cy}>
          <circle cx="84" cy={cy} r="6.5" fill="#78350F" />
          <circle cx="116" cy={cy} r="6.5" fill="#78350F" />
        </g>
      ))}
      <path d="M54 38 V82" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="3 3" />
      <polyline points="50,77 54,83 58,77" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M146 82 V38" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="3 3" />
      <polyline points="142,43 146,37 150,43" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ExtraTurnSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="24" y="18" width="152" height="84" rx="14" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
      <rect x="64" y="60" width="72" height="24" rx="12" fill="#78350F" stroke="#10B981" strokeWidth="2.5" />
      <circle cx="100" cy="72" r="6" fill="#4F46E5" className="animate-tut-pop" />
      <path d="M100 28 V52 M93 46 L100 53 L107 46" stroke="#10B981" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <text x="100" y="96" textAnchor="middle" fill="#047857" fontSize="9.5" fontWeight="900">
        BONUS TURN!
      </text>
    </svg>
  );
}

function CaptureSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="24" y="20" width="152" height="80" rx="14" fill="#FFF1F2" stroke="#FECDD3" strokeWidth="2" />
      <circle cx="72" cy="56" r="12" fill="#78350F" stroke="#10B981" strokeWidth="2.2" />
      <circle cx="72" cy="56" r="3.5" fill="#4F46E5" />
      <line x1="87" y1="56" x2="113" y2="56" stroke="#E11D48" strokeWidth="2.5" strokeDasharray="3 2" />
      <circle cx="128" cy="56" r="12" fill="#78350F" />
      <circle cx="124" cy="56" r="3" fill="#F43F5E" />
      <circle cx="132" cy="56" r="3" fill="#F43F5E" />
      <text x="100" y="92" textAnchor="middle" fill="#9F1239" fontSize="8.5" fontWeight="800">
        Land in empty pit → steal opposite stones!
      </text>
    </svg>
  );
}

export const mancalaTutorial: TutorialSlide[] = [
  {
    title: 'Sow Counter-Clockwise',
    description:
      'Pick any pit with stones on your side. Stones drop one-by-one counter-clockwise—down the left column, up the right column—skipping your opponent’s store.',
    Illustration: SowCounterClockwiseSvg,
  },
  {
    title: 'Earn Extra Turns',
    description:
      'If your final stone lands right inside your own store, you immediately take another turn!',
    Illustration: ExtraTurnSvg,
  },
  {
    title: 'Capture Across',
    description:
      'If your final stone lands in an empty pit on your side, you capture that stone plus every stone directly across from it. Most stones in your store wins!',
    Illustration: CaptureSvg,
  },
];
