import { addDays, daysBetween, mondayOf, today } from '../lib/dates';
import type { AppState, DayStats, Task } from './types';
import { seedDemo } from './demo';

import { DEMO_KEY, REAL_KEY, TANK_KEY } from './keys';
import { copy } from '../copy/en';

/** index.html?demo shows a sample finished week in separate storage. */
export const DEMO = typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo');
/** The end-of-week show (Orca's popup and the "Orcanizing…" animation) is resting for now; ?weekshow brings it back. */
export const WEEK_SHOW_ON = typeof location !== 'undefined' && new URLSearchParams(location.search).has('weekshow');
/** Goals is resting while we rethink it: hidden everywhere, data kept. `?goals` shows it while working on it. */
export const GOALS_ON = typeof location !== 'undefined' && new URLSearchParams(location.search).has('goals');
/** Where this copy of the app keeps its data (the demo has its own place). */
export const KEY = DEMO ? DEMO_KEY : REAL_KEY;

export function emptyState(): AppState {
  return { profile: null, startDate: null, tasks: [], days: {}, weeks: {}, goals: [], samples: [], focusOpen: false, revealSeen: false };
}

export function load(): AppState {
  if (DEMO) return seedDemo();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return mondayWeeks(orcaBack(withBlocks({ ...emptyState(), ...(saved ?? {}) })));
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

/** Orca-mode time used to be left out of the day entirely (a shower in Orca mode went missing).
 *  Put finished Orca-mode tasks' time back on their day, once. */
function orcaBack(s: AppState): AppState {
  if (s.orcaCounted) return s;
  for (const t of s.tasks) {
    if (!t.orca || !t.done || !t.doneDate || t.parentId) continue;
    const m = t.actual >= 1 ? t.actual : (t.assumed ?? 0);
    const d = (s.days[t.doneDate] ??= { ...EMPTY_DAY });
    d.worked += m;
    if (t.fixed) d.fixed = (d.fixed ?? 0) + m;
  }
  s.orcaCounted = true;
  return s;
}

/** Saved before blocks existed: an open Work (or Study) from the suggestions becomes a block,
 *  and open work tasks from the suggestions (a meeting, emails) move into it. */
function withBlocks(s: AppState): AppState {
  const block = s.tasks.find(t => !t.done && t.fixed && isBlockTitle(t.title));
  if (!block || block.block) return s;
  block.block = true;
  const work = new Set(copy.suggest.workIdeas.map(([, title]) => title.toLowerCase()));
  for (const t of s.tasks) if (!t.done && !t.parentId && t !== block && work.has(t.title.trim().toLowerCase())) t.parentId = block.id;
  return s;
}

/** Reset: erase what Orcanizer keeps on this device (your data, the demo week, which has your name in it, and screen-only memory).
 *  Returns false if the device's storage refused, so the person can be told instead of it looking done. Only Orcanizer's own entries. */
export function forgetStored(): boolean {
  let ok = true;
  try {
    localStorage.removeItem(REAL_KEY); localStorage.removeItem(DEMO_KEY);
    ok = localStorage.getItem(REAL_KEY) === null && localStorage.getItem(DEMO_KEY) === null;
  } catch { ok = false; }
  try { sessionStorage.removeItem(TANK_KEY); } catch { /* screen-only memory: gone when the app closes anyway */ }
  return ok;
}

export function save(s: AppState) {
  try {
    const json = JSON.stringify(s);
    // Unchanged: don't write, so another open tab isn't told to reload for nothing (and two tabs never ping-pong).
    if (localStorage.getItem(KEY) !== json) localStorage.setItem(KEY, json);
  } catch { /* storage unavailable: keep working in memory */ }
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
/** The finished Monday–Sunday week Orca hasn't celebrated yet (its Monday), if any. Never the week you started in mid-way… unless it's over. */
export function weekToCelebrate(s: AppState, todayKey = today()): string | null {
  if (!s.startDate) return null;
  const last = addDays(mondayOf(todayKey), -7);
  if (s.startDate > addDays(last, 6)) return null;                     // started this week: nothing finished yet
  if (s.celebratedMonday && s.celebratedMonday >= last) return null;
  return last;
}
/** The very first week Orca celebrates gets its own words. */
export const firstWeek = (s: AppState) => !s.celebratedMonday && !s.revealSeen;

/** Weeks used to be 7-day blocks counted from the first day; now they run Monday to Sunday.
 *  Move week feelings to the Monday of each old block's last day, and don't celebrate a week twice. Once. */
function mondayWeeks(s: AppState): AppState {
  if (s.weeksByMonday) return s;
  if (s.startDate) {
    const weeks: AppState['weeks'] = {};
    for (const [k, v] of Object.entries(s.weeks ?? {})) weeks[/^\d+$/.test(k) ? mondayOf(addDays(s.startDate, 7 * Number(k) + 6)) : k] = v;
    s.weeks = weeks;
  }
  const last = addDays(mondayOf(today()), -7);
  if (!s.celebratedMonday && (s.celebratedWeek != null || s.revealSeen)) s.celebratedMonday = last;
  if (!s.orcanizedMonday && s.orcanizedWeek != null) s.orcanizedMonday = last;
  s.weeksByMonday = true;
  return s;
}
/** Goals are there from day one; the "goals are open" nudge waits until discovery week is over. */
export const goalsNudge = (s: AppState) => DEMO || !inDiscovery(s);
export const isStar = (t: Task) => t.starDate === today();
/** Tasks scheduled for a later day (the next occurrence of a repeat) stay hidden until then. */
export const isVisible = (t: Task, key = today()) => !t.showFrom || t.showFrom <= key;
/** The timer in front: a task inside a block if one runs, else whatever runs. */
export const running = (s: AppState) => s.tasks.find(t => t.startedAt && t.parentId && !t.orca) ?? s.tasks.find(t => t.startedAt && !t.orca) ?? s.tasks.find(t => t.startedAt);
/** Timers that starting `id` would stop: all but its own block (or, for a block, its own tasks). */
export function stoppedBy(s: AppState, id: string): Task[] {
  const t = s.tasks.find(x => x.id === id);
  if (t?.orca) return [];   // Orca mode runs alongside whatever is running, and nothing stops it
  return s.tasks.filter(x => x.startedAt && !x.orca && x.id !== id && x.id !== t?.parentId && x.parentId !== id);
}
/** The open block a task sits in, if any. */
export const blockOf = (s: AppState, t: Task) => (t.parentId ? s.tasks.find(x => x.id === t.parentId && x.block && !x.done) : undefined);
/** Today's open block for work, where work tasks go. */
export const workBlock = (s: AppState) => s.tasks.find(t => t.block && !t.done && isVisible(t));
/** Left over from a block (Work) ticked off on this day, with no time of its own since: that block's time already covers it. */
export const coveredByBlock = (s: AppState, t: Task, day = today()) => !!t.fromBlock && !t.parentId && !t.startedAt &&
  t.actual - (t.uncounted ?? 0) - (t.inBlock ?? 0) < 1 && s.tasks.some(b => b.id === t.fromBlock && b.done && b.doneDate === day);
/** Titles that make a block on their own. */
export const isBlockTitle = (title: string) => /^\s*(work|study|uni|school)\s*$/i.test(title);
/** A session longer than this might be a forgotten timer, so Orca asks before counting it (it never drops it). */
export const LONG_SESSION_MIN = 240;
/** Minutes in the running timer session (0 if none). Always the real time. */
export function sessionMinutes(t: Task, now = Date.now()) {
  return t.startedAt ? Math.max(0, now - t.startedAt) / 60000 : 0;
}
export const isLongSession = (t: Task, now = Date.now()) => sessionMinutes(t, now) > LONG_SESSION_MIN;
export const elapsed = (t: Task, now = Date.now()) => t.actual + sessionMinutes(t, now);
