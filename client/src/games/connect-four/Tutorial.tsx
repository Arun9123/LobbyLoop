import type { TutorialSlide } from '../../types/game';

const COLS = [0, 1, 2, 3, 4];
const ROWS = [0, 1, 2, 3];
const cx = (col: number) => 52 + col * 24;
const cy = (row: number) => 36 + row * 22;

function BoardShell({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="32" y="20" width="136" height="98" rx="12" fill="#2563eb" />
      {COLS.map((c) =>
        ROWS.map((r) => <circle key={`${c}-${r}`} cx={cx(c)} cy={cy(r)} r="8.2" fill="#f8fafc" />)
      )}
      {children}
    </svg>
  );
}

function SelectColumnSvg() {
  return (
    <BoardShell>
      <circle cx={cx(1)} cy={cy(3)} r="8.2" fill="#f43f5e" />
      <circle cx={cx(2)} cy={cy(3)} r="8.2" fill="#facc15" />
      <circle cx={cx(2)} cy={cy(2)} r="8.2" fill="#f43f5e" className="animate-tut-drop" />
      <path
        d={`M${cx(2)} 5 L${cx(2)} 14 M${cx(2) - 4} 10 L${cx(2)} 15 L${cx(2) + 4} 10`}
        stroke="#4f46e5"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </BoardShell>
  );
}

function FullColumnSvg() {
  return (
    <BoardShell>
      {/* Full column 1 */}
      <circle cx={cx(1)} cy={cy(3)} r="8.2" fill="#f43f5e" />
      <circle cx={cx(1)} cy={cy(2)} r="8.2" fill="#facc15" />
      <circle cx={cx(1)} cy={cy(1)} r="8.2" fill="#f43f5e" />
      <circle cx={cx(1)} cy={cy(0)} r="8.2" fill="#facc15" />
      {/* X over full column */}
      <line x1={cx(1) - 6} y1="6" x2={cx(1) + 6} y2="16" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
      <line x1={cx(1) + 6} y1="6" x2={cx(1) - 6} y2="16" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
      {/* Open column 3 */}
      <circle cx={cx(3)} cy={cy(3)} r="8.2" fill="#f43f5e" className="animate-tut-drop" />
      <path
        d={`M${cx(3)} 5 L${cx(3)} 14 M${cx(3) - 4} 10 L${cx(3)} 15 L${cx(3) + 4} 10`}
        stroke="#10b981"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </BoardShell>
  );
}

function FourInRowSvg() {
  return (
    <BoardShell>
      <circle cx={cx(1)} cy={cy(3)} r="8.2" fill="#f43f5e" />
      <circle cx={cx(2)} cy={cy(3)} r="8.2" fill="#facc15" />
      <circle cx={cx(2)} cy={cy(2)} r="8.2" fill="#f43f5e" />
      <circle cx={cx(3)} cy={cy(3)} r="8.2" fill="#f43f5e" />
      <circle cx={cx(3)} cy={cy(2)} r="8.2" fill="#f43f5e" />
      <circle cx={cx(3)} cy={cy(1)} r="8.2" fill="#facc15" />
      {/* True 4-in-a-row diagonal (yellow) */}
      <circle cx={cx(0)} cy={cy(3)} r="8.2" fill="#facc15" />
      <circle cx={cx(1)} cy={cy(2)} r="8.2" fill="#facc15" />
      <circle cx={cx(2)} cy={cy(1)} r="8.2" fill="#facc15" />
      <circle cx={cx(3)} cy={cy(0)} r="8.2" fill="#facc15" />
      <line x1={cx(0)} y1={cy(3)} x2={cx(3)} y2={cy(0)} stroke="#10b981" strokeWidth="3.5" strokeLinecap="round" className="animate-tut-draw" />
    </BoardShell>
  );
}

function GravityBlockSvg() {
  return (
    <BoardShell>
      <circle cx={cx(0)} cy={cy(3)} r="8.2" fill="#f43f5e" />
      <circle cx={cx(1)} cy={cy(3)} r="8.2" fill="#f43f5e" />
      <circle cx={cx(2)} cy={cy(3)} r="8.2" fill="#f43f5e" />
      <circle cx={cx(0)} cy={cy(2)} r="8.2" fill="#facc15" />
      <circle cx={cx(1)} cy={cy(2)} r="8.2" fill="#facc15" />
      <circle cx={cx(3)} cy={cy(3)} r="8.2" fill="#facc15" className="animate-tut-pop" />
      <circle cx={cx(3)} cy={cy(3)} r="11" stroke="#fff" strokeWidth="2" className="animate-tut-pulse" />
    </BoardShell>
  );
}

export const connectFourTutorial: TutorialSlide[] = [
  {
    title: 'Drop Discs into the 7×6 Grid',
    description: 'Player 1 drops blue discs and Player 2 drops red discs. Tap any column—gravity pulls your disc to the lowest open slot.',
    Illustration: SelectColumnSvg,
  },
  {
    title: 'Full Columns Cannot Be Played',
    description: 'Once a column reaches the top (6 discs), it is locked. Choose any other column with an open slot.',
    Illustration: FullColumnSvg,
  },
  {
    title: 'Connect Four to Win',
    description: 'Be the first player to connect 4 of your discs in a straight line — horizontally, vertically, or diagonally.',
    Illustration: FourInRowSvg,
  },
  {
    title: 'Block Threats & Draws',
    description: 'Block your opponent’s 3-in-a-row setups. If all 42 slots fill up with no line of 4, the game ends in a draw.',
    Illustration: GravityBlockSvg,
  },
];
