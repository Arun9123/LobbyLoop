import type { TutorialSlide } from '../../types/game';

function YardOverviewSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <rect x="48" y="16" width="104" height="98" rx="16" fill="#eef2ff" stroke="#c7d2fe" strokeWidth="2" />
      <circle cx="80" cy="48" r="12" fill="#4f46e5" className="animate-tut-pop" />
      <circle cx="120" cy="48" r="12" fill="#4f46e5" className="animate-tut-pop" />
      <circle cx="80" cy="84" r="12" fill="#4f46e5" className="animate-tut-pop" />
      <circle cx="120" cy="84" r="12" fill="#4f46e5" className="animate-tut-pop" />
    </svg>
  );
}

function RollSixSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <rect x="34" y="34" width="56" height="56" rx="12" fill="#fff" stroke="#cbd5e1" strokeWidth="2.5" className="animate-tut-pop" />
      {[48, 76].map((cx) =>
        [48, 62, 76].map((cy) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3.8" fill="#0f172a" />)
      )}
      <path d="M100 62 L124 62 M118 55 L125 62 L118 69" stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="150" cy="62" r="15" fill="#4f46e5" />
      <circle cx="150" cy="62" r="9" fill="#c7d2fe" />
      <circle cx="150" cy="62" r="19" stroke="#4f46e5" strokeWidth="2" strokeDasharray="4 3" className="animate-tut-pulse" />
    </svg>
  );
}

function MoveOrPassSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <rect x="28" y="45" width="144" height="36" rx="8" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
      <line x1="64" y1="45" x2="64" y2="81" stroke="#cbd5e1" strokeWidth="1.5" />
      <line x1="100" y1="45" x2="100" y2="81" stroke="#cbd5e1" strokeWidth="1.5" />
      <line x1="136" y1="45" x2="136" y2="81" stroke="#cbd5e1" strokeWidth="1.5" />
      <circle cx="46" cy="63" r="10" fill="#4f46e5" />
      <circle cx="46" cy="63" r="13.5" stroke="#4f46e5" strokeWidth="1.8" strokeDasharray="3 3" className="animate-tut-pulse" />
      <path d="M62 63 L146 63 M140 57 L147 63 L140 69" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="animate-tut-draw" />
      <circle cx="154" cy="63" r="10" fill="#4f46e5" opacity="0.4" />
    </svg>
  );
}

function CaptureBonusSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <rect x="28" y="48" width="144" height="34" rx="8" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
      <line x1="64" y1="48" x2="64" y2="82" stroke="#cbd5e1" strokeWidth="1.5" />
      <line x1="100" y1="48" x2="100" y2="82" stroke="#cbd5e1" strokeWidth="1.5" />
      <line x1="136" y1="48" x2="136" y2="82" stroke="#cbd5e1" strokeWidth="1.5" />
      <circle cx="118" cy="65" r="10" fill="#f43f5e" opacity="0.35" />
      <circle cx="118" cy="65" r="10" fill="#4f46e5" className="animate-tut-pop" />
      <path d="M56 65 L98 65 M92 59 L99 65 L92 71" stroke="#4f46e5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SafeStarSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <rect x="44" y="45" width="112" height="40" rx="10" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
      <line x1="100" y1="45" x2="100" y2="85" stroke="#cbd5e1" strokeWidth="1.5" />
      <rect x="44" y="45" width="56" height="40" rx="9" fill="#fef3c7" />
      <text x="72" y="71" textAnchor="middle" fill="#d97706" fontSize="18" fontWeight="800">
        ★
      </text>
      <circle cx="62" cy="65" r="8" fill="#4f46e5" />
      <circle cx="84" cy="65" r="8" fill="#f43f5e" />
      <rect x="42" y="43" width="60" height="44" rx="10" stroke="#f59e0b" strokeWidth="2" strokeDasharray="4 3" className="animate-tut-pulse" />
    </svg>
  );
}

function HomeGoalSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <polygon points="100,22 148,106 52,106" fill="#e0e7ff" stroke="#4f46e5" strokeWidth="2.5" strokeLinejoin="round" />
      <text x="100" y="54" textAnchor="middle" fill="#4338ca" fontSize="9.5" fontWeight="800">
        HOME
      </text>
      <circle cx="100" cy="69" r="7" fill="#4f46e5" className="animate-tut-pop" />
      <circle cx="82" cy="92" r="7" fill="#4f46e5" />
      <circle cx="100" cy="92" r="7" fill="#4f46e5" />
      <circle cx="118" cy="92" r="7" fill="#4f46e5" />
    </svg>
  );
}

export const ludoTutorial: TutorialSlide[] = [
  {
    title: '4 Tokens in Your Yard',
    description: 'Each player starts with 4 colored tokens in their yard. Each turn begins by rolling the dice.',
    Illustration: YardOverviewSvg,
  },
  {
    title: 'Roll a 6 to Enter Play',
    description: 'You need a 6 to move a token out of your yard onto your starting tile—and rolling a 6 always grants a bonus roll!',
    Illustration: RollSixSvg,
  },
  {
    title: 'Move Tokens or Auto-Pass',
    description: 'After rolling, tap any highlighted legal token to advance clockwise. If none of your tokens can legally move, your turn passes automatically.',
    Illustration: MoveOrPassSvg,
  },
  {
    title: 'Capture Opponents for a Bonus Roll',
    description: 'Land on an opponent’s token on a regular track tile to knock it back to their yard and earn an immediate bonus roll.',
    Illustration: CaptureBonusSvg,
  },
  {
    title: 'Safe Star Tiles',
    description: 'Tokens resting on starred ★ tiles cannot be captured. Opposing tokens can share those safe squares.',
    Illustration: SafeStarSvg,
  },
  {
    title: 'Exact Roll to Reach Home',
    description: 'Enter your colored home lane and reach the center Home triangle with an exact roll (which also grants a bonus roll). First to get all 4 tokens Home wins!',
    Illustration: HomeGoalSvg,
  },
];
