import { useCallback, useEffect, useMemo, useState } from 'react';
import { makeActions } from './actions';
import { load, running, save } from './state';
import type { AppState } from './types';

const FORGOTTEN_TIMER_MS = 4 * 3600e3;

export function useApp() {
  const [state, setState] = useState<AppState>(load);

  const update = useCallback((change: (s: AppState) => void) => {
    setState(prev => {
      const next = structuredClone(prev);
      change(next);
      save(next);
      return next;
    });
  }, []);

  // A timer left running for hours shouldn't count as work.
  useEffect(() => {
    update(s => {
      const r = running(s);
      if (r?.startedAt && Date.now() - r.startedAt > FORGOTTEN_TIMER_MS) { r.startedAt = null; s.focusOpen = false; }
    });
  }, [update]);

  const actions = useMemo(() => makeActions(update), [update]);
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
