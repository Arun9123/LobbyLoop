import type { TutorialSlide } from '../../types/game';

function OpeningOrbSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="28" y="18" width="144" height="84" rx="14" fill="#EEF2FF" stroke="#C7D2FE" strokeWidth="2" />
      <circle cx="72" cy="60" r="18" fill="#4F46E5" stroke="#312E81" strokeWidth="2" />
      <circle cx="72" cy="53" r="3" fill="#FFFFFF" />
      <circle cx="65.5" cy="64" r="3" fill="#FFFFFF" />
      <circle cx="78.5" cy="64" r="3" fill="#FFFFFF" />
      <circle cx="128" cy="60" r="18" fill="#F43F5E" stroke="#9F1239" strokeWidth="2" />
      <circle cx="128" cy="53" r="3" fill="#FFFFFF" />
      <circle cx="121.5" cy="64" r="3" fill="#FFFFFF" />
      <circle cx="134.5" cy="64" r="3" fill="#FFFFFF" />
      <text x="100" y="95" textAnchor="middle" fill="#475569" fontSize="9" fontWeight="800">
        First move drops a 3-dot orb anywhere!
      </text>
    </svg>
  );
}

function ExplosionChainSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="20" y="16" width="160" height="88" rx="14" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
      <path d="M100 60 V28 M100 60 V92 M100 60 H62 M100 60 H138" stroke="#4F46E5" strokeWidth="3" strokeDasharray="4 3" />
      <circle cx="100" cy="60" r="15" fill="#4F46E5" className="animate-tut-pulse" />
      <text x="100" y="64" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="900">
        4!
      </text>
      <circle cx="100" cy="26" r="8" fill="#4F46E5" />
      <circle cx="100" cy="94" r="8" fill="#4F46E5" />
      <circle cx="58" cy="60" r="8" fill="#F43F5E" />
      <circle cx="142" cy="60" r="8" fill="#F43F5E" />
    </svg>
  );
}

function EliminateSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="28" y="20" width="144" height="80" rx="14" fill="#EEF2FF" stroke="#818CF8" strokeWidth="2" />
      {[64, 100, 136].map((cx) => (
        <circle key={cx} cx={cx} cy="56" r="13" fill="#4F46E5" stroke="#312E81" strokeWidth="2" />
      ))}
      <text x="100" y="88" textAnchor="middle" fill="#312E81" fontSize="9.5" fontWeight="800">
        Capture every enemy orb to win!
      </text>
    </svg>
  );
}

export const colorWarsTutorial: TutorialSlide[] = [
  {
    title: 'Opening Drop',
    description:
      'On your very first turn, tap any empty cell to drop a glowing 3-dot orb. After that, tap your own orbs to power them up by +1.',
    Illustration: OpeningOrbSvg,
  },
  {
    title: 'Explode & Chain React',
    description:
      'When an orb reaches 4 dots, it bursts! It clears itself and sends +1 dot up, down, left, and right—converting rival cells and setting off wild chains.',
    Illustration: ExplosionChainSvg,
  },
  {
    title: 'Total Takeover',
    description:
      'Once both players are on the board, eliminate every last opponent orb through chain reactions to win the match.',
    Illustration: EliminateSvg,
  },
];
