import { useEffect } from 'react';

/** Sent by the Android app (MainActivity) as the keyboard starts to move: `up` is how far the bottom of the page will go,
 *  `wasUp` whether the keyboard had been all the way up before. */
type KeyboardMoves = Event & { open: boolean; wasUp: boolean; up: number; ms: number };

/**
 * While adding a task in the Android app: the add bar and the tabs go up together with the keyboard, and the add bar
 * goes away as soon as the keyboard does. The page itself only gets smaller once the keyboard is up; at that moment
 * they're already in the right place, so the lift is simply dropped.
 */
export function useKeyboardMoves(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    let late: ReturnType<typeof setTimeout> | undefined;
    const drop = () => { clearTimeout(late); root.classList.remove('kb-rising'); };
    const moves = (e: Event) => {
      const { open, wasUp, up, ms } = e as KeyboardMoves;
      drop();
      if (!open) {
        // Only once it was really up: some phones start and stop while the keyboard is still coming up
        if (wasUp) (document.activeElement as HTMLElement | null)?.blur();
        return;
      }
      if (up <= 0) return;
      root.style.setProperty('--kb-up', `${-up}px`);
      root.style.setProperty('--kb-ms', `${ms}ms`);
      root.classList.add('kb-rising');
      late = setTimeout(drop, ms + 1500);   // the page never got smaller: don't leave the bar in the air
    };
    window.addEventListener('keyboardmoves', moves);
    window.addEventListener('resize', drop);
    return () => { drop(); window.removeEventListener('keyboardmoves', moves); window.removeEventListener('resize', drop); };
  }, [active]);
}
