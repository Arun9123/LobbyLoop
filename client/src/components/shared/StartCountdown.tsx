import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

interface StartCountdownProps {
  /** Increment/change this key to replay a 3-2-1-GO countdown */
  triggerKey: string | null;
  gameName?: string;
  onComplete?: () => void;
}

export function StartCountdown({ triggerKey, gameName, onComplete }: StartCountdownProps) {
  const [step, setStep] = useState<number | 'GO' | null>(null);

  useBodyScrollLock(step !== null);

  useEffect(() => {
    if (!triggerKey) {
      setStep(null);
      return;
    }

    setStep(3);
    const t1 = window.setTimeout(() => setStep(2), 750);
    const t2 = window.setTimeout(() => setStep(1), 1500);
    const t3 = window.setTimeout(() => setStep('GO'), 2250);
    const t4 = window.setTimeout(() => {
      setStep(null);
      onComplete?.();
    }, 2750);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerKey]);

  if (step === null) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/55 backdrop-blur-xs select-none overscroll-contain touch-none"
      role="status"
      aria-live="assertive"
    >
      {gameName && (
        <div className="text-xs font-bold uppercase tracking-[0.25em] text-white/80 mb-3">
          {gameName} · Starting in
        </div>
      )}
      <div
        key={String(step)}
        className={[
          'font-black tracking-tight animate-pop-in drop-shadow-lg',
          step === 'GO' ? 'text-6xl sm:text-7xl text-emerald-400' : 'text-7xl sm:text-8xl text-white tabular-nums',
        ].join(' ')}
      >
        {step === 'GO' ? 'GO!' : step}
      </div>
    </div>,
    document.body
  );
}
