import { sum } from '../lib/format';
import type { AppState, Task } from '../store/types';
import { freeTime, freeUsed } from './plan';
export { freeTime, freeUsed };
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
  const real = (t: Task) => (t.actual >= 1 ? t.actual : (t.assumed ?? 0));
  /** Real minus planned time, or null with no plan, or only an assumed time: nothing real to compare. */
  const diffOf = (t: Task) => { const e = t.guess ?? t.estimate; return e && t.actual >= 1 ? t.actual - e : null; };
  // A task inside a block (a meeting inside Work) is part of the block's time, not extra:
  // it goes in the block's category, and the block's own line shows only the rest, so it is counted once.
  const inside = new Map<string, number>();
  for (const t of s.tasks) if (t.parentId && inRange(t)) inside.set(t.parentId, (inside.get(t.parentId) ?? 0) + real(t));
  // If what's inside was said to take longer than the block itself, each gets its share of the block's time: the day counted no more.
  const share = new Map<string, number>();
  for (const [id, m] of inside) {
    const b = s.tasks.find(x => x.id === id);
    if (b && inRange(b) && real(b) >= 1 && m > real(b)) share.set(id, real(b) / m);
  }
  /** Under a minute isn't shown, except as a share of a very short block. */
  const tooShort = (t: Task, minutes: number) => minutes < 1 && !(minutes > 0 && share.has(t.parentId ?? ''));
  const spent = (t: Task) => real(t) * (t.parentId ? share.get(t.parentId) ?? 1 : 1);
  for (const t of s.tasks) {
    if (!inRange(t)) continue;
    // A task that left a block when it was ticked off: what it had inside is already part of the block's time.
    const minutes = t.block ? Math.max(0, spent(t) - (inside.get(t.id) ?? 0)) : Math.max(0, spent(t) - (t.inBlock ?? 0));
    const block = t.parentId ? s.tasks.find(x => x.id === t.parentId) : undefined;
    const diff = diffOf(t);
    // The summary compares a block as a whole, even if what's inside filled it completely. What's inside is then
    // part of it already; it's compared on its own only when the block itself can't be.
    if (diff != null && (minutes >= 1 || t.block) && !(block && inRange(block) && diffOf(block) != null)) {
      overall = addBalance(overall, diff); estimated = (estimated ?? 0) + (t.guess ?? t.estimate)!;
    }
    if (tooShort(t, minutes)) continue;
    const cat = block ? categorize(block.title, s.groups, !!block.goalId) : categorize(t.title, s.groups, !!t.goalId);
    const c = cats.get(cat.id) ?? { ...cat, custom: cat.id.startsWith('own:'), minutes: 0, count: 0, balance: null, tasks: [] };
    // A block with tasks inside lists just those (Work › Meeting), not itself again (Work › Work).
    if (!(t.block && inside.has(t.id))) {
      let line = c.tasks.find(x => groupKey(x.label) === groupKey(t.title));
      if (!line) c.tasks.push(line = { label: t.title.trim(), minutes: 0, count: 0, balance: null });
      line.minutes += minutes; line.count++; line.balance = addBalance(line.balance, diff);
      const goal = t.goalId ? s.goals.find(x => x.id === t.goalId) : undefined;
      if (goal) line.goalEmoji = goal.emoji;
    }
    c.minutes += minutes; c.count++; c.balance = addBalance(c.balance, diff);
    cats.set(cat.id, c);
  }
  // Orca mode: the other thing (a podcast while showering) gets the same time in its own activity,
  // so you see it there; the overall total leaves it out, since that time is already counted.
  let alongside = 0;
  for (const t of s.tasks) {
    if (!inRange(t) || !t.orca || !t.alsoCat) continue;
    const minutes = spent(t);
    if (tooShort(t, minutes)) continue;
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

