import type { TutorialSlide } from '../../types/game';

function PlaceMarkSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <rect x="42" y="10" width="116" height="110" rx="14" fill="#fff" stroke="#e2e8f0" strokeWidth="2" />
      <line x1="81" y1="18" x2="81" y2="112" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="119" y1="18" x2="119" y2="112" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="50" y1="47" x2="150" y2="47" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="50" y1="83" x2="150" y2="83" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="61" cy="29" r="10" stroke="#f43f5e" strokeWidth="3.5" />
      <g className="animate-tut-pop">
        <line x1="91" y1="56" x2="109" y2="74" stroke="#4f46e5" strokeWidth="4" strokeLinecap="round" />
        <line x1="109" y1="56" x2="91" y2="74" stroke="#4f46e5" strokeWidth="4" strokeLinecap="round" />
      </g>
      <circle cx="100" cy="65" r="16" stroke="#4f46e5" strokeWidth="1.5" strokeDasharray="3 3" className="animate-tut-pulse" />
    </svg>
  );
}

function WinLineSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <rect x="42" y="10" width="116" height="110" rx="14" fill="#fff" stroke="#e2e8f0" strokeWidth="2" />
      <line x1="81" y1="18" x2="81" y2="112" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="119" y1="18" x2="119" y2="112" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="50" y1="47" x2="150" y2="47" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="50" y1="83" x2="150" y2="83" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      {[
        [61, 29],
        [100, 65],
        [139, 101],
      ].map(([cx, cy], i) => (
        <g key={i}>
          <line x1={cx - 8} y1={cy - 8} x2={cx + 8} y2={cy + 8} stroke="#4f46e5" strokeWidth="3.5" strokeLinecap="round" />
          <line x1={cx + 8} y1={cy - 8} x2={cx - 8} y2={cy + 8} stroke="#4f46e5" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="139" cy="29" r="9" stroke="#f43f5e" strokeWidth="3" />
      <circle cx="61" cy="101" r="9" stroke="#f43f5e" strokeWidth="3" />
      <line x1="52" y1="20" x2="148" y2="110" stroke="#10b981" strokeWidth="4" strokeLinecap="round" className="animate-tut-draw" />
    </svg>
  );
}

function DrawBoardSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} fill="none">
      <rect x="42" y="10" width="116" height="110" rx="14" fill="#fff" stroke="#e2e8f0" strokeWidth="2" />
      <line x1="81" y1="18" x2="81" y2="112" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="119" y1="18" x2="119" y2="112" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="50" y1="47" x2="150" y2="47" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="50" y1="83" x2="150" y2="83" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      {[
        [61, 29, 'x'],
        [100, 29, 'o'],
        [139, 29, 'x'],
        [61, 65, 'x'],
        [100, 65, 'o'],
        [139, 65, 'o'],
        [61, 101, 'o'],
        [100, 101, 'x'],
        [139, 101, 'x'],
      ].map(([cx, cy, mark], i) =>
        mark === 'x' ? (
          <g key={i} opacity="0.85">
            <line x1={(cx as number) - 7} y1={(cy as number) - 7} x2={(cx as number) + 7} y2={(cy as number) + 7} stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" />
            <line x1={(cx as number) + 7} y1={(cy as number) - 7} x2={(cx as number) - 7} y2={(cy as number) + 7} stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" />
          </g>
        ) : (
          <circle key={i} cx={cx as number} cy={cy as number} r="7.5" stroke="#f43f5e" strokeWidth="3" opacity="0.85" />
        )
      )}
    </svg>
  );
}

export const ticTacToeTutorial: TutorialSlide[] = [
  {
    title: 'Setup & Alternating Turns',
    description: 'Player 1 is X (goes first) and Player 2 is O. Tap any empty square on the 3×3 grid—once placed, marks stay for the round.',
    Illustration: PlaceMarkSvg,
  },
  {
    title: 'Three in a Row Wins',
    description: 'Line up three of your marks horizontally, vertically, or diagonally to win the round immediately.',
    Illustration: WinLineSvg,
  },
  {
    title: 'Draws on a Full Board',
    description: 'If all 9 squares fill up without either player making three in a row, the round ends in a draw.',
    Illustration: DrawBoardSvg,
  },
];
