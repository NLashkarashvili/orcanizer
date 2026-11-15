import { describe, expect, it } from 'vitest';
import { daysAgo, nextOccurrence, today } from '../lib/dates';
import { emptyState } from '../store/state';
import type { AppState, Task } from '../store/types';
import { monthBudget } from './month';
import { layout } from './plan';
import { partOfDay, partsOfDay, peakOf } from './week';

const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id, title: id, guess: 60, ts: 0, created: today(), done: false, actual: 0, startedAt: null, starDate: null, ...extra,
});

describe('parts of the day', () => {
  it('splits the day into morning, afternoon, evening and night', () => {
    expect([5, 11, 12, 16, 17, 21, 22, 2].map(partOfDay))
      .toEqual(['morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening', 'night', 'night']);
  });

  it('counts and finds the strongest part once there are 3 finished things', () => {
    expect(partsOfDay([9, 10, 14, 23])).toEqual({ morning: 2, afternoon: 1, evening: 0, night: 1 });
    expect(peakOf([9, 10, 14])).toBe('morning');
    expect(peakOf([9, 10])).toBeNull();
  });
});

describe('repeating tasks', () => {
  it('finds the next day for each kind of repeat', () => {
    expect(nextOccurrence('daily', '2026-11-13')).toBe('2026-11-14');      // Friday → Saturday
    expect(nextOccurrence('weekdays', '2026-11-13')).toBe('2026-11-16');   // Friday → Monday
    expect(nextOccurrence('weekly', '2026-11-13')).toBe('2026-11-20');
    expect(nextOccurrence('daily', '2026-12-31')).toBe('2027-01-01');
  });

  it('keeps a future occurrence out of today until its day', () => {
    const s: AppState = { ...emptyState(), tasks: [task('now'), task('later', { showFrom: '2999-01-01' })] };
    expect(layout(s).open.map(t => t.id)).toEqual(['now']);
  });
});

describe('month time budget', () => {
  it('adds up used, planned and free time for the month', () => {
    const s = emptyState();
    const now = new Date();
    // three past days with 120m of tracked work set the daily budget to 120m
    for (let i = 1; i <= 3; i++) s.days[daysAgo(i)] = { added: 1, done: 1, worked: 120, star: i === 1 };
    s.tasks = [task('open')];   // 60m guess × 1.5 default = 90m planned
    const b = monthBudget(s, now);
    const thisMonth = [1, 2, 3].filter(i => daysAgo(i).slice(0, 7) === today().slice(0, 7)).length;
    expect(b.used).toBe(120 * thisMonth);
    expect(b.planned).toBe(90);
    const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
    expect(b.daysLeft).toBe(daysLeft);
    expect(b.left).toBe(120 * daysLeft);              // nothing worked today yet
    expect(b.unplanned).toBe(b.left - b.planned);
  });
});

describe('where your time went', () => {
  it('adds up repeated tasks and compares real time with the estimate', async () => {
    const { timeBreakdown } = await import('./breakdown');
    const s = emptyState();
    const done = (id: string, title: string, guess: number | null, actual: number, estimate?: number) =>
      task(id, { title, guess, actual, estimate, done: true, doneDate: today() });
    s.tasks = [done('a', 'Gym', 60, 70), done('b', 'gym ', 60, 50), done('c', 'Emails', null, 40, 30)];
    const b = timeBreakdown(s, today(), today());
    expect(b.items.map(i => [i.label, i.minutes, i.count, i.balance])).toEqual([['Gym', 120, 2, 0], ['Emails', 40, 1, 10]]);
    expect(b.balance).toBe(10);
  });

  it("adds up the user's own groups under the group's name, with their extra time", async () => {
    const { timeBreakdown } = await import('./breakdown');
    const s = emptyState();
    const done = (id: string, title: string, guess: number, actual: number) =>
      task(id, { title, guess, actual, done: true, doneDate: today() });
    s.tasks = [done('a', 'Write chapter', 60, 90), done('b', 'Read sources', 30, 40), done('c', 'Emails', 20, 20)];
    s.groups = { 'write chapter': 'Thesis', 'read sources': 'Thesis' };
    const b = timeBreakdown(s, today(), today());
    expect(b.items.map(i => [i.label, i.minutes, i.count, i.balance, !!i.group])).toEqual([['Thesis', 130, 2, 40, true], ['Emails', 20, 1, 0, false]]);
    expect(b.items[0].titles).toEqual(['Write chapter', 'Read sources']);
    expect(b.groupNames).toEqual(['Thesis']);
  });
});

