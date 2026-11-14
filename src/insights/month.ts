import { today } from '../lib/dates';
import { sum } from '../lib/format';
import { elapsed, isVisible } from '../store/state';
import type { AppState } from '../store/types';
import { engine } from './engine';
import { budget } from './plan';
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
  finished: number;
  crowned: number;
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
  const daily = budget(s.days, todayKey).b;

  const used = sum(days, ([, v]) => v.worked);
  const open = s.tasks.filter(t => !t.done && isVisible(t));
  const planned = sum(open, t => Math.max(0, engine.predict(s.samples, t.title, t.guess).min - elapsed(t)));
  // The room still left: today's budget minus what's already been worked today, plus every remaining day in full.
  const workedToday = s.days[todayKey]?.worked ?? 0;
  const rest = daily * (daysLeft - 1) + Math.max(0, daily - workedToday);
  const doneThisMonth = s.tasks.filter(t => t.done && t.doneDate?.startsWith(prefix));

  return {
    label: now.toLocaleDateString(undefined, { month: 'long' }),
    used, left: rest, planned, unplanned: rest - planned, daysLeft,
    finished: sum(days, ([, v]) => v.done),
    crowned: days.filter(([, v]) => v.star).length,
    goalSteps: doneThisMonth.filter(t => t.goalId).length,
    mult: multiplier(s.samples),
    guessN: s.samples.filter(x => x.guess).length,
  };
}
