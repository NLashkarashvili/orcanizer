import { daysBetween, today } from '../lib/dates';
import type { AppState, DayStats, Task } from './types';
import { seedDemo } from './demo';

import { DEMO_KEY, REAL_KEY } from './keys';

/** index.html?demo shows a sample finished week in separate storage. */
export const DEMO = typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo');
const KEY = DEMO ? DEMO_KEY : REAL_KEY;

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

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Read a saved copy (from "Save a copy"). Returns null unless it really looks like Orcanizer's data. */
export function fromBackup(text: string): AppState | null {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return null; }
  const s = isObj(raw) && raw.app === 'orcanizer' ? raw.state : raw;
  if (!isObj(s) || !Array.isArray(s.tasks) || !isObj(s.days)) return null;
  if (s.profile != null && !(isObj(s.profile) && typeof s.profile.name === 'string')) return null;
  if (s.goals != null && !Array.isArray(s.goals)) return null;
  if (s.samples != null && !Array.isArray(s.samples)) return null;
  return { ...emptyState(), ...(s as Partial<AppState>), focusOpen: false };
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
/** Goals are there from day one; the "goals are open" nudge waits until discovery week is over. */
export const goalsNudge = (s: AppState) => DEMO || !inDiscovery(s);
export const isStar = (t: Task) => t.starDate === today();
/** Tasks scheduled for a later day (the next occurrence of a repeat) stay hidden until then. */
export const isVisible = (t: Task, key = today()) => !t.showFrom || t.showFrom <= key;
export const running = (s: AppState) => s.tasks.find(t => t.startedAt);
/** A session longer than this might be a forgotten timer, so Orca asks before counting it (it never drops it). */
export const LONG_SESSION_MIN = 240;
/** Minutes in the running timer session (0 if none). Always the real time. */
export function sessionMinutes(t: Task, now = Date.now()) {
  return t.startedAt ? Math.max(0, now - t.startedAt) / 60000 : 0;
}
export const isLongSession = (t: Task, now = Date.now()) => sessionMinutes(t, now) > LONG_SESSION_MIN;
export const elapsed = (t: Task, now = Date.now()) => t.actual + sessionMinutes(t, now);
