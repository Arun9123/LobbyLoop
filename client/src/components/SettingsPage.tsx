import { ArrowLeft, Check } from 'lucide-react';

export type AccentColor = 'red' | 'amber' | 'emerald' | 'blue' | 'indigo' | 'magenta';

const ACCENT_OPTIONS: Array<{ id: AccentColor; label: string; hex: string }> = [
  { id: 'red', label: 'Coral Red', hex: '#FF3B4E' },
  { id: 'amber', label: 'Amber Orange', hex: '#FF9F43' },
  { id: 'emerald', label: 'Emerald Green', hex: '#10B981' },
  { id: 'blue', label: 'Ocean Blue', hex: '#2979FF' },
  { id: 'indigo', label: 'Royal Indigo', hex: '#8B3DFF' },
  { id: 'magenta', label: 'Berry Magenta', hex: '#F0128D' },
];

interface SettingsPageProps {
  soundEnabled: boolean;
  accentColor: AccentColor;
  onToggleSound: () => void;
  onChangeAccent: (color: AccentColor) => void;
  onBack: () => void;
}

export function SettingsPage({
  soundEnabled,
  accentColor,
  onToggleSound,
  onChangeAccent,
  onBack,
}: SettingsPageProps) {
  return (
    <div className="max-w-md mx-auto space-y-1.5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back
      </button>

      <h1 className="text-lg font-bold text-slate-900">Settings</h1>

      {/* Audio Section */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Audio</h2>
        <div className="flex items-center justify-between py-1">
          <div>
            <div className="text-xs font-semibold text-slate-800">Sound Effects</div>
            <div className="text-[11px] text-slate-500">Tap and win audio cues</div>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
              soundEnabled ? 'bg-indigo-600' : 'bg-slate-200'
            }`}
            aria-label="Toggle sound effects"
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                soundEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Appearance Section */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Appearance</h2>
        <div>
          <div className="text-xs font-semibold text-slate-800">Accent Color</div>
          <div className="text-[11px] text-slate-500">Customize primary buttons &amp; highlights</div>
        </div>
        <div className="flex items-center gap-2.5 pt-1">
          {ACCENT_OPTIONS.map((opt) => {
            const selected = accentColor === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeAccent(opt.id)}
                title={opt.label}
                aria-label={`Select ${opt.label} accent`}
                style={{ backgroundColor: opt.hex }}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-white transition-transform ${
                  selected ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'hover:scale-105'
                }`}
              >
                {selected && <Check className="w-4 h-4" strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
