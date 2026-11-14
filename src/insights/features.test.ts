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
    expect(b.free).toBe(b.capacity - b.used - b.planned);
    expect(b.capacity).toBe(b.used + 120 * daysLeft);
  });
});

describe('the pod', () => {
  it('has one orca per calendar week of the month and knows which week we are in', () => {
    const b = monthBudget(emptyState(), new Date(2026, 10, 14), '2026-11-14');   // November 2026 starts on a Sunday
    expect(b.weeks).toBe(6);
    expect(b.currentWeek).toBe(2);
    const feb = monthBudget(emptyState(), new Date(2027, 1, 1), '2027-02-01');   // February 2027 starts on a Monday
    expect(feb.weeks).toBe(4);
    expect(feb.currentWeek).toBe(0);
  });
});

