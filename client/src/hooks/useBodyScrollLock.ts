import { useEffect } from 'react';

let activeLockCount = 0;
let prevHtmlOverflow = '';
let prevBodyOverflow = '';
let prevHtmlOverscroll = '';
let prevBodyOverscroll = '';

/**
 * Reference-counted scroll lock for modals and blocking overlays.
 * Locks both <html> and <body> with overscroll containment so nested
 * modals don't unlock each other and mobile scroll chaining cannot leak
 * to content behind the backdrop.
 */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;

    const html = document.documentElement;
    const body = document.body;

    if (activeLockCount === 0) {
      prevHtmlOverflow = html.style.overflow;
      prevBodyOverflow = body.style.overflow;
      prevHtmlOverscroll = html.style.overscrollBehavior;
      prevBodyOverscroll = body.style.overscrollBehavior;

      html.style.overflow = 'hidden';
      body.style.overflow = 'hidden';
      html.style.overscrollBehavior = 'none';
      body.style.overscrollBehavior = 'none';
    }
    activeLockCount += 1;

    return () => {
      activeLockCount = Math.max(0, activeLockCount - 1);
      if (activeLockCount === 0) {
        html.style.overflow = prevHtmlOverflow;
        body.style.overflow = prevBodyOverflow;
        html.style.overscrollBehavior = prevHtmlOverscroll;
        body.style.overscrollBehavior = prevBodyOverscroll;
      }
    };
  }, [locked]);
}
