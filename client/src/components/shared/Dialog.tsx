import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  headerContent?: ReactNode;
  subHeader?: ReactNode;
  maxWidthClassName?: string;
  bodyClassName?: string;
  hideHeader?: boolean;
  children: ReactNode;
}

export function Spinner({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block rounded-full border-2 border-slate-200 border-t-slate-600 animate-spin ${className}`}
    />
  );
}

/**
 * Shared modal shell that standardizes portal rendering, backdrop, Escape/outside close,
 * background scroll lock, overscroll containment, and responsive scrollbar styling.
 */
export function Dialog({
  open,
  onClose,
  title,
  headerContent,
  subHeader,
  maxWidthClassName = 'max-w-md',
  bodyClassName = 'p-5 space-y-4 overflow-y-auto flex-1 min-h-0 overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:[scrollbar-width:thin] md:[&::-webkit-scrollbar]:block md:[&::-webkit-scrollbar]:w-1.5 md:[&::-webkit-scrollbar-thumb]:bg-slate-200 md:[&::-webkit-scrollbar-thumb]:rounded-full',
  hideHeader = false,
  children,
}: DialogProps) {
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overscroll-contain"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClassName} max-h-[82dvh] md:max-h-[75dvh] bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        {!hideHeader && (
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
            {headerContent ?? <h2 className="text-sm font-bold text-slate-900">{title}</h2>}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {subHeader && <div className="shrink-0">{subHeader}</div>}

        <div className={bodyClassName}>{children}</div>
      </div>
    </div>,
    document.body
  );
}
