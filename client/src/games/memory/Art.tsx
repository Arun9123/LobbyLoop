export const MEMORY_SYMBOLS = [
  { name: 'Star', bg: '#FEF3C7', color: '#D97706' },
  { name: 'Heart', bg: '#FFE4E6', color: '#E11D48' },
  { name: 'Bolt', bg: '#E0F2FE', color: '#0284C7' },
  { name: 'Crown', bg: '#F3E8FF', color: '#9333EA' },
  { name: 'Leaf', bg: '#D1FAE5', color: '#059669' },
  { name: 'Diamond', bg: '#E0E7FF', color: '#4F46E5' },
  { name: 'Sun', bg: '#FFEDD5', color: '#EA580C' },
  { name: 'Moon', bg: '#F1F5F9', color: '#334155' },
  { name: 'Cherry', bg: '#FCE7F3', color: '#DB2777' },
  { name: 'Shield', bg: '#DBEAFE', color: '#1D4ED8' },
  { name: 'Music', bg: '#CCFBF1', color: '#0D9488' },
  { name: 'Anchor', bg: '#E0E7FF', color: '#312E81' },
  { name: 'Flame', bg: '#FEE2E2', color: '#DC2626' },
  { name: 'Cloud', bg: '#CFFAFE', color: '#0891B2' },
  { name: 'Flower', bg: '#FAE8FF', color: '#C026D3' },
  { name: 'Umbrella', bg: '#EDE9FE', color: '#7C3AED' },
  { name: 'Bell', bg: '#FEF9C3', color: '#CA8A04' },
  { name: 'Key', bg: '#FFEDD5', color: '#B45309' },
  { name: 'Rocket', bg: '#E0E7FF', color: '#E11D48' },
  { name: 'Snowflake', bg: '#E0F2FE', color: '#0369A1' },
] as const;

export function MemoryIconSvg({
  symbolId,
  width,
  height,
  x,
  y,
  className = 'w-full h-full',
}: {
  symbolId: number;
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  className?: string;
}) {
  const id = symbolId % MEMORY_SYMBOLS.length;
  const meta = MEMORY_SYMBOLS[id];
  return (
    <svg viewBox="0 0 48 48" width={width} height={height} x={x} y={y} fill="none" className={className} aria-hidden="true">
      {id === 0 && (
        <path
          d="M24 7 L29.1 17.4 L40.5 19 L32.2 27.1 L34.2 38.5 L24 33.1 L13.8 38.5 L15.8 27.1 L7.5 19 L18.9 17.4 Z"
          fill={meta.color}
          stroke={meta.color}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
      {id === 1 && (
        <path
          d="M24 39 C24 39 9 29.5 9 18.5 C9 13 13 9 18 9 C21 9 23 10.6 24 12.6 C25 10.6 27 9 30 9 C35 9 39 13 39 18.5 C39 29.5 24 39 24 39 Z"
          fill={meta.color}
        />
      )}
      {id === 2 && (
        <path
          d="M27 7 L11 26 H23 L21 41 L37 22 H25 L27 7 Z"
          fill={meta.color}
          stroke={meta.color}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}
      {id === 3 && (
        <path
          d="M8 34 L10 15 L18 23 L24 12 L30 23 L38 15 L40 34 Z M10 38 H38"
          fill={meta.color}
          stroke={meta.color}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
      {id === 4 && (
        <g>
          <path d="M12 36 C12 18 22 10 38 10 C38 26 30 36 12 36 Z" fill={meta.color} />
          <path d="M12 36 L29 19" stroke="#D1FAE5" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {id === 5 && (
        <path
          d="M15 11 H33 L41 20 L24 39 L7 20 Z"
          fill={meta.color}
          stroke={meta.color}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}
      {id === 6 && (
        <g>
          <circle cx="24" cy="24" r="9.5" fill={meta.color} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="24"
              y1="7"
              x2="24"
              y2="11.5"
              stroke={meta.color}
              strokeWidth="3"
              strokeLinecap="round"
              transform={`rotate(${deg} 24 24)`}
            />
          ))}
        </g>
      )}
      {id === 7 && (
        <path d="M29 9 A15 15 0 1 0 38 30 A11 11 0 1 1 29 9 Z" fill={meta.color} />
      )}
      {id === 8 && (
        <g>
          <path d="M17 28 C17 17 24 12 24 10 C24 12 31 17 31 28" stroke="#15803D" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M24 10 C29 9 33 11 33 15 C29 15 26 13 24 10 Z" fill="#16A34A" />
          <circle cx="16.5" cy="31" r="7" fill={meta.color} />
          <circle cx="31.5" cy="31" r="7" fill={meta.color} />
          <circle cx="14.5" cy="28.5" r="1.8" fill="#FFFFFF" fillOpacity="0.65" />
          <circle cx="29.5" cy="28.5" r="1.8" fill="#FFFFFF" fillOpacity="0.65" />
        </g>
      )}
      {id === 9 && (
        <g>
          <path d="M24 7 L38 12 V24 C38 32.5 32 37.5 24 41 C16 37.5 10 32.5 10 24 V12 Z" fill={meta.color} />
          <path d="M24 13 L33 16.5 V24 C33 29.5 29 33.2 24 35.8" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
      {id === 10 && (
        <g>
          <path d="M20 32 V13 L36 9 V28" stroke={meta.color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="15" cy="33" r="5.5" fill={meta.color} />
          <circle cx="31" cy="29" r="5.5" fill={meta.color} />
        </g>
      )}
      {id === 11 && (
        <g stroke={meta.color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="24" cy="11" r="4" />
          <line x1="24" y1="15" x2="24" y2="38" />
          <line x1="16" y1="21" x2="32" y2="21" />
          <path d="M12 28 C12 36 18 39 24 39 C30 39 36 36 36 28" />
        </g>
      )}
      {id === 12 && (
        <g>
          <path
            d="M25 6 C25 14 35 17 35 28 C35 35 30 40 24 40 C17 40 12 35 12 28 C12 21 17 17 19 14 C19 18 22 19 22 19 C20 14 22 9 25 6 Z"
            fill={meta.color}
          />
          <path d="M24 27 C27 30 28 33 24 37 C20 33 21 30 24 27 Z" fill="#FDE047" />
        </g>
      )}
      {id === 13 && (
        <path
          d="M14 34 H35 C39 34 42 31 42 27.5 C42 24.3 39.5 21.7 36.4 21.3 C35.5 16.2 31 12.5 25.5 12.5 C20.4 12.5 16.1 15.8 14.9 20.5 C10.4 20.7 7 23.9 7 27.8 C7 31.3 10.1 34 14 34 Z"
          fill={meta.color}
        />
      )}
      {id === 14 && (
        <g>
          {[0, 72, 144, 216, 288].map((deg) => (
            <circle
              key={deg}
              cx="24"
              cy="14.5"
              r="7.2"
              fill={meta.color}
              transform={`rotate(${deg} 24 24)`}
            />
          ))}
          <circle cx="24" cy="24" r="6" fill="#FDE047" />
        </g>
      )}
      {id === 15 && (
        <g>
          <path d="M9 24 C9 14.5 15.7 9 24 9 C32.3 9 39 14.5 39 24 Z" fill={meta.color} />
          <path d="M24 24 V36 C24 38.5 21.5 40 19 40 C17 40 15.5 38.8 15.5 37" stroke={meta.color} strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}
      {id === 16 && (
        <g>
          <path
            d="M24 8 C17 8 13 13 13 21 V29 L9 34 H39 L35 29 V21 C35 13 31 8 24 8 Z"
            fill={meta.color}
          />
          <circle cx="24" cy="37.5" r="3.5" fill="#92400E" />
        </g>
      )}
      {id === 17 && (
        <g stroke={meta.color} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="16" cy="24" r="7.5" fill="#FEF3C7" />
          <line x1="23.5" y1="24" x2="39" y2="24" />
          <line x1="33" y1="24" x2="33" y2="30" />
          <line x1="38" y1="24" x2="38" y2="31" />
        </g>
      )}
      {id === 18 && (
        <g>
          <path d="M24 7 C30 13 32 22 32 30 H16 C16 22 18 13 24 7 Z" fill="#4F46E5" />
          <path d="M16 25 L10 33 L16 32 Z M32 25 L38 33 L32 32 Z" fill={meta.color} />
          <circle cx="24" cy="20" r="3.4" fill="#E0F2FE" />
          <path d="M20 32 L24 41 L28 32 Z" fill="#F59E0B" />
        </g>
      )}
      {id === 19 && (
        <g stroke={meta.color} strokeWidth="2.8" strokeLinecap="round">
          {[0, 60, 120].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 24 24)`}>
              <line x1="24" y1="8" x2="24" y2="40" />
              <polyline points="20,12 24,15 28,12" />
              <polyline points="20,36 24,33 28,36" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

export function MemoryCardArt({ className = 'w-full h-full' }: { className?: string }) {
  // 4x4 grid (16 squares, 1-indexed):
  //   7th (row 1, col 2) & 11th (row 2, col 2) = matched Hearts
  //   1st (row 0, col 0) = "?" mystery card (away from hearts)
  //   13th (row 3, col 0) = Moon card (away from hearts)
  const size = 22;
  const gap = 4.5;
  const startX = (160 - (4 * size + 3 * gap)) / 2;
  const startY = (120 - (4 * size + 3 * gap)) / 2;

  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" fill="#EEF2FF" />
      {Array.from({ length: 16 }).map((_, i) => {
        const sq = i + 1;
        const r = Math.floor(i / 4);
        const c = i % 4;
        const x = startX + c * (size + gap);
        const y = startY + r * (size + gap);

        if (sq === 7 || sq === 11) {
          return (
            <g key={sq}>
              <rect
                x={x}
                y={y}
                width={size}
                height={size}
                rx="5"
                fill="#FFE4E6"
                stroke="#10B981"
                strokeWidth="2"
              />
              <MemoryIconSvg symbolId={1} x={x + 3} y={y + 3} width={size - 6} height={size - 6} />
            </g>
          );
        }

        if (sq === 13) {
          return (
            <g key={sq}>
              <rect
                x={x}
                y={y}
                width={size}
                height={size}
                rx="5"
                fill="#F1F5F9"
                stroke="#64748B"
                strokeWidth="1.6"
              />
              <MemoryIconSvg symbolId={7} x={x + 3} y={y + 3} width={size - 6} height={size - 6} />
            </g>
          );
        }

        if (sq === 1) {
          return (
            <g key={sq}>
              <rect
                x={x}
                y={y}
                width={size}
                height={size}
                rx="5"
                fill="#6366F1"
                stroke="#312E81"
                strokeWidth="1.6"
              />
              <text
                x={x + size / 2}
                y={y + size / 2 + 4.5}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="13"
                fontWeight="800"
              >
                ?
              </text>
            </g>
          );
        }

        return (
          <g key={sq}>
            <rect
              x={x}
              y={y}
              width={size}
              height={size}
              rx="5"
              fill="#4F46E5"
              stroke="#3730A3"
              strokeWidth="1.2"
            />
            <rect
              x={x + 3.5}
              y={y + 3.5}
              width={size - 7}
              height={size - 7}
              rx="2.5"
              fill="none"
              stroke="#818CF8"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
          </g>
        );
      })}
    </svg>
  );
}
