import { sum } from '../lib/format';
import type { AppState, Task } from '../store/types';
import { dateKey, today } from '../lib/dates';
import { CHORES } from './life';
import { budget } from './plan';
import { categorize, categoryByName, CATEGORIES, groupKey, type Category } from './categories';

export { groupKey };

/** One task (all its repeats added up) inside a category. */
export interface TaskLine {
  label: string;
  /** Done alongside something else in Orca mode: shown here too, but the total counts it once. */
  alongside?: boolean;
  minutes: number;
  count: number;
  goalEmoji?: string;
  /** Real minus estimated time, for the tasks that had an estimate and a real time (positive = took longer). */
  balance: number | null;
}
/** A category row, like "Groceries" in a money app, with the tasks inside it. */
export interface BreakdownItem extends Category {
  /** The user's own category (not a built-in one). */
  custom: boolean;
  minutes: number;
  count: number;
  balance: number | null;
  tasks: TaskLine[];
}
export interface Breakdown {
  items: BreakdownItem[];
  total: number;
  balance: number | null;
  /** What the tasks that have a balance were estimated to take (the user's guess, else Orca's). */
  estimated: number | null;
  /** Free time across the days: each day's room for the list plus the chores allowance, like a month's income. */
  room: number;
  /** How much of that free time was used: plans and chores only (work, routines and meals have their own time set aside). */
  freeUsed: number;
  /** Every category a task can be moved to: the built-in ones, then the user's own. */
  choices: Category[];
}

const addBalance = (a: number | null, diff: number | null) => (diff == null ? a : (a ?? 0) + diff);

/**
 * Where the time went: finished tasks between two days (inclusive), sorted into categories
 * (Work, Admin, Health…), largest first. Each category lists its tasks, with repeats added up,
 * and how real time compared to the estimate (the user's own guess when they gave one, otherwise Orca's).
 */
export function timeBreakdown(s: AppState, from: string, to: string): Breakdown {
  const cats = new Map<string, BreakdownItem>();
  let overall: number | null = null, estimated: number | null = null;
  const inRange = (t: Task) => t.done && t.doneDate && t.doneDate >= from && t.doneDate <= to;
  const spent = (t: Task) => (t.actual >= 1 ? t.actual : (t.assumed ?? 0));
  // A task inside a block (a meeting inside Work) is part of the block's time, not extra:
  // it goes in the block's category, and the block's own line shows only the rest, so it is counted once.
  const inside = new Map<string, number>();
  for (const t of s.tasks) if (t.parentId && inRange(t)) inside.set(t.parentId, (inside.get(t.parentId) ?? 0) + spent(t));
  for (const t of s.tasks) {
    if (!inRange(t)) continue;
    const minutes = t.block ? Math.max(0, spent(t) - (inside.get(t.id) ?? 0)) : spent(t);
    if (minutes < 1) continue;
    const block = t.parentId ? s.tasks.find(x => x.id === t.parentId) : undefined;
    const cat = block ? categorize(block.title, s.groups, !!block.goalId) : categorize(t.title, s.groups, !!t.goalId);
    const c = cats.get(cat.id) ?? { ...cat, custom: cat.id.startsWith('own:'), minutes: 0, count: 0, balance: null, tasks: [] };
    const estimate = t.guess ?? t.estimate;
    const diff = estimate && t.actual >= 1 ? t.actual - estimate : null;   // an assumed time has nothing real to compare
    // A block with tasks inside lists just those (Work › Meeting), not itself again (Work › Work).
    if (!(t.block && inside.has(t.id))) {
      let line = c.tasks.find(x => groupKey(x.label) === groupKey(t.title));
      if (!line) c.tasks.push(line = { label: t.title.trim(), minutes: 0, count: 0, balance: null });
      line.minutes += minutes; line.count++; line.balance = addBalance(line.balance, diff);
      const goal = t.goalId ? s.goals.find(x => x.id === t.goalId) : undefined;
      if (goal) line.goalEmoji = goal.emoji;
    }
    c.minutes += minutes; c.count++; c.balance = addBalance(c.balance, diff);
    overall = addBalance(overall, diff);
    if (diff != null) estimated = (estimated ?? 0) + estimate!;
    cats.set(cat.id, c);
  }
  // Orca mode: the other thing (a podcast while showering) gets the same time in its own activity,
  // so you see it there; the overall total leaves it out, since that time is already counted.
  let alongside = 0;
  for (const t of s.tasks) {
    if (!inRange(t) || !t.orca || !t.alsoCat) continue;
    const minutes = spent(t);
    if (minutes < 1) continue;
    const cat = categoryByName(t.alsoCat);
    const c = cats.get(cat.id) ?? { ...cat, custom: cat.id.startsWith('own:'), minutes: 0, count: 0, balance: null, tasks: [] };
    const label = t.title.trim();   // shown as "during Shower": the other thing, not the shower itself
    let line = c.tasks.find(x => x.alongside && x.label === label);
    if (!line) c.tasks.push(line = { label, minutes: 0, count: 0, balance: null, alongside: true });
    line.minutes += minutes; line.count++;
    c.minutes += minutes; c.count++; alongside += minutes;
    cats.set(cat.id, c);
  }
  const items = [...cats.values()].sort((a, b) => b.minutes - a.minutes);
  items.forEach(c => c.tasks.sort((a, b) => b.minutes - a.minutes));
  const own = [...new Set(Object.values(s.groups ?? {}))].map(categoryByName).filter(c => c.id.startsWith('own:'));
  return { items, total: sum(items, c => c.minutes) - alongside, balance: overall, estimated, room: freeTime(s, from, to), freeUsed: freeUsed(s, from, to), choices: [...CATEGORIES, ...own] };
}

/** Free time from one day to another (inclusive): each day's room for the list, plus the chores allowance.
 *  Days before the person started using the app don't count. */
export function freeTime(s: AppState, from: string, to: string): number {
  if (s.startDate && s.startDate > from) from = s.startDate;
  if (to > today()) to = today();   // days that haven't happened yet have no free time to count
  let room = 0;
  for (let d = new Date(`${from}T12:00`), k = from; k <= to; d.setDate(d.getDate() + 1), k = dateKey(d)) {
    room += budget(s, k).b + CHORES;
  }
  return room;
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
  for (const t of s.tasks) {
    if (!t.done || !t.fixed || t.parentId || !t.doneDate || t.doneDate < from || t.doneDate > to) continue;
    const usual = t.guess ?? t.estimate;
    if (usual && t.actual >= 1) used += Math.max(0, t.actual - usual);
  }
  return Math.round(used);
}
