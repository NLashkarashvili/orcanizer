import { useEffect, useRef, useState, type RefObject } from 'react';

/** One open sheet: whether it has its Back step yet, and whether Back is what closed it. */
type Open = { id: number; pushed: boolean; byBack: boolean; close: () => void; push: () => void };
const open: Open[] = [];
/** Sheet ids only go up (across reloads too, as old steps outlive the page), so they tell which step came first.
 *  They start above the step we loaded on as well, in case the clock was set back since. */
const loadedOn: unknown = typeof window === 'undefined' ? undefined : history.state?.sheet;
let lastId = Math.max(Date.now(), typeof loadedOn === 'number' ? loadedOn : 0);
/** Steps back we took ourselves (a sheet closed by a button), still to arrive. They aren't the user's Back. */
let ownBacks = 0;
let afterOwnBacks: (() => void)[] = [];
const stepBack = () => { ownBacks++; history.back(); };
/** Give a sheet its Back step, once any steps back of our own have arrived. */
const addStep = (o: Open) => { if (ownBacks > 0) afterOwnBacks.push(o.push); else o.push(); };
/** The sheet whose step the page is on, if that sheet has already closed: a step that would make Back do nothing. */
const closedSheet = (): number | undefined => {
  const id = history.state?.sheet;
  return id == null || open.some(o => o.id === id) ? undefined : id;
};

if (typeof window !== 'undefined') addEventListener('popstate', () => {
  if (ownBacks > 0) {
    if (--ownBacks > 0) return;
    if (closedSheet() != null) stepBack();   // keep going until we're off closed sheets' steps
    else { const run = afterOwnBacks; afterOwnBacks = []; run.forEach(f => f()); }
    return;
  }
  const top = open.at(-1), closed = closedSheet();
  if (closed != null) stepBack();
  // The user's Back closes only the sheet on top. A closed sheet newer than it means they went Forward: it stays open.
  const closing = top?.pushed && !(closed != null && closed > top.id) ? top : undefined;
  if (closing) { closing.byBack = true; closing.close(); }
  // A jump of several steps can also pass the steps of sheets that stay open: those get theirs again.
  const at = history.state?.sheet ?? 0;
  for (const o of open.filter(o => o !== closing && o.pushed && o.id > at)) { o.pushed = false; addStep(o); }
});
// Reloaded with a sheet open: its step is still there but the sheet isn't, so step off it. New sheets' steps wait for that.
if (typeof window !== 'undefined' && closedSheet() != null) stepBack();

/** The ways out of a sheet or popup besides its own buttons: the phone's Back button, Esc, and (given the panel)
 *  a swipe down from its top edge, where the handle is. All of them do what tapping outside does.
 *  Back works by adding one step to the page's history while it's open; closing it any other way takes that step out again.
 *  A sheet that opens as another closes (Done on the timer, then "how long did it take?") adds its step only after
 *  the other's step back has happened, so that step back can't close it. */
export function useDismiss(onClose: () => void, panel?: RefObject<HTMLElement | null>, box = panel) {
  const close = useRef(onClose);
  close.current = onClose;

  // The keyboard goes into the sheet (`box`, the panel by default) as it opens, and back to what opened it as it closes.
  // The opener is noted while rendering, before the screen behind turns inert and lets go of it.
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));
  useEffect(() => {
    const el = box?.current;
    if (el && !el.contains(document.activeElement)) { el.tabIndex = -1; el.focus({ preventScroll: true }); }
    return () => {
      const lost = !document.activeElement || document.activeElement === document.body;
      // Not to a text field: that would bring up the phone's keyboard. Not behind another sheet that's open now.
      if (lost && opener?.isConnected && !opener.closest('[inert]') && !opener.matches('input, textarea')) opener.focus({ preventScroll: true });
    };
  }, [box, opener]);

  useEffect(() => {
    let gone = false;
    const push = () => { if (gone) return; history.pushState({ ...history.state, sheet: me.id }, ''); me.pushed = true; };
    const me: Open = { id: ++lastId, pushed: false, byBack: false, close: () => close.current(), push };
    open.push(me);
    // A moment later, so a sheet that opens and closes straight away (React's dev double-run) leaves no step behind.
    const t = setTimeout(() => addStep(me));
    // An Esc already used inside the sheet (to drop a time being typed) doesn't close it too.
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && open.at(-1) === me) close.current(); };
    addEventListener('keydown', esc);
    return () => {
      gone = true; clearTimeout(t); removeEventListener('keydown', esc);
      open.splice(open.indexOf(me), 1);
      if (me.pushed && !me.byBack && history.state?.sheet === me.id) stepBack();
    };
  }, []);

  useEffect(() => {
    const el = panel?.current;
    if (!el) return;
    // One finger only: the one that started on the handle. Another finger never moves or closes the sheet.
    let y0: number | null = null, dy = 0, finger = -1;
    const mine = (list: TouchList) => Array.from(list).find(t => t.identifier === finger);
    // The phone took the touch away (a call, a system gesture), or a second finger came down (a pinch):
    // the sheet goes back into place and stays open.
    const cancel = () => { el.style.transform = ''; y0 = null; dy = 0; finger = -1; };
    const start = (e: TouchEvent) => {
      if (e.touches.length > 1) { cancel(); return; }
      const t = e.touches[0];
      // only from the top strip (the handle), and only when the sheet isn't scrolled down
      y0 = el.scrollTop <= 0 && t.clientY - el.getBoundingClientRect().top < 56 ? t.clientY : null; dy = 0;
      finger = y0 == null ? -1 : t.identifier;
    };
    const move = (e: TouchEvent) => {
      const t = y0 == null ? undefined : mine(e.touches);
      if (!t || y0 == null) return;
      if (e.touches.length > 1) { cancel(); return; }   // another finger is down somewhere: not a swipe
      dy = Math.max(0, t.clientY - y0);
      el.style.transform = dy ? `translateY(${dy}px)` : '';
    };
    const end = (e: TouchEvent) => {
      // where the finger lifted, which can be past the last move on a quick flick
      const up = y0 == null ? undefined : mine(e.changedTouches);
      if (!up || y0 == null) return;
      const far = up.clientY - y0 > 70 && e.touches.length === 0;   // and no other finger still down
      cancel();
      if (far) close.current();
    };
    // A finger coming down outside the sheet (on the dimmed screen, say) during a swipe cancels it too.
    const elsewhere = (e: TouchEvent) => { if (y0 != null && !el.contains(e.target as Node)) cancel(); };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: true });
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', cancel);
    document.addEventListener('touchstart', elsewhere, { passive: true, capture: true });
    return () => {
      document.removeEventListener('touchstart', elsewhere, { capture: true });
      el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', cancel);
    };
  }, [panel]);
}
