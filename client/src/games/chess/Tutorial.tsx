import type { TutorialSlide } from '../../types/game.ts';
import { ChessPieceSvg, DARK_SQUARE, LIGHT_SQUARE } from './Art.tsx';

function MiniChessGrid({
  rows = 4,
  cols = 4,
  children,
}: {
  rows?: number;
  cols?: number;
  children: React.ReactNode;
}) {
  const cell = 23;
  const w = cols * cell;
  const h = rows * cell;
  const ox = (200 - w) / 2;
  const oy = (120 - h) / 2;
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full max-w-[260px] max-h-[150px]" fill="none">
      <rect x={ox - 3} y={oy - 3} width={w + 6} height={h + 6} rx="8" fill="#78350F" />
      {Array.from({ length: rows }).map((_, r) =>
        Array.from({ length: cols }).map((__, c) => (
          <rect
            key={`${r}-${c}`}
            x={ox + c * cell}
            y={oy + r * cell}
            width={cell}
            height={cell}
            fill={(r + c) % 2 === 0 ? LIGHT_SQUARE : DARK_SQUARE}
          />
        ))
      )}
      <g transform={`translate(${ox}, ${oy})`}>{children}</g>
    </svg>
  );
}

function SetupSlideSvg() {
  return (
    <MiniChessGrid rows={4} cols={6}>
      {(['r', 'n', 'b', 'q', 'k', 'r'] as const).map((t, c) => (
        <g key={c}>
          <ChessPieceSvg color="b" type={t} x={c * 23 + 0.5} y={0.5} size={22} />
          <ChessPieceSvg color="b" type="p" x={c * 23 + 0.5} y={23 + 0.5} size={22} />
          <ChessPieceSvg color="w" type="p" x={c * 23 + 0.5} y={46 + 0.5} size={22} />
          <ChessPieceSvg color="w" type={t} x={c * 23 + 0.5} y={69 + 0.5} size={22} />
        </g>
      ))}
    </MiniChessGrid>
  );
}

function SlidingKingSlideSvg() {
  return (
    <MiniChessGrid rows={4} cols={5}>
      <ChessPieceSvg color="w" type="q" x={46.5} y={23.5} size={22} />
      {[
        [11.5, 34.5],
        [34.5, 34.5],
        [80.5, 34.5],
        [103.5, 34.5],
        [57.5, 11.5],
        [57.5, 57.5],
        [57.5, 80.5],
        [34.5, 11.5],
        [80.5, 11.5],
        [34.5, 57.5],
        [80.5, 57.5],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3.4" fill="#4F46E5" fillOpacity="0.85" />
      ))}
    </MiniChessGrid>
  );
}

function KnightPawnSlideSvg() {
  return (
    <MiniChessGrid rows={4} cols={5}>
      <ChessPieceSvg color="w" type="n" x={23.5} y={46.5} size={22} />
      {[
        [11.5, 11.5],
        [57.5, 11.5],
        [80.5, 34.5],
        [80.5, 80.5],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3.4" fill="#4F46E5" fillOpacity="0.85" />
      ))}
      <ChessPieceSvg color="w" type="p" x={92.5} y={46.5} size={22} />
      <ChessPieceSvg color="b" type="p" x={69.5} y={23.5} size={22} />
      <circle cx={103.5} cy={34.5} r="3.4" fill="#10B981" />
      <circle cx={80.5} cy={34.5} r="8.5" stroke="#EF4444" strokeWidth="1.8" fill="none" />
    </MiniChessGrid>
  );
}

function CastlingSlideSvg() {
  return (
    <MiniChessGrid rows={2} cols={6}>
      {/* King & Rook highlighted post-castle */}
      <rect x={69} y={23} width={23} height={23} fill="#4F46E5" fillOpacity="0.28" />
      <rect x={92} y={23} width={23} height={23} fill="#4F46E5" fillOpacity="0.28" />
      <ChessPieceSvg color="w" type="r" x={69.5} y={23.5} size={22} />
      <ChessPieceSvg color="w" type="k" x={92.5} y={23.5} size={22} />
      <path d="M58 14 H102" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
      <polyline points="97,10 103,14 97,18" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </MiniChessGrid>
  );
}

function EnPassantPromoSlideSvg() {
  return (
    <MiniChessGrid rows={4} cols={4}>
      {/* En passant illustration + Promotion */}
      <ChessPieceSvg color="w" type="p" x={23.5} y={23.5} size={22} />
      <ChessPieceSvg color="b" type="p" x={46.5} y={23.5} size={22} />
      <circle cx={57.5} cy={11.5} r="3.5" fill="#10B981" />
      <path d="M34 30 L56 13" stroke="#10B981" strokeWidth="1.8" strokeDasharray="3 2" />
      {/* Crowned queen on promotion rank */}
      <rect x={69} y={0} width={23} height={23} fill="#F59E0B" fillOpacity="0.35" />
      <ChessPieceSvg color="w" type="q" x={69.5} y={0.5} size={22} />
    </MiniChessGrid>
  );
}

function CheckMateSlideSvg() {
  return (
    <MiniChessGrid rows={4} cols={4}>
      <rect x={69} y={0} width={23} height={23} fill="#EF4444" fillOpacity="0.45" />
      <ChessPieceSvg color="b" type="k" x={69.5} y={0.5} size={22} />
      <ChessPieceSvg color="w" type="q" x={46.5} y={23.5} size={22} />
      <ChessPieceSvg color="w" type="r" x={23.5} y={0.5} size={22} />
    </MiniChessGrid>
  );
}

function DrawsSlideSvg() {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full max-w-[260px] max-h-[150px]" fill="none">
      <rect x="14" y="14" width="172" height="92" rx="12" fill="#78350F" />
      <rect x="20" y="20" width="160" height="80" rx="8" fill={LIGHT_SQUARE} />
      <text x="100" y="38" textAnchor="middle" fill="#1E293B" fontSize="9.5" fontWeight="800">
        4 OFFICIAL DRAW RULES
      </text>
      <text x="100" y="55" textAnchor="middle" fill="#475569" fontSize="8" fontWeight="600">
        1. Stalemate (not in check, no moves)
      </text>
      <text x="100" y="68" textAnchor="middle" fill="#475569" fontSize="8" fontWeight="600">
        2. Insufficient Material (K vs K, K+B, K+N)
      </text>
      <text x="100" y="81" textAnchor="middle" fill="#475569" fontSize="8" fontWeight="600">
        3. Threefold Position Repetition
      </text>
      <text x="100" y="94" textAnchor="middle" fill="#475569" fontSize="8" fontWeight="600">
        4. 50-Move Rule (no pawn move/capture)
      </text>
    </svg>
  );
}

export const chessTutorial: TutorialSlide[] = [
  {
    title: 'Setup & Turn Order',
    description:
      'Played on an 8×8 board with 16 White pieces (Player 1) and 16 Black pieces (Player 2). White always moves first, and players alternate making one legal move per turn. Moving onto an opponent’s square captures that piece.',
    Illustration: SetupSlideSvg,
  },
  {
    title: 'King, Queen, Rook & Bishop',
    description:
      'Rooks slide any distance horizontally or vertically. Bishops slide any distance diagonally. Queens slide any distance horizontally, vertically, or diagonally. Kings move 1 square in any direction. Sliding pieces cannot jump over other pieces.',
    Illustration: SlidingKingSlideSvg,
  },
  {
    title: 'Knight & Pawn Movement',
    description:
      'Knights move in an L-shape (2 squares along one axis plus 1 square perpendicular) and may jump over occupied squares. Pawns move forward 1 square onto empty squares (or 2 squares on their very first move if clear), and capture only 1 square diagonally forward.',
    Illustration: KnightPawnSlideSvg,
  },
  {
    title: 'Special Move: Castling',
    description:
      'Once per side, the King may move 2 squares toward a Rook while that Rook hops over to the adjacent square. Castling is legal only if neither the King nor that Rook has moved, all squares between them are empty, and the King is not currently in Check and does not cross or land on an attacked square.',
    Illustration: CastlingSlideSvg,
  },
  {
    title: 'En Passant & Pawn Promotion',
    description:
      'If a pawn moves 2 squares and lands directly beside an opponent pawn, that opponent pawn may capture it En Passant on the immediate next turn by landing on the skipped square. Reaching the far back rank immediately promotes your pawn to a Queen, Rook, Bishop, or Knight.',
    Illustration: EnPassantPromoSlideSvg,
  },
  {
    title: 'Check & Checkmate',
    description:
      'When your King is under attack, it is in Check. You are never allowed to make a move that leaves or places your own King in Check. If a player is in Check and has no legal moves to escape it, that is Checkmate—the match ends immediately.',
    Illustration: CheckMateSlideSvg,
  },
  {
    title: 'All Draw Conditions',
    description:
      'A match ends in a Draw if: (1) Stalemate—the player to move is not in Check but has zero legal moves; (2) Insufficient Material—neither side can checkmate (K vs K, K+B vs K, K+N vs K, or K+B vs K+B on same-colored squares); (3) Threefold Repetition of the exact position; or (4) 50 moves without any pawn move or capture.',
    Illustration: DrawsSlideSvg,
  },
];
