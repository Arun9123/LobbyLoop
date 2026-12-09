import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

interface CustomSelectProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  width?: string;
  maxHeight?: number;
}

export function CustomSelect({
  options,
  value,
  onChange,
  placeholder = 'Select an option',
  width = '100%',
  maxHeight = 200,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = () => {
    if (!open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < maxHeight + 16 && rect.top > spaceBelow);
    }
    setOpen((v) => !v);
  };

  return (
    <div ref={containerRef} style={{ width }} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        className="w-full px-3 py-2.5 pr-3.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 flex items-center justify-between gap-2 text-left focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <span className="truncate">{value || placeholder}</span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 mr-0.5 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          style={{ maxHeight: `${maxHeight}px` }}
          className={`absolute left-0 right-0 overflow-y-auto bg-white rounded-xl border border-slate-200 shadow-lg py-1 z-50 animate-pop-in ${
            openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          {options.map((opt) => {
            const selected = opt === value;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                  selected
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{opt}</span>
                {selected && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
