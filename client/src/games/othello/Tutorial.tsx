import type { TutorialSlide } from '../../types/game';

const cellX = (col: number) => 58 + col * 28;
const cellY = (row: number) => 27 + row * 25.5;

function OthelloGrid({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="44" y="14" width="112" height="102" rx="14" fill="#059669" />
      <line x1="72" y1="14" x2="72" y2="116" stroke="#047857" strokeWidth="1.5" />
      <line x1="100" y1="14" x2="100" y2="116" stroke="#047857" strokeWidth="1.5" />
      <line x1="128" y1="14" x2="128" y2="116" stroke="#047857" strokeWidth="1.5" />
      <line x1="44" y1="39.5" x2="156" y2="39.5" stroke="#047857" strokeWidth="1.5" />
      <line x1="44" y1="65" x2="156" y2="65" stroke="#047857" strokeWidth="1.5" />
      <line x1="44" y1="90.5" x2="156" y2="90.5" stroke="#047857" strokeWidth="1.5" />
      {children}
    </svg>
  );
}

function StartingSetupSvg() {
  return (
    <OthelloGrid>
      {/* Center 2x2 diagonal starting setup: Emerald at (1,1) & (2,2), Dark at (2,1) & (1,2) */}
      <circle cx={cellX(1)} cy={cellY(1)} r="9.5" fill="#6ee7b7" className="animate-tut-pop" />
      <circle cx={cellX(2)} cy={cellY(2)} r="9.5" fill="#6ee7b7" className="animate-tut-pop" />
      <circle cx={cellX(2)} cy={cellY(1)} r="9.5" fill="#0f172a" className="animate-tut-pop" />
      <circle cx={cellX(1)} cy={cellY(2)} r="9.5" fill="#0f172a" className="animate-tut-pop" />
    </OthelloGrid>
  );
}

function OutflankSvg() {
  return (
    <OthelloGrid>
      <circle cx={cellX(1)} cy={cellY(1)} r="9.5" fill="#6ee7b7" />
      <circle cx={cellX(2)} cy={cellY(1)} r="9.5" fill="#0f172a" />
      <circle cx={cellX(1)} cy={cellY(2)} r="9.5" fill="#0f172a" />
      <circle cx={cellX(2)} cy={cellY(2)} r="9.5" fill="#6ee7b7" />
      {/* Legal move at (0,1) flanking (1,1) */}
      <circle cx={cellX(0)} cy={cellY(1)} r="9.5" fill="#0f172a" className="animate-tut-pop" />
      <circle cx={cellX(0)} cy={cellY(1)} r="12.5" stroke="#fde047" strokeWidth="1.8" strokeDasharray="3 3" className="animate-tut-pulse" />
    </OthelloGrid>
  );
}

function MultiFlipSvg() {
  return (
    <OthelloGrid>
      {/* Anchor dark discs at (0,1) and (3,3), flipping (1,1), (2,1) horizontally AND (3,2) vertically? Let's do (0,1)->(3,1) and (3,3)->(3,1) */}
      <circle cx={cellX(0)} cy={cellY(1)} r="9.5" fill="#0f172a" />
      <circle cx={cellX(3)} cy={cellY(3)} r="9.5" fill="#0f172a" />
      {/* Emerald discs underneath that flip to dark */}
      <circle cx={cellX(1)} cy={cellY(1)} r="9.5" fill="#6ee7b7" />
      <circle cx={cellX(2)} cy={cellY(1)} r="9.5" fill="#6ee7b7" />
      <circle cx={cellX(3)} cy={cellY(2)} r="9.5" fill="#6ee7b7" />
      <circle cx={cellX(1)} cy={cellY(1)} r="9.5" fill="#0f172a" className="animate-tut-pop" />
      <circle cx={cellX(2)} cy={cellY(1)} r="9.5" fill="#0f172a" className="animate-tut-pop" />
      <circle cx={cellX(3)} cy={cellY(2)} r="9.5" fill="#0f172a" className="animate-tut-pop" />
      {/* Newly placed dark disc at (3,1) */}
      <circle cx={cellX(3)} cy={cellY(1)} r="9.5" fill="#0f172a" />
      <line x1={cellX(0)} y1={cellY(1)} x2={cellX(3)} y2={cellY(1)} stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" className="animate-tut-draw" />
      <line x1={cellX(3)} y1={cellY(3)} x2={cellX(3)} y2={cellY(1)} stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" className="animate-tut-draw" />
    </OthelloGrid>
  );
}

function LegalDotsSvg() {
  return (
    <OthelloGrid>
      <circle cx={cellX(1)} cy={cellY(1)} r="9.5" fill="#6ee7b7" />
      <circle cx={cellX(2)} cy={cellY(1)} r="9.5" fill="#0f172a" />
      <circle cx={cellX(1)} cy={cellY(2)} r="9.5" fill="#0f172a" />
      <circle cx={cellX(2)} cy={cellY(2)} r="9.5" fill="#6ee7b7" />
      {/* All 4 legal opening moves for Dark */}
      {[
        [0, 1],
        [1, 0],
        [2, 3],
        [3, 2],
      ].map(([c, r]) => (
        <circle key={`${c}-${r}`} cx={cellX(c)} cy={cellY(r)} r="4" fill="#ffffff" opacity="0.7" className="animate-tut-pulse" />
      ))}
    </OthelloGrid>
  );
}

function PassTurnSvg() {
  return (
    <OthelloGrid>
      {/* Board where dark has no legal moves, so turn passes */}
      <circle cx={cellX(0)} cy={cellY(0)} r="9.5" fill="#6ee7b7" />
      <circle cx={cellX(1)} cy={cellY(0)} r="9.5" fill="#6ee7b7" />
      <circle cx={cellX(0)} cy={cellY(1)} r="9.5" fill="#6ee7b7" />
      <circle cx={cellX(1)} cy={cellY(1)} r="9.5" fill="#0f172a" />
      <rect x="64" y="88" width="72" height="22" rx="11" fill="#0f172a" className="animate-tut-pop" />
      <text x="100" y="102.5" textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="700">
        NO MOVE → PASS
      </text>
    </OthelloGrid>
  );
}

function CornersAndEndSvg() {
  return (
    <OthelloGrid>
      <circle cx={cellX(1)} cy={cellY(1)} r="9.5" fill="#0f172a" />
      <circle cx={cellX(2)} cy={cellY(1)} r="9.5" fill="#0f172a" />
      <circle cx={cellX(1)} cy={cellY(2)} r="9.5" fill="#6ee7b7" />
      <circle cx={cellX(2)} cy={cellY(2)} r="9.5" fill="#6ee7b7" />
      <circle cx={cellX(0)} cy={cellY(1)} r="9.5" fill="#0f172a" />
      <circle cx={cellX(3)} cy={cellY(2)} r="9.5" fill="#6ee7b7" />
      <circle cx={cellX(0)} cy={cellY(0)} r="9.5" fill="#0f172a" />
      <circle cx={cellX(0)} cy={cellY(0)} r="12.5" stroke="#fde047" strokeWidth="2.2" className="animate-tut-pulse" />
      <circle cx={cellX(3)} cy={cellY(3)} r="9.5" fill="#6ee7b7" />
      <circle cx={cellX(3)} cy={cellY(3)} r="12.5" stroke="#fde047" strokeWidth="2.2" className="animate-tut-pulse" />
    </OthelloGrid>
  );
}

export const othelloTutorial: TutorialSlide[] = [
  {
    title: '8×8 Board & Starting Setup',
    description: 'Played on an 8×8 grid (64 squares). Four discs start diagonally in the center—2 Dark and 2 Emerald. Dark moves first.',
    Illustration: StartingSetupSvg,
  },
  {
    title: 'Outflank Opponent Discs',
    description: 'Place a disc on an empty square so it traps one or more opponent discs in a straight line (horizontal, vertical, or diagonal) between your new disc and another of your color.',
    Illustration: OutflankSvg,
  },
  {
    title: 'Flip Multiple Lines at Once',
    description: 'All trapped opponent discs flip to your color—and a single move can flip across multiple lines simultaneously.',
    Illustration: MultiFlipSvg,
  },
  {
    title: 'Mandatory Legal Moves',
    description: 'A move is only legal if it flips at least one opposing disc (marked by faint white dots). Once placed, discs never move—they only flip.',
    Illustration: LegalDotsSvg,
  },
  {
    title: 'Passing Turns',
    description: 'If you have a legal move, you must play it. If you have no legal move available, your turn automatically passes to your opponent.',
    Illustration: PassTurnSvg,
  },
  {
    title: 'Corners & Winning the Game',
    description: 'Corners can never be flipped! The game ends when the 8×8 board is full or neither player can move. Majority of discs wins (or ties if equal).',
    Illustration: CornersAndEndSvg,
  },
];
