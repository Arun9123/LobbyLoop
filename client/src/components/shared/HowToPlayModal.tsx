import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, HelpCircle, X } from 'lucide-react';
import type { TutorialSlide } from '../../types/game';

interface HowToPlayModalProps {
  open: boolean;
  gameName: string;
  slides: TutorialSlide[];
  onClose: () => void;
}

/**
 * Reusable paged tutorial modal with keyboard arrows, mobile swipe, and SVG stage.
 */
export function HowToPlayModal({ open, gameName, slides, onClose }: HowToPlayModalProps) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [hasNavigated, setHasNavigated] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const goToStep = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, nextIdx));
    if (clamped === step) return;
    setDirection(clamped > step ? 'next' : 'prev');
    setHasNavigated(true);
    setStep(clamped);
  };

  useEffect(() => {
    if (open) {
      setStep(0);
      setDirection('next');
      setHasNavigated(false);
    }
  }, [open, gameName]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open || slides.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setStep((prev) => {
          const next = Math.min(slides.length - 1, prev + 1);
          if (next !== prev) {
            setDirection('next');
            setHasNavigated(true);
          }
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        setStep((prev) => {
          const next = Math.max(0, prev - 1);
          if (next !== prev) {
            setDirection('prev');
            setHasNavigated(true);
          }
          return next;
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, slides.length, onClose]);

  if (!open || slides.length === 0) return null;

  const safeStep = Math.min(step, slides.length - 1);
  const current = slides[safeStep];
  const Illustration = current.Illustration;
  const isFirst = safeStep === 0;
  const isLast = safeStep === slides.length - 1;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;

    if (delta < -40 && !isLast) {
      goToStep(step + 1);
    } else if (delta > 40 && !isFirst) {
      goToStep(step - 1);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`How to Play ${gameName}`}
    >
      <div
        className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 shadow-xl p-5 space-y-4 animate-pop-in"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-600 block leading-none mb-0.5">
                How to Play
              </span>
              <h3 className="text-base font-bold text-slate-900 leading-tight">{gameName}</h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close tutorial"
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {Illustration && (
          <div className="relative h-44 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center p-3 overflow-hidden select-none">
            <div
              key={safeStep}
              className={`w-full h-full flex items-center justify-center ${
                hasNavigated
                  ? direction === 'next'
                    ? 'animate-tut-slide-next'
                    : 'animate-tut-slide-prev'
                  : ''
              }`}
            >
              <Illustration className="w-full h-full max-w-[240px] max-h-[152px]" />
            </div>
            <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-white/90 border border-slate-200/80 text-[10px] font-semibold text-slate-500 tabular-nums">
              {safeStep + 1} / {slides.length}
            </span>
          </div>
        )}

        <div className="grid min-w-0">
          {slides.map((slide, idx) => (
            <div
              key={slide.title}
              aria-hidden={idx !== safeStep}
              className={`col-start-1 row-start-1 min-w-0 space-y-1 ${
                idx === safeStep ? '' : 'invisible pointer-events-none'
              }`}
            >
              <h4 className="text-sm font-bold text-slate-900">{slide.title}</h4>
              <p className="text-xs leading-relaxed text-slate-600">{slide.description}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => goToStep(safeStep - 1)}
            disabled={isFirst}
            aria-label="Previous step"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-slate-700 inline-flex items-center gap-1 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back
          </button>

          <div className="flex items-center gap-1.5" role="tablist" aria-label="Tutorial steps">
            {slides.map((slide, idx) => (
              <button
                key={slide.title}
                type="button"
                role="tab"
                aria-selected={idx === safeStep}
                aria-label={`Step ${idx + 1}: ${slide.title}`}
                onClick={() => goToStep(idx)}
                className={[
                  'h-1.5 rounded-full transition-all',
                  idx === safeStep
                    ? 'w-5 bg-accent-600'
                    : 'w-1.5 bg-slate-200 hover:bg-slate-300',
                ].join(' ')}
              />
            ))}
          </div>

          {isLast ? (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-semibold transition-colors"
            >
              Got it!
            </button>
          ) : (
            <button
              type="button"
              onClick={() => goToStep(safeStep + 1)}
              aria-label="Next step"
              className="px-3.5 py-2 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
