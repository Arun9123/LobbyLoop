import { createPortal } from 'react-dom';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger';
  secondaryLabel?: string;
  secondaryVariant?: 'primary' | 'danger';
  onSecondary?: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  secondaryLabel,
  secondaryVariant = 'danger',
  onSecondary,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useBodyScrollLock(open);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overscroll-contain touch-none"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-xs bg-white rounded-3xl border border-slate-200 shadow-xl p-5 space-y-4 animate-pop-in touch-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          {description && <p className="text-xs text-slate-500">{description}</p>}
        </div>

        {secondaryLabel && onSecondary ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={onConfirm}
              className={`w-full py-2.5 px-3 rounded-xl text-white text-xs font-semibold transition-colors ${
                variant === 'danger'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-accent-600 hover:bg-accent-700'
              }`}
            >
              {confirmLabel}
            </button>
            <button
              type="button"
              onClick={onSecondary}
              className={`w-full py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                secondaryVariant === 'danger'
                  ? 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'
                  : 'border-accent-200 bg-accent-50 hover:bg-accent-100 text-accent-700'
              }`}
            >
              {secondaryLabel}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              {cancelLabel}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`flex-1 py-2.5 px-3 rounded-xl text-white text-xs font-semibold transition-colors ${
                variant === 'danger'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-accent-600 hover:bg-accent-700'
              }`}
            >
              {confirmLabel}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
