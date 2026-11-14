import { today } from '../lib/dates';
import { sum } from '../lib/format';
import { elapsed, isVisible } from '../store/state';
import type { AppState } from '../store/types';
import { engine } from './engine';
import { budget } from './plan';
import { multiplier } from './predict';

/**
 * A time budget for the month, the way a money app shows spending:
 * how much focused time the month holds, how much is used, how much is planned, and what's free.
 */
export interface MonthBudget {
  /** e.g. "November" */
  label: string;
  /** Focused minutes the whole month holds (daily budget × days in month). */
  capacity: number;
  /** Focused minutes already worked this month. */
  used: number;
  /** Predicted minutes for everything still open. */
  planned: number;
  /** capacity − used − planned (negative means more is planned than the month holds). */
  free: number;
  daysLeft: number;
  /** Calendar weeks touching this month, and which one we're in (Monday-first). */
  weeks: number;
  currentWeek: number;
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
  const capacity = used + daily * daysLeft;   // what's been used, plus what the remaining days can hold
  const doneThisMonth = s.tasks.filter(t => t.done && t.doneDate?.startsWith(prefix));

  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const weeks = Math.ceil((lead + daysInMonth) / 7);
  const currentWeek = Math.floor((lead + now.getDate() - 1) / 7);

  return {
    label: now.toLocaleDateString(undefined, { month: 'long' }),
    capacity, used, planned, free: capacity - used - planned, daysLeft, weeks, currentWeek,
    finished: sum(days, ([, v]) => v.done),
    crowned: days.filter(([, v]) => v.star).length,
    goalSteps: doneThisMonth.filter(t => t.goalId).length,
    mult: multiplier(s.samples),
    guessN: s.samples.filter(x => x.guess).length,
  };
}
