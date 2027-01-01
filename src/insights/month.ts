import { estimate } from './estimate';
import { today } from '../lib/dates';
import { sum } from '../lib/format';
import { coveredByBlock, elapsed } from '../store/state';
import type { AppState } from '../store/types';
import { budget, choresKept, layout, listWorked } from './plan';
import { choresOf, isWeekend, shapeOf } from './life';
import { isChoreFor } from './categories';

/** The first day from `from` (inclusive) that matches, e.g. the next weekday. */
function nextDay(from: string, match: (key: string) => boolean): string {
  for (let i = 0; i < 7; i++) {
    const k = dateKey(new Date(new Date(`${from}T12:00`).getTime() + i * 864e5));
    if (match(k)) return k;
  }
  return from;
}
import { dateKey } from '../lib/dates';
import { multiplier } from './predict';

/**
 * The month's time like a bank balance:
 * `left` is the balance (focused time the rest of the month can still hold; doing things uses it up),
 * `planned` is like upcoming bills (what open tasks will probably take),
 * `unplanned` is what's left after those (negative means more is planned than fits).
 */
export interface MonthBudget {
  /** e.g. "November" */
  label: string;
  /** Focused minutes already worked this month. */
  used: number;
  /** Focused minutes the rest of the month can still hold (today's remainder plus the remaining days). */
  left: number;
  /** Predicted minutes for everything still open. */
  planned: number;
  /** left − planned. */
  unplanned: number;
  daysLeft: number;
  /** Room for the list on a usual weekday and weekend day. */
  weekday: number;
  weekend: number;
  /** Today's room for the list, and whether the weekday room is learned from real days (or Orca's first guess). */
  perDay: number;
  learned: boolean;
  finished: number;
  starred: number;
  goalSteps: number;
  mult: number;
  guessN: number;
}

export function monthBudget(s: AppState, now = new Date(), todayKey = today()): MonthBudget {
  const y = now.getFullYear(), m = now.getMonth();
  const prefix = todayKey.slice(0, 7);
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const daysLeft = daysInMonth - now.getDate() + 1;   // today included
  const days = Object.entries(s.days).filter(([d]) => d.startsWith(prefix));
  const daily = budget(s, todayKey);

  const weekday = budget(s, nextDay(todayKey, k => !isWeekend(k)));
  const kept = choresKept(s);
  const used = sum(days, ([, v]) => listWorked(v, kept));
  // Only what needs time of its own: regular things, Orca mode and what's inside a block are covered already.
  const open = layout(s).open.filter(t => !t.fixed && !t.orca && !coveredByBlock(s, t));
  const left = (chore: boolean) => sum(open.filter(t => (kept && isChoreFor(t.title, s.groups)) === chore), t => Math.max(0, estimate(s.samples, t).min - elapsed(t)));
  // Chores use the time kept for them through the rest of the month first; only what's over counts against the list.
  const choreRoom = Math.max(0, choresOf(shapeOf(s.profile)) * daysLeft - (s.days[todayKey]?.chores ?? 0));
  const planned = left(false) + Math.max(0, left(true) - choreRoom);
  // The room still left: today's room minus what's already been done today, plus every remaining day in full
  // (weekdays and weekends can have different room).
  const workedToday = s.days[todayKey] ? listWorked(s.days[todayKey], kept) : 0;
  const later = Array.from({ length: daysLeft - 1 }, (_, i) => budget(s, dateKey(new Date(y, m, now.getDate() + 1 + i, 12))).b);
  const rest = sum(later, x => x) + Math.max(0, daily.b - workedToday);
  const doneThisMonth = s.tasks.filter(t => t.done && t.doneDate?.startsWith(prefix));

  return {
    label: now.toLocaleDateString(undefined, { month: 'long' }),
    perDay: daily.b, learned: weekday.learned,
    weekday: weekday.b,
    weekend: budget(s, nextDay(todayKey, isWeekend)).b,
    used, left: rest, planned, unplanned: rest - planned, daysLeft,
    finished: sum(days, ([, v]) => v.done),
    starred: days.filter(([, v]) => v.star).length,
    goalSteps: doneThisMonth.filter(t => t.goalId).length,
    mult: multiplier(s.samples),
    guessN: s.samples.filter(x => x.guess).length,
  };
}
