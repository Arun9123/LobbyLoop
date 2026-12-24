import { useRef, useState } from 'react';
import { sfx } from '../utils/sfx';

interface VaultWheelWidgetProps {
  onSubmit: (code: string) => void;
}

export function VaultWheelWidget({ onSubmit }: VaultWheelWidgetProps) {
  const [dialValue, setDialValue] = useState(0);
  const [digits, setDigits] = useState<number[]>([]);
  const wheelRef = useRef<SVGSVGElement>(null);
  const draggingRef = useRef(false);

  const updateFromPointer = (clientX: number, clientY: number) => {
    if (!wheelRef.current) return;
    const rect = wheelRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angle = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI + 90;
    const norm = ((angle % 360) + 360) % 360;
    const digit = Math.round(((360 - norm) % 360) / 36) % 10;
    setDialValue((prev) => {
      if (prev !== digit) sfx.click();
      return digit;
    });
  };

  const lockDigit = () => {
    if (digits.length >= 4) return;
    sfx.click();
    setDigits((prev) => [...prev, dialValue]);
  };

  const step = (delta: number) => {
    sfx.click();
    setDialValue((v) => (v + delta + 10) % 10);
  };

  const wheelRotation = -(dialValue * 36);

  return (
    <div className="space-y-4">
      {/* 4-Digit Backlit Titanium Security Readout */}
      <div className="flex items-center justify-center gap-2.5 rounded-xl border border-slate-700 bg-slate-950 p-3">
        {[0, 1, 2, 3].map((slot) => {
          const val = digits[slot];
          const isLocked = val !== undefined;
          const isCurrent = digits.length === slot;
          return (
            <div
              key={slot}
              className={`flex h-12 w-12 flex-col items-center justify-center rounded-lg border-2 font-mono transition ${isLocked
                  ? 'border-teal-400 bg-teal-950 text-teal-300'
                  : isCurrent
                    ? 'border-sky-400 bg-slate-900 text-sky-300'
                    : 'border-slate-800 bg-slate-900/60 text-slate-600'
                }`}
            >
              <span className="text-[9px] font-bold opacity-60">D{slot + 1}</span>
              <span className="text-lg font-black leading-none">
                {isLocked ? val : isCurrent ? dialValue : '•'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Physical Rotatable 5-Spoke Titanium Vault Wheel */}
      <div className="flex flex-col items-center">
        <svg
          ref={wheelRef}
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
            <linearGradient id="vw-titanium" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="50%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
          </defs>

          {/* Armored Outer Collar */}
          <circle cx="110" cy="110" r="103" fill="#0f172a" stroke="url(#vw-titanium)" strokeWidth="6" />
          {/* Top Emerald Alignment Marker */}
          <polygon points="110,16 102,4 118,4" fill="#14b8a6" stroke="#99f6e4" strokeWidth="1" />

          {/* Rotating Numbered Ring + 5-Spoke Steel Wheel */}
          <g
            style={{
              transform: `rotate(${wheelRotation}deg)`,
              transformOrigin: '110px 110px',
              transition: draggingRef.current
                ? 'none'
                : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <circle cx="110" cy="110" r="90" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            {Array.from({ length: 10 }).map((_, d) => {
              const rad = (d * 36 * Math.PI) / 180;
              const tx = 110 + 70 * Math.sin(rad);
              const ty = 110 - 70 * Math.cos(rad);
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
                  <circle cx={tx} cy={ty} r="13" fill="transparent" />
                  <text
                    x={tx}
                    y={ty + 4.5}
                    textAnchor="middle"
                    fill={isSelected ? '#2dd4bf' : '#cbd5e1'}
                    fontSize={isSelected ? '15' : '12.5'}
                    fontWeight="800"
                    fontFamily="ui-monospace, monospace"
                    transform={`rotate(${d * 36} ${tx} ${ty})`}
                  >
                    {d}
                  </text>
                </g>
              );
            })}

            {/* 5-Spoke Inner Titanium Handle */}
            <circle cx="110" cy="110" r="46" fill="none" stroke="url(#vw-titanium)" strokeWidth="6" />
            {[0, 72, 144, 216, 288].map((deg) => (
              <line
                key={deg}
                x1="110"
                y1="110"
                x2="110"
                y2="66"
                stroke="#cbd5e1"
                strokeWidth="4.5"
                strokeLinecap="round"
                transform={`rotate(${deg} 110 110)`}
              />
            ))}
            <circle cx="110" cy="110" r="22" fill="#0f172a" stroke="#14b8a6" strokeWidth="2.5" />
          </g>

          {/* Center Static Digit */}
          <text
            x="110"
            y="116"
            textAnchor="middle"
            fill="#2dd4bf"
            fontSize="18"
            fontWeight="900"
            fontFamily="ui-monospace, monospace"
            pointerEvents="none"
          >
            {dialValue}
          </text>
        </svg>

        <p className="mt-1 text-[11px] text-slate-500">
          Spin the titanium wheel or tap digits, then lock each deadbolt pin
        </p>
      </div>

      {/* Step & Lock Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Turn wheel counter-clockwise"
          className="rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"
        >
          ◀
        </button>
        <button
          type="button"
          onClick={lockDigit}
          disabled={digits.length >= 4}
          className="flex-1 rounded-xl bg-teal-600 py-2 text-sm font-bold text-white transition hover:bg-teal-500 disabled:opacity-40"
        >
          Set Pin ({dialValue})
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Turn wheel clockwise"
          className="rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"
        >
          ▶
        </button>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setDigits([])}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
        >
          Reset
        </button>
        <button
          type="button"
          disabled={digits.length !== 4}
          onClick={() => onSubmit(digits.join(''))}
          className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          Retract Vault Bolts
        </button>
      </div>
    </div>
  );
}
