import { useRef, useState } from 'react';

interface CodeInputProps {
  value: string;
  onChange: (val: string) => void;
  length?: number;
  disabled?: boolean;
  accent?: 'emerald' | 'blue';
  ariaLabel?: string;
}

export function CodeInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  accent = 'blue',
  ariaLabel = '6-character code',
}: CodeInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  const clean = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, length);
  const activeIndex = Math.min(clean.length, length - 1);

  const focusInput = () => {
    if (disabled) return;
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    const pos = clean.length;
    el.setSelectionRange(pos, pos);
  };

  const ringClass =
    accent === 'emerald'
      ? 'border-emerald-500 ring-2 ring-emerald-500/30 bg-white'
      : 'border-accent-500 ring-2 ring-accent-500/30 bg-white';

  return (
    <div
      onClick={focusInput}
      className={`relative flex items-center gap-1.5 select-none ${
        disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-text'
      }`}
    >
      <input
        ref={inputRef}
        type="text"
        inputMode="text"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        aria-label={ariaLabel}
        maxLength={length}
        value={clean}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => {
          const next = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, length);
          onChange(next);
        }}
        className="absolute inset-0 w-full h-full opacity-0 cursor-text disabled:cursor-not-allowed"
      />

      {Array.from({ length }).map((_, idx) => {
        const char = clean[idx] ?? '';
        const isActive = focused && !disabled && idx === activeIndex;
        return (
          <div
            key={idx}
            className={`flex-1 h-10 rounded-xl border flex items-center justify-center font-mono text-sm font-black transition-all duration-150 ${
              isActive
                ? `${ringClass} scale-[1.03] text-slate-900`
                : char
                ? 'border-slate-300 bg-white text-slate-900'
                : 'border-slate-200 bg-slate-50 text-slate-400'
            }`}
          >
            {char}
          </div>
        );
      })}
    </div>
  );
}
