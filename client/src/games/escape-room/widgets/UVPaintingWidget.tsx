import { useId, useRef, useState } from 'react';
import type { EscapeRoomState } from '../types';

interface UVPaintingWidgetProps {
  state: EscapeRoomState;
  selectedItem: string | null;
  onUnlock: () => void;
}

const BOOK_META: Record<string, { label: string; bg: string; border: string }> = {
  crimson: { label: 'CRIMSON', bg: '#e11d48', border: '#fda4af' },
  emerald: { label: 'EMERALD', bg: '#059669', border: '#6ee7b7' },
  gold: { label: 'GOLD', bg: '#d97706', border: '#fde68a' },
  navy: { label: 'NAVY', bg: '#2563eb', border: '#93c5fd' },
};

export function UVPaintingWidget({
  state,
  selectedItem,
  onUnlock,
}: UVPaintingWidgetProps) {
  const clipId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const isSolved = state.solvedPuzzles.includes('uv_painting');
  const hasUV = state.inventory.includes('uv-flashlight');

  const [uvActive, setUvActive] = useState(
    isSolved || selectedItem === 'uv-flashlight'
  );
  const [beam, setBeam] = useState({ x: 160, y: 100 });
  const [scannedTop, setScannedTop] = useState(isSolved);
  const [scannedBottom, setScannedBottom] = useState(isSolved);

  const data = state.puzzleData;
  const bookOrder = (data.bookOrder as string[] | undefined) ?? [
    'crimson',
    'emerald',
    'gold',
  ];

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!uvActive || isSolved || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 320;
    const y = ((e.clientY - rect.top) / rect.height) * 200;
    setBeam({ x, y });

    if (Math.hypot(x - 160, y - 78) < 58) setScannedTop(true);
    if (Math.hypot(x - 160, y - 156) < 68) setScannedBottom(true);
  };

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border-2 border-amber-800/60 bg-slate-950 shadow-inner">
        <svg
          ref={svgRef}
          viewBox="0 0 320 200"
          onPointerDown={handlePointerMove}
          onPointerMove={handlePointerMove}
          className={`block h-auto w-full touch-none select-none ${
            uvActive && !isSolved ? 'cursor-crosshair' : ''
          }`}
        >
          <defs>
            <clipPath id={clipId}>
              {isSolved ? (
                <rect x="0" y="0" width="320" height="200" />
              ) : (
                <circle cx={beam.x} cy={beam.y} r="58" />
              )}
            </clipPath>
            <radialGradient id={`${clipId}-uv`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#a855f7" stopOpacity="0.45" />
              <stop offset="70%" stopColor="#7c3aed" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Base Dim Alpine Painting */}
          <rect width="320" height="200" fill="#111827" />
          <ellipse cx="160" cy="52" rx="135" ry="42" fill="#1e293b" opacity="0.7" />
          <circle cx="262" cy="42" r="18" fill="#fde68a" opacity="0.65" />
          <polygon points="0,200 72,82 146,152 218,74 320,200" fill="#0f172a" />
          <polygon points="0,200 62,126 128,166 198,118 286,200" fill="#1e293b" />
          {/* Manor silhouette */}
          <rect x="130" y="138" width="60" height="36" fill="#090d16" />
          <polygon points="124,138 160,114 196,138" fill="#090d16" />
          <rect x="148" y="150" width="7" height="10" fill="#f59e0b" opacity="0.6" />
          <rect x="166" y="150" width="7" height="10" fill="#f59e0b" opacity="0.6" />

          {/* Hidden Fluorescent UV Ink Layer */}
          {(uvActive || isSolved) && (
            <g clipPath={`url(#${clipId})`}>
              <rect width="320" height="200" fill="#581c87" opacity="0.32" />
              {!isSolved && (
                <circle cx={beam.x} cy={beam.y} r="60" fill={`url(#${clipId}-uv)`} />
              )}

              {/* Upper Clue: Roman Numeral */}
              <text
                x="160"
                y="92"
                textAnchor="middle"
                fill="#f3e8ff"
                fontSize="48"
                fontWeight="800"
                fontFamily="Georgia, serif"
              >
                {data.romanNumeral}
              </text>
              <text
                x="160"
                y="110"
                textAnchor="middle"
                fill="#d8b4fe"
                fontSize="10"
                fontWeight="700"
                letterSpacing="2"
              >
                SAFE DIGIT III = {data.romanValue}
              </text>

              {/* Lower Clue: 3-Book Pull Order */}
              <text
                x="160"
                y="138"
                textAnchor="middle"
                fill="#c4b5fd"
                fontSize="9"
                fontWeight="700"
                letterSpacing="1.6"
              >
                BOOKCASE SEQUENCE
              </text>
              {bookOrder.map((color, idx) => {
                const meta = BOOK_META[color] ?? BOOK_META.crimson;
                const bx = 66 + idx * 94;
                return (
                  <g key={color} transform={`translate(${bx}, 148)`}>
                    <rect
                      x="-36"
                      y="0"
                      width="72"
                      height="24"
                      rx="6"
                      fill={meta.bg}
                      stroke={meta.border}
                      strokeWidth="1.5"
                    />
                    <text
                      x="0"
                      y="15.5"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="9.5"
                      fontWeight="800"
                    >
                      {idx + 1}. {meta.label}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Beam Reticle Ring */}
          {uvActive && !isSolved && (
            <circle
              cx={beam.x}
              cy={beam.y}
              r="58"
              fill="none"
              stroke="#c084fc"
              strokeWidth="1.5"
              strokeDasharray="5 4"
              opacity="0.85"
            />
          )}
        </svg>
      </div>

      {isSolved ? (
        <div className="rounded-xl border border-purple-200 bg-purple-50 p-3 text-center text-xs text-purple-900">
          <p className="font-bold">UV Ink Recorded</p>
          <p className="mt-1">
            Roman Numeral:{' '}
            <strong className="font-mono text-sm">
              {data.romanNumeral} ({data.romanValue})
            </strong>{' '}
            · Pull Order:{' '}
            <strong className="font-mono">
              {bookOrder.map((c) => c.toUpperCase()).join(' → ')}
            </strong>
          </p>
        </div>
      ) : !hasUV ? (
        <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-600">
          The oil canvas looks ordinary under candlelight, though faint glossy varnish
          catches the glare. Search the room for a <strong>UV Flashlight</strong>.
        </p>
      ) : !uvActive ? (
        <button
          type="button"
          onClick={() => setUvActive(true)}
          className="w-full rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-purple-500"
        >
          Switch On UV Flashlight
        </button>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Move finger or mouse over the canvas to scan</span>
            <span className="font-mono font-bold text-purple-700">
              {(scannedTop ? 1 : 0) + (scannedBottom ? 1 : 0)}/2 zones lit
            </span>
          </div>
          <button
            type="button"
            onClick={onUnlock}
            disabled={!(scannedTop && scannedBottom)}
            className="w-full rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {scannedTop && scannedBottom
              ? 'Record UV Markings'
              : 'Sweep Upper & Lower Canvas to Reveal Both Clues'}
          </button>
        </div>
      )}
    </div>
  );
}
