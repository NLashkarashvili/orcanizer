import { dateKey, today } from '../lib/dates';
import { clamp, sum } from '../lib/format';
import { coveredByBlock, elapsed, isBlockTitle, isVisible, peekDay } from '../store/state';
import type { AppState, DayStats, Sample, Task } from '../store/types';
import { estimate } from './estimate';
import { choresOf, isWeekend, lifeRoom, shapeOf, UNKNOWN_ROOM } from './life';
import { isChoreFor } from './categories';

export const DEFAULT_BUDGET = UNKNOWN_ROOM;   // minutes for your list per day, for someone who skipped the life question

/** Whether time is kept for chores each day. If not (the default), they're planned like anything else. */
export const choresKept = (s: { profile?: AppState['profile'] }) => choresOf(shapeOf(s.profile)) > 0;
/** Minutes spent on the list itself. Chores are part of it, unless they have time of their own (`kept`). */
export const listWorked = (v: DayStats, kept: boolean) => Math.max(0, v.worked - (kept ? v.chores ?? 0 : 0) - (v.fixed ?? 0));

/**
 * How much room a day has for your list. Orca's first guess comes from what fills your weekdays;
 * once a few days are tracked it switches to your real pace, weekdays and weekends learned separately.
 * The pace can make a day's room smaller, never bigger than Your Days leaves: the rest you chose stays yours.
 */
export function budget(s: Pick<AppState, 'days'> & { profile?: AppState['profile'] }, dayKey = today()) {
  const kept = choresKept(s);
  const past = Object.entries(s.days)
    .filter(([d, v]) => d < today() && d < dayKey && d >= (s.profile?.lifeSince ?? '') && listWorked(v, kept) >= 15)
    .sort(([a], [b]) => (a < b ? -1 : 1));
  const same = past.filter(([d]) => isWeekend(d) === isWeekend(dayKey)).slice(-10);
  const shape = shapeOf(s.profile);
  const pick = same.length >= 3 ? same : past.length >= 3 && !shape ? past.slice(-14) : null;
  if (!pick) return { b: lifeRoom(shape, dayKey), learned: false };
  const pace = clamp(sum(pick, ([, v]) => listWorked(v, kept)) / pick.length, 60, 600);
  const most = shape ? lifeRoom(shape, dayKey) : Infinity;
  return pace <= most ? { b: pace, learned: true } : { b: most, learned: false };
}

/** Started (timer running, or paused with time on it) and not ticked off yet. */
export const started = (t: Task) => !t.done && (!!t.startedAt || t.actual > 0);

export const remaining = (t: Task, samples: Sample[], now = Date.now()) =>
  Math.max(5, estimate(samples, t).min - elapsed(t, now));

/**
 * Split open tasks into what fits today and what doesn't, like a spending forecast for time.
 * The starred task always fits; after the first task that doesn't fit, the rest go below the line.
 */
export function layout(s: AppState, now = Date.now()) {
  const all = s.tasks.filter(t => !t.done && isVisible(t)).sort((a, b) => a.ts - b.ts);
  // Tasks inside an open block are shown in it, and their time is part of the block's.
  const blocks = new Set(all.filter(t => t.block).map(t => t.id));
  const inside = (t: Task) => !!t.parentId && blocks.has(t.parentId);
  const open = all.filter(t => !inside(t));
  const kids: Record<string, Task[]> = {};
  for (const t of all) if (inside(t)) (kids[t.parentId!] ??= []).push(t);
  const day = peekDay(s);
  const worked = listWorked(day, choresKept(s));
  const room = budget(s).b - worked;
  // Chores use their own allowance first, if you keep one, so a bit of laundry never pushes your list below the line.
  let choreRoom = Math.max(0, choresOf(shapeOf(s.profile)) - (day.chores ?? 0));
  const above: Task[] = [], below: Task[] = [];
  let used = 0, spilled = false;
  for (const t of open) {
    const r = remaining(t, s.samples, now);
    if (t.fixed || t.orca) { above.push(t); continue; }   // your job or a regular thing: its time is already set aside; Orca mode rides along
    if (coveredByBlock(s, t)) { above.push(t); continue; }   // left over from today's Work: Work's time covers it
    if (isChoreFor(t.title, s.groups) && r <= choreRoom) { above.push(t); choreRoom -= r; continue; }
    // A task you've started stays in play until you tick it off, however long it has taken.
    if (started(t) || (!spilled && used + r <= room)) { above.push(t); used += r; }
    else { spilled = true; below.push(t); }
  }
  /** Planned for the list today: done so far plus what's still open (chores within their allowance left out). */
  const planned = worked + used + sum(below, t => remaining(t, s.samples, now));
  /** The plain picture for people: everything still open, whatever kind it is. */
  const toGo = sum(open.filter(t => !t.orca), t => remaining(t, s.samples, now));
  return { open, above, below, kids, planned, toGo, room: budget(s).b };
}

/**
 * The tank in Your Orca: the time Orca kept for your plans and chores (work, routines and meals are
 * set aside already), what's been done of it, and what's still planned for it. So it only runs low
 * when your plans really don't fit, never because of your job or the gym.
 */
export function tankFor(s: AppState, from: string, to = today(), now = Date.now()) {
  const room = freeTime(s, from, to), done = freeUsed(s, from, to);   // the same measure as "Where your time went"
  const toGo = sum(layout(s, now).open.filter(t => !t.fixed && !t.orca && !coveredByBlock(s, t)), t => remaining(t, s.samples, now));
  return { room, done, toGo };
}

/** Free time from one day to another (inclusive): each day's room for the list, plus the chores allowance.
 *  Days before the person started using the app don't count. */
export function freeTime(s: AppState, from: string, to: string): number {
  if (s.startDate && s.startDate > from) from = s.startDate;
  if (to > today()) to = today();   // days that haven't happened yet have no free time to count
  let room = 0;
  for (let d = new Date(`${from}T12:00`), k = from; k <= to; d.setDate(d.getDate() + 1), k = dateKey(d)) {
    room += budget(s, k).b + choresOf(shapeOf(s.profile));
  }
  return room;
}

/** The work and study hours Your Days sets aside on a day (weekdays only). */
function setHours(s: AppState, key: string): number {
  const shape = isWeekend(key) ? undefined : shapeOf(s.profile);
  return (shape?.work?.hours ?? 0) + (shape?.study?.hours ?? 0);
}

/**
 * Time for plans used across the days: plans and chores, plus whatever a regular thing (a shower,
 * the gym, work) took beyond its usual time. Only that extra: the usual time is set aside already.
 */
export function freeUsed(s: AppState, from: string, to: string): number {
  if (s.startDate && s.startDate > from) from = s.startDate;
  let used = 0;
  for (let d = new Date(`${from}T12:00`), k = from; k <= to; d.setDate(d.getDate() + 1), k = dateKey(d)) {
    const v = s.days[k];
    if (v) used += Math.max(0, v.worked - (v.fixed ?? 0));
  }
  /** Work or study on a day: minutes spent, and the plan for them. */
  const jobs = new Map<string, { spent: number; plan: number }>();
  for (const t of s.tasks) {
    if (!t.done || !t.fixed || t.parentId || !t.doneDate || t.doneDate < from || t.doneDate > to) continue;
    // Only against a real usual time (a routine's, a guess), never Orca's default; and only time the day counted.
    if (isBlockTitle(t.title) && setHours(s, t.doneDate) > 0 && t.actual >= 1) {
      const j = jobs.get(t.doneDate) ?? { spent: 0, plan: 0 };
      j.spent += t.actual - (t.uncounted ?? 0); j.plan += t.guess ?? 0;
      jobs.set(t.doneDate, j);
      continue;
    }
    if (t.guess && t.actual >= 1) used += Math.max(0, t.actual - (t.uncounted ?? 0) - t.guess);
  }
  // A day of work only uses the time for plans past the hours Your Days sets aside for it, however short it was planned.
  for (const [k, j] of jobs) used += Math.max(0, j.spent - Math.max(j.plan, setHours(s, k)));
  return Math.round(used);
}
