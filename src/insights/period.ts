import { sum } from '../lib/format';
import type { AppState } from '../store/types';
import { partsOfDay, workedHours } from './week';

/** A time frame to look back on, like a bank statement: from and to are day keys (YYYY-MM-DD), both included. */
export interface Period { from: string; to: string }

export const yearPeriod = (year: number): Period => ({ from: `${year}-01-01`, to: `${year}-12-31` });
export function monthPeriod(year: number, month: number): Period {   // month 0–11
  const last = new Date(year, month + 1, 0).getDate();
  const m = String(month + 1).padStart(2, '0');
  return { from: `${year}-${m}-01`, to: `${year}-${m}-${String(last).padStart(2, '0')}` };
}

/** What happened in a time frame: things finished, focused time, starred days, goal steps, when things got done, and month by month. */
export function periodStats(s: AppState, p: Period) {
  const inRange = (k?: string) => !!k && k >= p.from && k <= p.to;
  const days = Object.entries(s.days).filter(([k]) => inRange(k));
  const done = s.tasks.filter(t => t.done && inRange(t.doneDate));
  const year = +p.to.slice(0, 4);   // the year the range ends in, matching the chart's title
  const months = Array.from({ length: 12 }, (_, m) => {
    const key = `${year}-${String(m + 1).padStart(2, '0')}`;
    const md = Object.entries(s.days).filter(([k]) => k.startsWith(key));
    return { month: m, worked: sum(md, ([, v]) => v.worked), finished: sum(md, ([, v]) => v.done) };
  });
  return {
    finished: sum(days, ([, v]) => v.done),
    worked: sum(days, ([, v]) => v.worked),
    starred: days.filter(([, v]) => v.star).length,
    goalSteps: done.filter(t => t.goalId).length,
    parts: partsOfDay(workedHours(done)),
    months,
  };
}
