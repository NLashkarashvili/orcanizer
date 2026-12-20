import type { AppState, Task } from '../store/types';
import { timeBreakdown } from './breakdown';
import { categorize } from './categories';
import { partsOfDay, workedHours, type PartOfDay } from './week';

/** What Orca the analyst can say about a stretch of days (optionally one activity). Rules on the device, nothing sent anywhere. */
export type Finding =
  | { kind: 'top'; id: string; emoji: string; name: string; minutes: number }
  | { kind: 'over'; id: string; emoji: string; name: string; minutes: number }
  | { kind: 'mult'; mult: number }
  | { kind: 'avg'; minutes: number }
  | { kind: 'peak'; peak: PartOfDay }
  | { kind: 'weekday'; day: string };

/** The activity a finished task counts under (a task inside a block counts under the block's). */
export function categoryOf(s: AppState, t: Task) {
  const block = t.parentId ? s.tasks.find(x => x.id === t.parentId) : undefined;
  return block ? categorize(block.title, s.groups, !!block.goalId) : categorize(t.title, s.groups, !!t.goalId);
}

export function findings(s: AppState, from: string, to: string, activity: string | null): Finding[] {
  const done = s.tasks.filter(t => t.done && t.doneDate && t.doneDate >= from && t.doneDate <= to && (!activity || categoryOf(s, t).id === activity));
  if (!done.length) return [];
  const out: Finding[] = [];
  const b = timeBreakdown(s, from, to);
  if (!activity && b.items[0]) out.push({ kind: 'top', id: b.items[0].id, emoji: b.items[0].emoji, name: b.items[0].name, minutes: b.items[0].minutes });
  const guessed = done.filter(t => t.guess && t.actual >= 1);
  if (guessed.length >= 3) {
    const mult = guessed.reduce((a, t) => a + t.actual, 0) / guessed.reduce((a, t) => a + t.guess!, 0);
    if (mult > 1.15 || mult < 0.85) out.push({ kind: 'mult', mult });
  }
  const over = b.items.filter(c => (!activity || c.id === activity) && (c.balance ?? 0) > 15).sort((x, y) => (y.balance ?? 0) - (x.balance ?? 0))[0];
  if (over) out.push({ kind: 'over', id: over.id, emoji: over.emoji, name: over.name, minutes: Math.round(over.balance!) });
  if (activity) {
    const timed = done.filter(t => t.actual >= 1);
    if (timed.length >= 2) out.push({ kind: 'avg', minutes: Math.round(timed.reduce((a, t) => a + t.actual, 0) / timed.length) });
  }
  const hours = workedHours(done);
  if (hours.length >= 3) {
    const parts = partsOfDay(hours);
    const peak = (Object.keys(parts) as PartOfDay[]).sort((x, y) => parts[y] - parts[x])[0];
    out.push({ kind: 'peak', peak });
  }
  const byDay = new Map<string, number>();
  for (const t of done) {
    const d = new Date(`${t.doneDate}T12:00`).toLocaleDateString(undefined, { weekday: 'long' });
    byDay.set(d, (byDay.get(d) ?? 0) + Math.max(t.actual, 0));
  }
  if (byDay.size >= 3) out.push({ kind: 'weekday', day: [...byDay.entries()].sort((x, y) => y[1] - x[1])[0][0] });
  return out.slice(0, 4);
}
