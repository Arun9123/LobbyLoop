import type { TutorialSlide } from '../../types/game.ts';

function MiniBattlefield({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full max-w-[260px] max-h-[150px]" fill="none">
      <rect x="8" y="8" width="184" height="104" rx="12" fill="#E0F2FE" />
      <path d="M8 94 Q54 78 100 72 Q146 80 192 90 L192 112 L8 112 Z" fill="#78350F" />
      <path d="M8 94 Q54 78 100 72 Q146 80 192 90" stroke="#16A34A" strokeWidth="5.5" strokeLinecap="round" />
      {children}
    </svg>
  );
}

function SetupAndHpSlideSvg() {
  return (
    <MiniBattlefield>
      <g transform="translate(38, 84)">
        <line x1="0" y1="-2" x2="10" y2="-9" stroke="#312E81" strokeWidth="3" strokeLinecap="round" />
        <rect x="-8" y="-3" width="16" height="6" rx="3" fill="#4F46E5" />
        <circle cx="0" cy="-3" r="4" fill="#312E81" />
        <rect x="-12" y="-20" width="24" height="5" rx="2.5" fill="#1E293B" />
        <rect x="-11" y="-19" width="22" height="3" rx="1.5" fill="#4F46E5" />
      </g>
      <g transform="translate(162, 84)">
        <line x1="0" y1="-2" x2="-10" y2="-9" stroke="#9F1239" strokeWidth="3" strokeLinecap="round" />
        <rect x="-8" y="-3" width="16" height="6" rx="3" fill="#F43F5E" />
        <circle cx="0" cy="-3" r="4" fill="#9F1239" />
        <rect x="-12" y="-20" width="24" height="5" rx="2.5" fill="#1E293B" />
        <rect x="-11" y="-19" width="22" height="3" rx="1.5" fill="#F43F5E" />
      </g>
      <text x="100" y="34" textAnchor="middle" fill="#0F172A" fontSize="9" fontWeight="700">
        100 HP EACH
      </text>
    </MiniBattlefield>
  );
}

function FuelMovementSlideSvg() {
  return (
    <MiniBattlefield>
      <g transform="translate(52, 82)">
        <line x1="0" y1="-2" x2="10" y2="-9" stroke="#312E81" strokeWidth="3" strokeLinecap="round" />
        <rect x="-8" y="-3" width="16" height="6" rx="3" fill="#4F46E5" />
        <circle cx="0" cy="-3" r="4" fill="#312E81" />
      </g>
      <path d="M24 82 H38 M34 79 L38 82 L34 85" stroke="#4F46E5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M80 78 H66 M70 75 L66 78 L70 81" stroke="#4F46E5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <text x="100" y="34" textAnchor="middle" fill="#0F172A" fontSize="9" fontWeight="700">
        100 TOTAL MATCH FUEL
      </text>
    </MiniBattlefield>
  );
}

function SlingshotAimSlideSvg() {
  return (
    <MiniBattlefield>
      <g transform="translate(46, 82)">
        <line x1="0" y1="-2" x2="10" y2="-11" stroke="#312E81" strokeWidth="3" strokeLinecap="round" />
        <rect x="-8" y="-3" width="16" height="6" rx="3" fill="#4F46E5" />
        <circle cx="0" cy="-3" r="4" fill="#312E81" />
      </g>
      {/* Thin pull tail + thick launch arrow */}
      <line x1="28" y1="95" x2="46" y2="82" stroke="#475569" strokeWidth="1.2" strokeDasharray="2.5 2" />
      <circle cx="28" cy="95" r="3.2" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
      <path d="M56 71 Q104 20 156 76" stroke="#F97316" strokeWidth="1.8" strokeDasharray="4 3" />
      <circle cx="104" cy="45" r="3.5" fill="#F97316" />
      <circle cx="104" cy="45" r="1.5" fill="#FDE047" />
    </MiniBattlefield>
  );
}

function CratersAndDamageSlideSvg() {
  return (
    <MiniBattlefield>
      <circle cx="144" cy="83" r="16" fill="#E0F2FE" />
      <circle cx="144" cy="79" r="20" fill="#FB923C" fillOpacity="0.32" stroke="#EF4444" strokeWidth="1.5" strokeDasharray="3 2" />
      <circle cx="144" cy="79" r="5" fill="#F97316" />
      <circle cx="144" cy="79" r="2" fill="#FDE047" />
      <g transform="translate(154, 83)">
        <line x1="0" y1="-2" x2="-10" y2="-9" stroke="#9F1239" strokeWidth="3" strokeLinecap="round" />
        <rect x="-8" y="-3" width="16" height="6" rx="3" fill="#F43F5E" />
        <circle cx="0" cy="-3" r="4" fill="#9F1239" />
      </g>
      <text x="100" y="34" textAnchor="middle" fill="#B91C1C" fontSize="8.5" fontWeight="700">
        DIRECT 40 HP • SPLASH 10–39 HP
      </text>
    </MiniBattlefield>
  );
}

export const cannonDuelsTutorial: TutorialSlide[] = [
  {
    title: 'Tanks, Hills & 100 HP',
    description:
      'Player 1 (Indigo, left) and Player 2 (Rose, right) command artillery tanks placed on opposite sides of a procedurally generated terrain. Each tank begins with 100 Health Points (HP).',
    Illustration: SetupAndHpSlideSvg,
  },
  {
    title: 'Total Fuel Pool (100 Fuel)',
    description:
      'Each tank starts with 100 Total Fuel for the entire match—fuel does not refill between turns. Hold the Left or Right pedals on your turn to drive smoothly along the hills; fuel drains gradually as you move.',
    Illustration: FuelMovementSlideSvg,
  },
  {
    title: 'Sky-Drag Aiming & Power',
    description:
      'Drag anywhere out into the open sky from your tank to set Firing Angle (5°–85°) and Power (15%–100%), or move back toward your tank to reduce strength. The thin arrow shows launch angle while the stepped color bar indicates shot power; release to fire.',
    Illustration: SlingshotAimSlideSvg,
  },
  {
    title: 'Craters, Blast Damage & Winning',
    description:
      'Shell impacts carve permanent craters into the earth and deal 40 HP on direct hits, tapering to 10 HP at the edge of the blast radius—including self-damage. Reducing the opponent to 0 HP wins; dropping both tanks to 0 HP simultaneously is a Draw.',
    Illustration: CratersAndDamageSlideSvg,
  },
];
