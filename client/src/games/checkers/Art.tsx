import type { CheckersColor } from './rules';

export const CHECKERS_LIGHT = '#FEF3C7';
export const CHECKERS_DARK = '#92400E';

export function CheckerPieceSvg({
  color,
  king,
  size = 34,
}: {
  color: CheckersColor;
  king: boolean;
  size?: number;
}) {
  const fill = color === 'blue' ? '#4F46E5' : '#F43F5E';
  const rim = color === 'blue' ? '#312E81' : '#9F1239';
  const hi = color === 'blue' ? '#A5B4FC' : '#FDA4AF';

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <circle cx="18" cy="20" r="14" fill="#0F172A" fillOpacity="0.35" />
      <circle cx="18" cy="17.5" r="14" fill={fill} stroke={rim} strokeWidth="2.2" />
      <circle cx="18" cy="17.5" r="10.2" stroke={hi} strokeOpacity="0.65" strokeWidth="1.4" strokeDasharray={king ? 'none' : '3 2'} />
      {king && (
        <path
          d="M11 21 L12.5 13 L15.5 16.5 L18 11.5 L20.5 16.5 L23.5 13 L25 21 Z"
          fill="#FDE047"
          stroke="#A16207"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function CheckersCardArt({ className = 'w-full h-full' }: { className?: string }) {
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
            fill={(r + c) % 2 === 0 ? CHECKERS_LIGHT : CHECKERS_DARK}
          />
        ))
      )}
      <g transform={`translate(${ox + cell + 1}, ${oy + 1})`}>
        <CheckerPieceSvg color="red" king={false} size={21} />
      </g>
      <g transform={`translate(${ox + 3 * cell + 1}, ${oy + 1})`}>
        <CheckerPieceSvg color="red" king size={21} />
      </g>
      <g transform={`translate(${ox + 2 * cell + 1}, ${oy + cell + 1})`}>
        <CheckerPieceSvg color="blue" king size={21} />
      </g>
      <g transform={`translate(${ox + 1}, ${oy + 3 * cell + 1})`}>
        <CheckerPieceSvg color="blue" king={false} size={21} />
      </g>
    </svg>
  );
}
