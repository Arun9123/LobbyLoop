import type { ChessPiece, PieceColor, PieceType } from './rules.ts';

export const LIGHT_SQUARE = '#FEF3C7';
export const DARK_SQUARE = '#B45309';

const START_COUNTS: Record<string, number> = {
  p: 8,
  n: 2,
  b: 2,
  r: 2,
  q: 1,
};

export function renderCapturedPiecesNode(
  board: ReadonlyArray<ChessPiece | null>,
  capturedColor: PieceColor,
  inCheckWarning = false
) {
  const present: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };

  for (const sq of board) {
    if (!sq) continue;
    if (sq.color === capturedColor && sq.type !== 'k') {
      present[sq.type] = (present[sq.type] ?? 0) + 1;
    }
  }
  const list: ChessPiece[] = [];
  for (const t of ['q', 'r', 'b', 'n', 'p'] as const) {
    const diff = Math.max(0, START_COUNTS[t] - (present[t] ?? 0));
    for (let i = 0; i < diff; i++) list.push({ color: capturedColor, type: t });
  }

  return (
    <div className="min-h-[18px] flex items-center justify-between gap-1">
      <div className="flex flex-wrap items-center gap-0.5">
        {list.map((p, i) => (
          <svg key={i} viewBox="0 0 36 36" className="w-3.5 h-3.5" aria-hidden="true">
            <ChessPieceSvg color={p.color} type={p.type} size={36} />
          </svg>
        ))}
      </div>
      {inCheckWarning && (
        <span className="text-[10px] font-extrabold text-rose-600 shrink-0">
          Check!
        </span>
      )}
    </div>
  );
}

export function ChessPieceSvg({
  color,
  type,
  size = 24,
  x = 0,
  y = 0,
}: {
  color: PieceColor;
  type: PieceType;
  size?: number;
  x?: number;
  y?: number;
}) {
  const fill = color === 'w' ? '#FFFFFF' : '#1E293B';
  const stroke = color === 'w' ? '#1E293B' : '#0F172A';
  const accent = color === 'w' ? '#CBD5E1' : '#64748B';

  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      {type === 'p' && (
        <g>
          <circle cx="18" cy="11.5" r="4.8" fill={fill} stroke={stroke} strokeWidth="1.6" />
          <path d="M13 17 H23 L21.5 23.5 H14.5 Z" fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="10" y="25.5" width="16" height="4.5" rx="2" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </g>
      )}
      {type === 'r' && (
        <g>
          <path
            d="M10 9 H13.5 V12 H16.2 V9 H19.8 V12 H22.5 V9 H26 V15 L23.5 17 V24.5 H12.5 V17 L10 15 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="9.5" y="25.5" width="17" height="4.5" rx="2" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </g>
      )}
      {type === 'n' && (
        <g>
          <path
            d="M12 25.5 L13.5 17.5 L10 16 L13 10.5 L17.5 8 L22 9.5 L25 14 L23 25.5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="15" cy="13" r="1.2" fill={accent} />
          <rect x="9.5" y="25.5" width="17" height="4.5" rx="2" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </g>
      )}
      {type === 'b' && (
        <g>
          <circle cx="18" cy="7.5" r="2.2" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <path
            d="M18 10 C13 13 12 18.5 13.5 24 H22.5 C24 18.5 23 13 18 10 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <line x1="15.5" y1="15" x2="20.5" y2="19.5" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
          <rect x="9.5" y="25.5" width="17" height="4.5" rx="2" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </g>
      )}
      {type === 'q' && (
        <g>
          <circle cx="9.5" cy="10.5" r="1.8" fill={fill} stroke={stroke} strokeWidth="1.2" />
          <circle cx="18" cy="8" r="2" fill={fill} stroke={stroke} strokeWidth="1.2" />
          <circle cx="26.5" cy="10.5" r="1.8" fill={fill} stroke={stroke} strokeWidth="1.2" />
          <path
            d="M10.5 12.5 L14.5 19 L18 10.5 L21.5 19 L25.5 12.5 L23 24.5 H13 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="9.5" y="25.5" width="17" height="4.5" rx="2" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </g>
      )}
      {type === 'k' && (
        <g>
          <line x1="18" y1="6.5" x2="18" y2="13" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="14.8" y1="9.2" x2="21.2" y2="9.2" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M11 14 C14.5 12.5 21.5 12.5 25 14 L23 24.5 H13 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="9.5" y="25.5" width="17" height="4.5" rx="2" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </g>
      )}
    </svg>
  );
}

export function ChessCardArt({ className = 'w-full h-full' }: { className?: string }) {
  const cell = 23;
  const ox = 34;
  const oy = 14;
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#FFFBEB" />
      <rect x={ox - 3} y={oy - 3} width={cell * 4 + 6} height={cell * 4 + 6} rx="8" fill="#78350F" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3].map((c) => (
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
      {/* Highlight square */}
      <rect x={ox + 2 * cell} y={oy + cell} width={cell} height={cell} fill="#4F46E5" fillOpacity="0.3" />
      <ChessPieceSvg color="b" type="k" x={ox + 0.5} y={oy + 0.5} size={22} />
      <ChessPieceSvg color="b" type="p" x={ox + 2 * cell + 0.5} y={oy + 0.5} size={22} />
      <ChessPieceSvg color="w" type="q" x={ox + 2 * cell + 0.5} y={oy + cell + 0.5} size={22} />
      <ChessPieceSvg color="w" type="n" x={ox + cell + 0.5} y={oy + 2 * cell + 0.5} size={22} />
      <ChessPieceSvg color="w" type="k" x={ox + 3 * cell + 0.5} y={oy + 3 * cell + 0.5} size={22} />
    </svg>
  );
}
