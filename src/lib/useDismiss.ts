import { useEffect, useRef, type RefObject } from 'react';

/** One open sheet: whether it has its Back step yet, and whether Back is what closed it. */
type Open = { id: string; pushed: boolean; byBack: boolean; close: () => void };
const open: Open[] = [];
/** Steps back we took ourselves (a sheet closed by a button), still to arrive. They aren't the user's Back. */
let ownBacks = 0;
let afterOwnBacks: (() => void)[] = [];

if (typeof window !== 'undefined') addEventListener('popstate', () => {
  if (ownBacks > 0) {
    if (--ownBacks === 0) { const run = afterOwnBacks; afterOwnBacks = []; run.forEach(f => f()); }
    return;
  }
  const top = open.at(-1);   // the user's Back closes only the sheet on top
  if (top?.pushed) { top.byBack = true; top.close(); }
});

/** The ways out of a sheet or popup besides its own buttons: the phone's Back button, Esc, and (given the panel)
 *  a swipe down from its top edge, where the handle is. All of them do what tapping outside does.
 *  Back works by adding one step to the page's history while it's open; closing it any other way takes that step out again.
 *  A sheet that opens as another closes (Done on the timer, then "how long did it take?") adds its step only after
 *  the other's step back has happened, so that step back can't close it. */
export function useDismiss(onClose: () => void, panel?: RefObject<HTMLElement | null>) {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const me: Open = { id: Math.random().toString(36).slice(2), pushed: false, byBack: false, close: () => close.current() };
    let gone = false;
    open.push(me);
    const push = () => { if (gone) return; history.pushState({ ...history.state, sheet: me.id }, ''); me.pushed = true; };
    // A moment later, so a sheet that opens and closes straight away (React's dev double-run) leaves no step behind.
    const t = setTimeout(() => { if (ownBacks > 0) afterOwnBacks.push(push); else push(); });
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && open.at(-1) === me) close.current(); };
    addEventListener('keydown', esc);
    return () => {
      gone = true; clearTimeout(t); removeEventListener('keydown', esc);
      open.splice(open.indexOf(me), 1);
      if (me.pushed && !me.byBack && history.state?.sheet === me.id) { ownBacks++; history.back(); }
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
    const end = (e: TouchEvent) => {
      if (y0 == null) return;
      // where the finger lifted, which can be past the last move on a quick flick
      const up = e.changedTouches[0];
      if (up) dy = Math.max(0, up.clientY - y0);
      el.style.transform = ''; y0 = null;
      if (dy > 70) close.current();
    };
    // The phone took the touch away (a call, a system gesture): the sheet goes back into place and stays open.
    const cancel = () => { el.style.transform = ''; y0 = null; dy = 0; };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: true });
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', cancel);
    return () => {
      el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', cancel);
    };
  }, [panel]);
}
