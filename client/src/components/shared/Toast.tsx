import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export interface ToastAction {
  label: string;
  onClick: () => void;
  variant?: 'emerald' | 'accent' | 'dark' | 'neutral' | 'danger';
}

interface ToastProps {
  open: boolean;
  children: ReactNode;
  primaryAction?: ToastAction;
  secondaryAction?: ToastAction;
  onDismiss?: () => void;
  autoDismissMs?: number;
  size?: 'sm' | 'md';
  tone?: 'light' | 'dark' | 'amber';
}

const ACTION_STYLES: Record<NonNullable<ToastAction['variant']>, string> = {
  emerald: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  accent: 'bg-accent-600 hover:bg-accent-700 text-white',
  dark: 'bg-slate-900 hover:bg-slate-800 text-white',
  neutral: 'bg-slate-100 hover:bg-slate-200 text-slate-700',
  danger: 'bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-600',
};

const TONE_STYLES = {
  light: 'bg-white/95 border-slate-200 text-slate-800',
  dark: 'bg-slate-900/95 border-slate-800 text-white',
  amber: 'bg-amber-50/95 border-amber-200 text-amber-950',
};

export function Toast({
  open,
  children,
  primaryAction,
  secondaryAction,
  onDismiss,
  autoDismissMs,
  size = 'sm',
  tone = 'light',
}: ToastProps) {
  useEffect(() => {
    if (!open || !autoDismissMs || !onDismiss) return;
    const t = window.setTimeout(onDismiss, autoDismissMs);
    return () => window.clearTimeout(t);
  }, [open, autoDismissMs, onDismiss]);

  if (!open) return null;

  const hasActions = Boolean(primaryAction || secondaryAction);

  return createPortal(
    <div
      className={`fixed top-16 left-3 right-3 mx-auto max-w-sm sm:mx-0 sm:left-auto sm:right-4 sm:w-80 z-50 rounded-2xl border backdrop-blur-md shadow-lg px-3.5 py-2.5 animate-pop-in ${TONE_STYLES[tone]}`}
      role="status"
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className={`min-w-0 flex-1 leading-snug ${size === 'md' ? 'text-[13px]' : 'text-xs'}`}>
          {children}
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className={`p-1 rounded-lg shrink-0 transition-colors ${
              tone === 'dark'
                ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                : tone === 'amber'
                ? 'text-amber-600 hover:bg-amber-100'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {hasActions && (
        <div className="flex items-center gap-1.5 mt-2">
          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-bold transition-colors ${
                ACTION_STYLES[primaryAction.variant ?? 'emerald']
              }`}
            >
              {primaryAction.label}
            </button>
          )}
          {secondaryAction && (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-semibold transition-colors ${
                ACTION_STYLES[secondaryAction.variant ?? 'neutral']
              }`}
            >
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </div>,
    document.body
  );
}
