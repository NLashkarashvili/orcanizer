import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { makeActions } from './actions';
import { KEY, load, save } from './state';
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

  // Only this tab's own changes are saved; data taken from another tab is already saved there.
  const fromOtherTab = useRef(false);
  useEffect(() => {
    if (fromOtherTab.current) { fromOtherTab.current = false; return; }
    save(state);
  }, [state]);

  // Open in another tab too: when that tab changes the data (or resets it), take its version,
  // so this tab never writes its older copy back over it.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { fromOtherTab.current = true; setState(load()); } };
    addEventListener('storage', onStorage);
    return () => removeEventListener('storage', onStorage);
  }, []);

  // On open: keep the time zone current. A timer left running keeps running; Orca asks about long ones when they stop.
  useEffect(() => { actions.syncTimeZone(); }, [actions]);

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
