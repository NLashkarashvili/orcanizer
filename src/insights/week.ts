import { daysAgo, today } from '../lib/dates';
import { sum } from '../lib/format';
import type { AppState, Task } from '../store/types';
import { multiplier } from './predict';

export type PartOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
export const PARTS: PartOfDay[] = ['morning', 'afternoon', 'evening', 'night'];

/** 5–12 morning, 12–17 afternoon, 17–22 evening, otherwise night. */
export function partOfDay(hour: number): PartOfDay {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
}

/** The part of the day with the most finished tasks, once there are at least 3. */
export function peakOf(hours: number[]): PartOfDay | null {
  if (hours.length < 3) return null;
  const parts = partsOfDay(hours);
  return PARTS.reduce((a, b) => (parts[b] > parts[a] ? b : a));
}

/** The hours things were really worked on (from timers); ticking something off late doesn't count as doing it then. */
export const workedHours = (tasks: Task[]) => tasks.map(t => t.workedHour).filter((h): h is number => h != null);

/** For showing a day: when each thing was worked on if that's known, else when it was ticked off.
 *  Only for the picture: what Orca learns about your best hours still comes from workedHours. */
export const doneHours = (tasks: Task[]) => tasks.map(t => t.workedHour ?? t.doneHour).filter((h): h is number => h != null);

/** How many finished tasks fall in each part of the day. */
export function partsOfDay(hours: number[]): Record<PartOfDay, number> {
  const parts: Record<PartOfDay, number> = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  for (const h of hours) parts[partOfDay(h)]++;
  return parts;
}

/** Suggestions for next week; turned into words in copy/. */
export type Tip =
  | { kind: 'happyAmount'; n: number }
  | { kind: 'longList'; added: number; done: number; sweet: number }
  | { kind: 'multiplier'; mult: number }
  | { kind: 'peak'; peak: PartOfDay }
  | { kind: 'balanced' };

export interface WeekReview {
  done: number;
  added: number;
  sweet: number;
  stars: number;
  mult: number;
  /** Number of finished tasks that had a guess; the multiplier is only shown when this is meaningful. */
  guessN: number;
  peak: PartOfDay | null;
  /** Finished tasks per part of the day. */
  parts: Record<PartOfDay, number>;
  /** All days that share the best feeling (4 or 5), so ties are kept. */
  bestDays: string[];
  bestMood: number | null;
  goalMoves: number;
  tips: Tip[];
}

/** Summarise the last 7 completed days. */
/** A week's review: the days from `weekStart` up to (not including) `todayKey`. By default the last 7 days. */
export function weekReview(s: AppState, todayKey = today(), weekStart = daysAgo(7, new Date(`${todayKey}T12:00`))): WeekReview {
  const week = Object.entries(s.days).filter(([d]) => d < todayKey && d >= weekStart).sort(([a], [b]) => (a < b ? -1 : 1));   // the last 7 calendar days, like the chart
  const from = week.length ? week[0][0] : todayKey;
  const done = sum(week, ([, v]) => v.done), added = sum(week, ([, v]) => v.added);
  const active = week.filter(([, v]) => v.done || v.added).length || 1;
  const sweet = Math.max(1, Math.round(done / active));
  const stars = week.filter(([, v]) => v.star).length;
  const mult = multiplier(s.samples);
  const guessN = s.samples.filter(x => x.guess).length;

  const felt = week.filter(([, v]) => v.mood);
  const topMood = Math.max(0, ...felt.map(([, v]) => v.mood ?? 0));
  const bestDays = topMood >= 4 ? felt.filter(([, v]) => v.mood === topMood).map(([d]) => d) : [];
  const best = felt.filter(([, v]) => (v.mood ?? 0) >= 4);
  const happyDone = felt.length >= 3 && best.length ? Math.max(1, Math.round(sum(best, ([, v]) => v.done) / best.length)) : null;

  const inWeek = s.tasks.filter(t => t.done && t.doneDate && t.doneDate >= from && t.doneDate < todayKey);
  const hours = workedHours(inWeek);
  const parts = partsOfDay(hours);
  const peak = peakOf(hours);
  const goalMoves = inWeek.filter(t => t.goalId).length;

  const tips: Tip[] = [];
  if (happyDone) tips.push({ kind: 'happyAmount', n: happyDone });
  if (added > done * 1.4) tips.push({ kind: 'longList', added, done, sweet });
  if (guessN >= 3 && mult >= 1.3) tips.push({ kind: 'multiplier', mult });
  if (peak) tips.push({ kind: 'peak', peak });
  if (!tips.length) tips.push({ kind: 'balanced' });

  return { done, added, sweet, stars, mult, guessN, peak, parts, bestDays, bestMood: bestDays.length ? topMood : null, goalMoves, tips: tips.slice(0, 3) };
}
