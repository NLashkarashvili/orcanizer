import { copy } from '../copy/en';
import { isWeekend, shapeOf } from '../insights/life';
import { today } from '../lib/dates';
import { isBlockTitle } from '../store/state';
import type { AppState } from '../store/types';

export type Group = 'work' | 'regular' | 'everyday' | 'chores' | 'hobbies' | 'again';
export interface Idea { title: string; emoji?: string; minutes: number; fixed: boolean; group?: Group; block?: boolean }
/** How many ideas a category ever shows, so the list stays short. */
export const PER_GROUP = 4;

/**
 * What Orca can suggest in the add bar: your job on workdays, your regular things, everyday chores,
 * and things you've done before. Anything already in today is left out. Nothing is ever added for you.
 */
export function ideasFor(state: AppState): Idea[] {
  const c = copy.suggest;
  const shape = shapeOf(state.profile);
  const taken = new Set(state.tasks.filter(t => !t.done || t.doneDate === today()).map(t => t.title.trim().toLowerCase()));
  const past = new Map<string, Idea>();
  for (const s of [...state.samples].reverse()) {
    const k = s.title.trim().toLowerCase();
    // Work or Study you've done before is your block, so it sits under Work, not "Done before".
    if (!past.has(k)) past.set(k, isBlockTitle(k)
      ? { title: s.title.trim(), minutes: Math.round(s.actual), fixed: true, group: 'work', block: true }
      : { title: s.title.trim(), minutes: Math.round(s.actual), fixed: false, group: 'again' });
  }
  const all: Idea[] = [
    ...(shape?.work && !isWeekend(today()) ? [{ title: c.workTitle, emoji: '💼', minutes: Math.min(300, shape.work.hours), fixed: true, group: 'work' as const, block: true }] : []),
    ...[...past.values()].filter(i => i.block),
    ...c.workIdeas.map(([emoji, title, minutes]) => ({ title, emoji, minutes, fixed: false, group: 'work' as const })),
    ...(shape?.routines ?? []).map(r => ({ title: r.name, emoji: r.emoji === '⭐' ? undefined : r.emoji, minutes: r.minutes, fixed: true, group: 'regular' as const })),
    ...c.everydayIdeas.map(([emoji, title, minutes]) => ({ title, emoji, minutes, fixed: true, group: 'everyday' as const })),
    ...c.choreIdeas.map(([emoji, title, minutes]) => ({ title, emoji, minutes, fixed: false, group: 'chores' as const })),
    ...c.hobbyIdeas.map(([emoji, title, minutes]) => ({ title, emoji, minutes, fixed: false, group: 'hobbies' as const })),
    ...[...past.values()].filter(i => !i.block),
  ];
  const seen = new Set<string>();
  return all.filter(i => { const k = i.title.toLowerCase(); if (taken.has(k) || seen.has(k)) return false; seen.add(k); return true; });
}

/** The few ideas to show for what's typed so far: the best matches, or a handful to start from. */
export function matchIdeas(ideas: Idea[], typed: string, max = 5): Idea[] {
  const q = typed.trim().toLowerCase();
  if (!q) return ideas.slice(0, max);
  const starts = ideas.filter(i => i.title.toLowerCase().startsWith(q));
  const inside = ideas.filter(i => !i.title.toLowerCase().startsWith(q) && i.title.toLowerCase().includes(q));
  return [...starts, ...inside].filter(i => i.title.toLowerCase() !== q).slice(0, max);
}

/** The categories that have something to offer right now, in a steady order. */
export const groupsOf = (ideas: Idea[]): Group[] =>
  (['work', 'regular', 'everyday', 'chores', 'hobbies', 'again'] as Group[]).filter(g => ideas.some(i => i.group === g));
