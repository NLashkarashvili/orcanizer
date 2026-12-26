import { useEffect, useRef, type RefObject } from 'react';

/** The ways out of a sheet or popup besides its own buttons: the phone's Back button, Esc, and (given the panel)
 *  a swipe down from its top edge, where the handle is. All of them do what tapping outside does.
 *  Back works by adding one step to the page's history while it's open; closing it any other way takes that step out again. */
export function useDismiss(onClose: () => void, panel?: RefObject<HTMLElement | null>) {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const id = Math.random().toString(36).slice(2);
    let pushed = false, byBack = false;
    // A moment later, so a sheet that opens and closes straight away (React's dev double-run) leaves no step behind.
    const t = setTimeout(() => { history.pushState({ ...history.state, sheet: id }, ''); pushed = true; });
    const pop = () => { if (history.state?.sheet === id) return; byBack = true; close.current(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    addEventListener('popstate', pop); addEventListener('keydown', esc);
    return () => {
      clearTimeout(t); removeEventListener('popstate', pop); removeEventListener('keydown', esc);
      if (pushed && !byBack && history.state?.sheet === id) history.back();
    };
  }, []);

  useEffect(() => {
    const el = panel?.current;
    if (!el) return;
    let y0: number | null = null, dy = 0;
    const start = (e: TouchEvent) => {
      const y = e.touches[0].clientY;
      // only from the top strip (the handle), and only when the sheet isn't scrolled down
      y0 = el.scrollTop <= 0 && y - el.getBoundingClientRect().top < 56 ? y : null; dy = 0;
    };
    const move = (e: TouchEvent) => {
      if (y0 == null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      el.style.transform = dy ? `translateY(${dy}px)` : '';
    };
    const end = () => {
      if (y0 == null) return;
      el.style.transform = ''; y0 = null;
      if (dy > 70) close.current();
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: true });
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end);
    };
  }, [panel]);
}
