import { daysBetween, today } from '../lib/dates';
import type { AppState, DayStats, Task } from './types';
import { seedDemo } from './demo';

/** index.html?demo shows a sample finished week in separate storage. */
export const DEMO = typeof location !== 'undefined' && /demo/.test(location.search + location.hash);
const KEY = DEMO ? 'orcanizer-demo' : 'orcanizer-v2';

export function emptyState(): AppState {
  return { profile: null, startDate: null, tasks: [], days: {}, weeks: {}, goals: [], samples: [], focusOpen: false, revealSeen: false };
}

export function load(): AppState {
  if (DEMO) return seedDemo();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return { ...emptyState(), ...(saved ?? {}) };
  } catch {
    return emptyState();
  }
}

export function save(s: AppState) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable: keep working in memory */ }
}

const EMPTY_DAY: DayStats = { added: 0, done: 0, worked: 0, star: false };

/** Read a day's stats without creating it (safe during render). */
export const peekDay = (s: AppState, key = today()): DayStats => s.days[key] ?? EMPTY_DAY;

/** Get a day's stats, creating it. Only call inside a state update. */
export function dayOf(s: AppState, key = today()): DayStats {
  return s.days[key] ?? (s.days[key] = { ...EMPTY_DAY });
}

export const dayNum = (s: AppState) => (s.startDate ? daysBetween(s.startDate, today()) + 1 : 1);
export const inDiscovery = (s: AppState) => dayNum(s) <= 7;
export const weekIdx = (n: number) => Math.floor((n - 1) / 7);
/** The finished week Orca hasn't celebrated yet, if any. */
export function weekToCelebrate(s: AppState): number | null {
  const finished = weekIdx(dayNum(s)) - 1;
  const celebrated = s.celebratedWeek ?? (s.revealSeen ? 0 : -1);
  return finished >= 0 && finished > celebrated ? finished : null;
}
export const goalsOpen =(s: AppState) => DEMO || !inDiscovery(s);
export const isStar = (t: Task) => t.starDate === today();
export const running = (s: AppState) => s.tasks.find(t => t.startedAt);
export const elapsed = (t: Task, now = Date.now()) => t.actual + (t.startedAt ? Math.max(0, now - t.startedAt) / 60000 : 0);
