import { sum } from '../lib/format';
import type { AppState } from '../store/types';

export interface BreakdownItem { label: string; minutes: number; count: number; goalEmoji?: string }
export interface Breakdown { items: BreakdownItem[]; otherMinutes: number; total: number }

/**
 * Where the time went: finished tasks between two days (inclusive), grouped by title
 * (so a repeating "Gym" adds up), largest first. A learned model could later group
 * these into categories instead of exact titles.
 */
export function timeBreakdown(s: AppState, from: string, to: string, limit = 5): Breakdown {
  const groups = new Map<string, BreakdownItem>();
  for (const t of s.tasks) {
    if (!t.done || !t.doneDate || t.doneDate < from || t.doneDate > to || t.actual < 1) continue;
    const key = t.title.trim().toLowerCase();
    const g = groups.get(key) ?? { label: t.title.trim(), minutes: 0, count: 0 };
    g.minutes += t.actual;
    g.count++;
    const goal = t.goalId ? s.goals.find(x => x.id === t.goalId) : undefined;
    if (goal) g.goalEmoji = goal.emoji;
    groups.set(key, g);
  }
  const all = [...groups.values()].sort((a, b) => b.minutes - a.minutes);
  const items = all.slice(0, limit);
  return { items, otherMinutes: sum(all.slice(limit), g => g.minutes), total: sum(all, g => g.minutes) };
}
