import { sum } from '../lib/format';
import type { AppState } from '../store/types';

export interface BreakdownItem {
  label: string;
  minutes: number;
  count: number;
  goalEmoji?: string;
  /** Set when this row is one of the user's groups. */
  group?: boolean;
  /** The task titles in this row (one, or several for a group). */
  titles: string[];
  /** Real minus estimated time, for the tasks that had an estimate and a real time (positive = took longer). */
  balance: number | null;
}
export interface Breakdown { items: BreakdownItem[]; otherMinutes: number; total: number; balance: number | null; groupNames: string[] }

/** How a task title is matched to a group: the same title, ignoring case and spaces at the ends. */
export const groupKey = (title: string) => title.trim().toLowerCase();

/**
 * Where the time went: finished tasks between two days (inclusive), grouped by title
 * (so a repeating "Gym" adds up), largest first, with how each compared to its estimate.
 * Tasks the user put into a group (a project, an area of life) add up under the group's name.
 * The estimate is the user's own guess when they gave one, otherwise Orca's.
 * A learned model could later suggest groups.
 */
export function timeBreakdown(s: AppState, from: string, to: string, limit = 5): Breakdown {
  const groups = new Map<string, BreakdownItem>();
  let overall: number | null = null;
  for (const t of s.tasks) {
    if (!t.done || !t.doneDate || t.doneDate < from || t.doneDate > to) continue;
    const minutes = t.actual >= 1 ? t.actual : (t.assumed ?? 0);
    if (minutes < 1) continue;
    const own = groupKey(t.title), groupName = s.groups?.[own];
    const key = groupName ? `group:${groupName.toLowerCase()}` : own;
    const g = groups.get(key) ?? { label: groupName ?? t.title.trim(), minutes: 0, count: 0, balance: null, titles: [], group: !!groupName };
    if (!g.titles.some(x => groupKey(x) === own)) g.titles.push(t.title.trim());
    g.minutes += minutes;
    g.count++;
    const estimate = t.guess ?? t.estimate;
    if (estimate && t.actual >= 1) {   // an assumed time has nothing real to compare
      const diff = t.actual - estimate;
      g.balance = (g.balance ?? 0) + diff;
      overall = (overall ?? 0) + diff;
    }
    const goal = t.goalId ? s.goals.find(x => x.id === t.goalId) : undefined;
    if (goal && !g.group) g.goalEmoji = goal.emoji;
    groups.set(key, g);
  }
  const all = [...groups.values()].sort((a, b) => b.minutes - a.minutes);
  const items = all.slice(0, limit);
  const groupNames = [...new Set(Object.values(s.groups ?? {}))].sort((a, b) => a.localeCompare(b));
  return { items, otherMinutes: sum(all.slice(limit), g => g.minutes), total: sum(all, g => g.minutes), balance: overall, groupNames };
}
