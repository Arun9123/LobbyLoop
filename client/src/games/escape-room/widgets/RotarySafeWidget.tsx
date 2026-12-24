import { useRef, useState } from 'react';
import { sfx } from '../utils/sfx';

interface RotarySafeWidgetProps {
  onSubmit: (code: string) => void;
}

export function RotarySafeWidget({ onSubmit }: RotarySafeWidgetProps) {
  const [dialValue, setDialValue] = useState(0);
  const [tumblers, setTumblers] = useState<number[]>([]);
  const dialRef = useRef<SVGSVGElement>(null);
  const draggingRef = useRef(false);

  const updateFromPointer = (clientX: number, clientY: number) => {
    if (!dialRef.current) return;
    const rect = dialRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    // Angle in degrees where 0 is straight up, increasing clockwise
    const angle = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI + 90;
    const norm = ((angle % 360) + 360) % 360;
    // Pointer points to top; rotating wheel brings digit `d` to top
    const digit = Math.round(((360 - norm) % 360) / 36) % 10;
    setDialValue((prev) => {
      if (prev !== digit) sfx.click();
      return digit;
    });
  };

  const lockDigit = () => {
    if (tumblers.length >= 4) return;
    sfx.click();
    setTumblers((prev) => [...prev, dialValue]);
  };

  const stepDial = (delta: number) => {
    sfx.click();
    setDialValue((v) => (v + delta + 10) % 10);
  };

  const wheelRotation = -(dialValue * 36);

  return (
    <div className="space-y-4">
      {/* 4 Brass Tumbler Readout Slots */}
      <div className="flex items-center justify-center gap-2.5">
        {[0, 1, 2, 3].map((slot) => {
          const val = tumblers[slot];
          const isLocked = val !== undefined;
          const isCurrent = tumblers.length === slot;
          return (
            <div
              key={slot}
              className={`flex h-12 w-12 flex-col items-center justify-center rounded-xl border-2 font-mono transition ${isLocked
                  ? 'border-amber-500 bg-amber-50 text-amber-900 shadow-inner'
                  : isCurrent
                    ? 'border-sky-400 bg-slate-900 text-sky-300'
                    : 'border-slate-700 bg-slate-950 text-slate-600'
                }`}
            >
              <span className="text-[9px] font-bold uppercase opacity-60">
                #{slot + 1}
              </span>
              <span className="text-lg font-black leading-none">
                {isLocked ? val : isCurrent ? dialValue : '•'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Physical Rotatable Brass Combination Dial */}
      <div className="flex flex-col items-center">
        <svg
          ref={dialRef}
          viewBox="0 0 220 220"
          onPointerDown={(e) => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            updateFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
          className="h-52 w-52 cursor-grab touch-none select-none active:cursor-grabbing"
        >
          <defs>
            <linearGradient id="rs-brass-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="45%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <radialGradient id="rs-dial-face" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
          </defs>

          {/* Outer Knurled Bezel */}
          <circle cx="110" cy="110" r="102" fill="#1e293b" stroke="url(#rs-brass-ring)" strokeWidth="6" />
          {/* Fixed Red Ruby Top Index Pointer */}
          <polygon points="110,16 102,4 118,4" fill="#ef4444" stroke="#fca5a5" strokeWidth="1" />

          {/* Rotating Number Wheel */}
          <g
            style={{
              transform: `rotate(${wheelRotation}deg)`,
              transformOrigin: '110px 110px',
              transition: draggingRef.current
                ? 'none'
                : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <circle cx="110" cy="110" r="90" fill="url(#rs-dial-face)" stroke="#f59e0b" strokeWidth="2" />
            {Array.from({ length: 10 }).map((_, d) => {
              const rad = (d * 36 * Math.PI) / 180;
              const x1 = 110 + 82 * Math.sin(rad);
              const y1 = 110 - 82 * Math.cos(rad);
              const x2 = 110 + 90 * Math.sin(rad);
              const y2 = 110 - 90 * Math.cos(rad);
              const tx = 110 + 67 * Math.sin(rad);
              const ty = 110 - 67 * Math.cos(rad);
              const isSelected = d === dialValue;

              return (
                <g
                  key={d}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (d !== dialValue) sfx.click();
                    setDialValue(d);
                  }}
                  className="cursor-pointer"
                >
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fbbf24" strokeWidth="2.5" />
                  <circle cx={tx} cy={ty} r="13" fill="transparent" />
                  <text
                    x={tx}
                    y={ty + 4.5}
                    textAnchor="middle"
                    fill={isSelected ? '#fde047' : '#cbd5e1'}
                    fontSize={isSelected ? '15' : '13'}
                    fontWeight="800"
                    fontFamily="ui-monospace, monospace"
                    transform={`rotate(${d * 36} ${tx} ${ty})`}
                  >
                    {d}
                  </text>
                </g>
              );
            })}

            {/* Center Brass Grip Hub */}
            <circle cx="110" cy="110" r="36" fill="url(#rs-brass-ring)" stroke="#451a03" strokeWidth="2" />
            <circle cx="110" cy="110" r="24" fill="#1e293b" stroke="#fbbf24" strokeWidth="1.5" />
            <line x1="110" y1="86" x2="110" y2="96" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
          </g>

          {/* Static Center Readout */}
          <text
            x="110"
            y="116"
            textAnchor="middle"
            fill="#fde047"
            fontSize="18"
            fontWeight="900"
            fontFamily="ui-monospace, monospace"
            pointerEvents="none"
          >
            {dialValue}
          </text>
        </svg>

        <p className="mt-1 text-[11px] text-slate-500">
          Drag or tap numbers on the brass wheel, then lock each tumbler
        </p>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => stepDial(-1)}
          className="rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"
          aria-label="Turn dial left"
        >
          ◀
        </button>
        <button
          type="button"
          onClick={lockDigit}
          disabled={tumblers.length >= 4}
          className="flex-1 rounded-xl bg-amber-600 py-2 text-sm font-bold text-white transition hover:bg-amber-500 disabled:opacity-40"
        >
          Lock Digit ({dialValue})
        </button>
        <button
          type="button"
          onClick={() => stepDial(1)}
          className="rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"
          aria-label="Turn dial right"
        >
          ▶
        </button>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTumblers([])}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
        >
          Reset
        </button>
        <button
          type="button"
          disabled={tumblers.length !== 4}
          onClick={() => onSubmit(tumblers.join(''))}
          className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          Turn Safe Handle
        </button>
      </div>
    </div>
  );
}
