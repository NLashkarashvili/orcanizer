import { today } from '../lib/dates';
import { clamp, sum } from '../lib/format';
import { elapsed, isStar, isVisible, peekDay } from '../store/state';
import type { AppState, DayStats, Sample, Task } from '../store/types';
import { engine } from './engine';

export const DEFAULT_BUDGET = 240;   // minutes of real work per day, until there is enough history

/** How much real work fits in a day, from the average tracked work of recent past days. */
export function budget(days: Record<string, DayStats>, todayKey = today()) {
  const past = Object.entries(days)
    .filter(([d, v]) => d < todayKey && v.worked >= 15)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .slice(-14);
  if (past.length < 3) return { b: DEFAULT_BUDGET, learned: false };
  return { b: clamp(sum(past, ([, v]) => v.worked) / past.length, 60, 600), learned: true };
}

export const remaining = (t: Task, samples: Sample[], now = Date.now()) =>
  Math.max(5, engine.predict(samples, t.title, t.guess).min - elapsed(t, now));

/**
 * Split open tasks into what fits today and what doesn't, like a spending forecast for time.
 * The crowned task always fits; after the first task that doesn't fit, the rest go below the line.
 */
export function layout(s: AppState, now = Date.now()) {
  const open = s.tasks.filter(t => !t.done && isVisible(t)).sort((a, b) => Number(isStar(b)) - Number(isStar(a)) || a.ts - b.ts);
  const room = budget(s.days).b - peekDay(s).worked;
  const above: Task[] = [], below: Task[] = [];
  let used = 0, spilled = false;
  for (const t of open) {
    const r = remaining(t, s.samples, now);
    if (isStar(t) || (!spilled && used + r <= room)) { above.push(t); used += r; }
    else { spilled = true; below.push(t); }
  }
  return { open, above, below };
}
