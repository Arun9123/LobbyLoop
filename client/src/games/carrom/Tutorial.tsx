import type { TutorialSlide } from '../../types/game.ts';

function MiniCarromBoard({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full max-w-[260px] max-h-[150px]" fill="none">
      <rect x="44" y="6" width="112" height="108" rx="11" fill="#78350F" stroke="#451A03" strokeWidth="1.5" />
      <rect x="52" y="14" width="96" height="92" rx="5" fill="#FEF3C7" stroke="#FDE68A" strokeWidth="1" />
      {[
        [57, 19],
        [143, 19],
        [57, 101],
        [143, 101],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="5.5" fill="#0F172A" />
      ))}
      <line x1="68" y1="26" x2="132" y2="26" stroke="#B45309" strokeWidth="1.2" />
      <circle cx="68" cy="26" r="2.2" fill="#DC2626" />
      <circle cx="132" cy="26" r="2.2" fill="#DC2626" />
      <line x1="68" y1="94" x2="132" y2="94" stroke="#B45309" strokeWidth="1.2" />
      <circle cx="68" cy="94" r="2.2" fill="#DC2626" />
      <circle cx="132" cy="94" r="2.2" fill="#DC2626" />
      <circle cx="100" cy="60" r="15" stroke="#DC2626" strokeOpacity="0.4" strokeWidth="1.2" />
      {children}
    </svg>
  );
}

function CoinsAndTeamsSlideSvg() {
  return (
    <MiniCarromBoard>
      <circle cx="100" cy="60" r="4.5" fill="#E11D48" stroke="#9F1239" strokeWidth="0.8" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i * Math.PI) / 3;
        const isW = i % 2 === 0;
        return (
          <circle
            key={i}
            cx={100 + Math.cos(a) * 10}
            cy={60 + Math.sin(a) * 10}
            r="4"
            fill={isW ? '#FFFFFF' : '#1E293B'}
            stroke={isW ? '#94A3B8' : '#475569'}
            strokeWidth="0.9"
          />
        );
      })}
    </MiniCarromBoard>
  );
}

function StrikerPlacementSlideSvg() {
  return (
    <MiniCarromBoard>
      <line x1="84" y1="94" x2="116" y2="94" stroke="#4F46E5" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
      <circle cx="88" cy="94" r="5.5" fill="#4F46E5" stroke="#C7D2FE" strokeWidth="1.5" />
      <line x1="88" y1="94" x2="108" y2="54" stroke="#4F46E5" strokeWidth="1.5" strokeDasharray="3 2.5" />
      <circle cx="110" cy="50" r="4.2" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
    </MiniCarromBoard>
  );
}

function QueenCoverSlideSvg() {
  return (
    <MiniCarromBoard>
      <circle cx="72" cy="36" r="5" fill="#E11D48" stroke="#9F1239" strokeWidth="0.9" />
      <path d="M72 36 L58 20" stroke="#E11D48" strokeWidth="1.5" strokeDasharray="3 2" />
      <circle cx="126" cy="40" r="5" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
      <path d="M126 40 L142 20" stroke="#10B981" strokeWidth="1.5" strokeDasharray="3 2" />
      <text x="100" y="64" textAnchor="middle" fill="#9F1239" fontSize="8" fontWeight="800">
        QUEEN + OWN COIN
      </text>
    </MiniCarromBoard>
  );
}

function FoulAndWinSlideSvg() {
  return (
    <MiniCarromBoard>
      <circle cx="60" cy="22" r="5.5" fill="#4F46E5" stroke="#EF4444" strokeWidth="1.6" />
      <circle cx="100" cy="60" r="4.5" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
      <path d="M66 26 L94 54" stroke="#EF4444" strokeWidth="1.4" strokeDasharray="3 2" />
      <text x="100" y="76" textAnchor="middle" fill="#B91C1C" fontSize="7.5" fontWeight="800">
        STRIKER POCKETED = RETURN 1 COIN
      </text>
    </MiniCarromBoard>
  );
}

export const carromTutorial: TutorialSlide[] = [
  {
    title: 'Coins & Player Sides',
    description:
      '19 pieces begin at center: 9 White coins, 9 Black coins, and 1 Red Queen. Player 1 plays White coins from the bottom baseline; Player 2 plays Black coins from the top baseline.',
    Illustration: CoinsAndTeamsSlideSvg,
  },
  {
    title: 'Striker Placement & Turn Continuation',
    description:
      'On your turn, touch or slide along your baseline to position the Striker on any clear spot, then drag the Striker backward to set direction and power (returning toward center cancels) before releasing. Pocketing at least one of your own coins cleanly keeps your turn; pocketing only an opponent’s coin ends your turn.',
    Illustration: StrikerPlacementSlideSvg,
  },
  {
    title: 'The Red Queen & Cover Rule',
    description:
      'After pocketing the Red Queen, you must cover it by pocketing one of your own coins on the same shot or the very next shot. Failing to cover returns the Queen to center. You cannot clear your final coin while the Queen remains unclaimed on the board—if you do, 1 coin returns to center.',
    Illustration: QueenCoverSlideSvg,
  },
  {
    title: 'Striker Fouls & Winning',
    description:
      'Pocketing the Striker is a Foul: 1 of your already-pocketed coins (if any) and any uncovered Queen return to center, and your turn ends. The first player to clear all 9 of their own coins after the Queen is covered wins!',
    Illustration: FoulAndWinSlideSvg,
  },
];
