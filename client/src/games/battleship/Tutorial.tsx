import type { TutorialSlide } from '../../types/game';

function BattleshipGrid({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="44" y="13" width="112" height="104" rx="12" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="2" />
      <line x1="72" y1="13" x2="72" y2="117" stroke="#dbeafe" strokeWidth="1.5" />
      <line x1="100" y1="13" x2="100" y2="117" stroke="#dbeafe" strokeWidth="1.5" />
      <line x1="128" y1="13" x2="128" y2="117" stroke="#dbeafe" strokeWidth="1.5" />
      <line x1="44" y1="39" x2="156" y2="39" stroke="#dbeafe" strokeWidth="1.5" />
      <line x1="44" y1="65" x2="156" y2="65" stroke="#dbeafe" strokeWidth="1.5" />
      <line x1="44" y1="91" x2="156" y2="91" stroke="#dbeafe" strokeWidth="1.5" />
      {children}
    </svg>
  );
}

function FleetOverviewSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="26" y="14" width="148" height="102" rx="14" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="2" />
      {/* 5 ships proportional lengths: 5, 4, 3, 3, 2 */}
      <rect x="40" y="25" width="90" height="12" rx="6" fill="#334155" />
      <rect x="40" y="43" width="72" height="12" rx="6" fill="#475569" />
      <rect x="40" y="61" width="54" height="12" rx="6" fill="#475569" />
      <rect x="40" y="79" width="54" height="12" rx="6" fill="#64748b" />
      <rect x="40" y="97" width="36" height="12" rx="6" fill="#64748b" />
      <text x="142" y="34" fill="#334155" fontSize="9" fontWeight="700">5</text>
      <text x="124" y="52" fill="#475569" fontSize="9" fontWeight="700">4</text>
      <text x="106" y="70" fill="#475569" fontSize="9" fontWeight="700">3</text>
      <text x="106" y="88" fill="#64748b" fontSize="9" fontWeight="700">3</text>
      <text x="88" y="106" fill="#64748b" fontSize="9" fontWeight="700">2</text>
    </svg>
  );
}

function PlaceFleetSvg() {
  return (
    <BattleshipGrid>
      <rect x="76" y="43" width="76" height="18" rx="9" fill="#475569" className="animate-tut-pop" />
      <circle cx="86" cy="52" r="3" fill="#94a3b8" />
      <circle cx="114" cy="52" r="3" fill="#94a3b8" />
      <circle cx="142" cy="52" r="3" fill="#94a3b8" />
      <rect x="49" y="69" width="18" height="44" rx="9" fill="#64748b" />
    </BattleshipGrid>
  );
}

function AlternatingFireSvg() {
  return (
    <BattleshipGrid>
      <circle cx="86" cy="26" r="5.5" fill="#94a3b8" />
      <circle cx="114" cy="52" r="9" fill="#f43f5e" className="animate-tut-pop" />
      <circle cx="114" cy="52" r="13" stroke="#f43f5e" strokeWidth="2" className="animate-tut-pulse" />
      <line x1="109" y1="47" x2="119" y2="57" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="119" y1="47" x2="109" y2="57" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
    </BattleshipGrid>
  );
}

function SinkFleetSvg() {
  return (
    <BattleshipGrid>
      <rect x="76" y="43" width="76" height="18" rx="9" fill="#e11d48" />
      {[86, 114, 142].map((cx) => (
        <g key={cx} className="animate-tut-pop">
          <line x1={cx - 4} y1="48" x2={cx + 4} y2="56" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          <line x1={cx + 4} y1="48" x2={cx - 4} y2="56" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ))}
      <text x="100" y="106" textAnchor="middle" fill="#be123c" fontSize="10.5" fontWeight="800">
        SHIP SUNK!
      </text>
    </BattleshipGrid>
  );
}

export const battleshipTutorial: TutorialSlide[] = [
  {
    title: 'Your 5-Ship Fleet',
    description: 'Each commander deploys 5 ships on a 10×10 grid: Carrier (5), Battleship (4), Cruiser (3), Submarine (3), and Destroyer (2).',
    Illustration: FleetOverviewSvg,
  },
  {
    title: 'Hidden Placement & Ready',
    description: 'Place ships horizontally or vertically without overlapping or going off-grid. Use Rotate or Auto-Place, then tap Ready. Battle begins once both players are ready.',
    Illustration: PlaceFleetSvg,
  },
  {
    title: 'Alternating Radar Shots',
    description: 'On your turn, tap any untargeted square on the enemy radar. Red means a hit and grey means a miss—turns alternate after every shot.',
    Illustration: AlternatingFireSvg,
  },
  {
    title: 'Sink All 5 Ships to Win',
    description: 'Hit every square of an enemy ship to sink it. The first commander to sink all 5 opponent ships wins the match!',
    Illustration: SinkFleetSvg,
  },
];
