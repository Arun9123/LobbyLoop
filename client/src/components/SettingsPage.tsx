import { ArrowLeft } from 'lucide-react';

interface SettingsPageProps {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  onToggleSound: () => void;
  onToggleHaptics: () => void;
  onBack: () => void;
}

export function SettingsPage({
  soundEnabled,
  hapticsEnabled,
  onToggleSound,
  onToggleHaptics,
  onBack,
}: SettingsPageProps) {
  return (
    <div className="max-w-md mx-auto space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back
      </button>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-4">
        <h1 className="text-lg font-bold text-slate-900">Settings</h1>

        <div className="flex items-center justify-between py-1.5">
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

        <div className="flex items-center justify-between py-1.5">
          <div>
            <div className="text-xs font-semibold text-slate-800">Vibration / Haptics</div>
            <div className="text-[11px] text-slate-500">Subtle mobile feedback on moves</div>
          </div>
          <button
            type="button"
            onClick={onToggleHaptics}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
              hapticsEnabled ? 'bg-indigo-600' : 'bg-slate-200'
            }`}
            aria-label="Toggle vibration"
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                hapticsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
