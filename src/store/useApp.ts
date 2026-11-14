import { useCallback, useEffect, useMemo, useState } from 'react';
import { makeActions } from './actions';
import { load, MAX_SESSION_MIN, running, save } from './state';
import type { AppState } from './types';

export function useApp() {
  const [state, setState] = useState<AppState>(load);

  const update = useCallback((change: (s: AppState) => void) => {
    // Must stay pure: React StrictMode may run it twice. Saving happens in the effect below.
    setState(prev => {
      const next = structuredClone(prev);
      change(next);
      return next;
    });
  }, []);

  const actions = useMemo(() => makeActions(update), [update]);

  useEffect(() => { save(state); }, [state]);

  // On open: drop a timer that was forgotten for hours, and keep the time zone current.
  useEffect(() => {
    update(s => {
      const r = running(s);
      if (r?.startedAt && Date.now() - r.startedAt > MAX_SESSION_MIN * 60000) { r.startedAt = null; s.focusOpen = false; }
    });
    actions.syncTimeZone();
  }, [update, actions]);

  return { state, actions };
}

/** Re-render every `ms` while active (for running timers). */
export function useTick(ms: number | null) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (ms == null) return;
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
