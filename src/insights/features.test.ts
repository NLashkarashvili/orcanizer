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
  const done = (id: string, title: string, guess: number | null, actual: number, estimate?: number) =>
    task(id, { title, guess, actual, estimate, done: true, doneDate: today() });

  it('sorts tasks into categories like a money app, adding up repeats and extra time', async () => {
    const { timeBreakdown } = await import('./breakdown');
    const s = emptyState();
    s.tasks = [done('a', 'Gym', 60, 70), done('b', 'gym ', 60, 50), done('c', 'Reply to emails', null, 40, 30),
      done('d', 'Pay bills', 20, 30), done('e', 'Laundry', 30, 30), done('f', 'Mystery thing', 10, 10)];
    const b = timeBreakdown(s, today(), today());
    expect(b.items.map(i => [i.name, i.minutes, i.count, i.balance])).toEqual([
      ['Body', 120, 2, 0], ['Life admin', 70, 2, 20], ['Home', 30, 1, 0], ['Other', 10, 1, 0]]);
    expect(b.items[0].tasks.map(t => [t.label, t.count])).toEqual([['Gym', 2]]);
    expect(b.balance).toBe(20);
    expect(b.estimated).toBe(210);                      // the estimates behind that balance: 60 + 60 + 30 + 20 + 30 + 10
    expect(b.room).toBeGreaterThan(90);                 // a day's free time: room for the list plus chores
    expect(timeBreakdown(s, daysAgo(6), today()).room).toBeGreaterThan(b.room * 5);   // a week holds seven days of it
  });

  it("counts a block's plan once: a meeting inside Work is already in Work's time and plan", async () => {
    const { timeBreakdown } = await import('./breakdown');
    const s = emptyState();
    s.tasks = [{ ...done('w', 'Work', 480, 500), block: true }, { ...done('m', 'Meeting', 60, 90), parentId: 'w' }];
    const b = timeBreakdown(s, today(), today());
    expect([b.total, b.estimated, b.balance]).toEqual([500, 480, 20]);       // planned 8h, took 20m longer: it adds up
    // the meeting filled the whole block: the block's plan still counts, once
    s.tasks = [{ ...done('w', 'Work', 60, 90), block: true }, { ...done('m', 'Meeting', 60, 90), parentId: 'w' }];
    const full = timeBreakdown(s, today(), today());
    expect([full.total, full.estimated, full.balance]).toEqual([90, 60, 30]);
    // the block's real time isn't known (its question was skipped): the meeting's own comparison is the one to show
    s.tasks = [{ ...done('w', 'Work', 480, 0), assumed: 480, block: true }, { ...done('m', 'Meeting', 60, 90), parentId: 'w' }];
    const skipped = timeBreakdown(s, today(), today());
    expect([skipped.total, skipped.estimated, skipped.balance]).toEqual([480, 60, 30]);
  });

  it('knows self-care and love, and treats goal tasks as side projects', async () => {
    const { categorize, categoryByName } = await import('./categories');
    expect(categorize('Evening bath').name).toBe('Self-care');
    expect(categorize('Lunch').name).toBe('Self-care');   // meals are an everyday thing, not Other
    expect(categorize('Book dinner with a client').name).toBe('Work');
    expect(categoryByName('Hobbies & side projects').id).toBe('hobbies');   // its old name still finds it
    expect(categorize('Call grandma').name).toBe('Love & people');
    expect(categorize('Storyboard scene 2', {}, true).name).toBe('Hobbies & making');
    expect(categorize('Storyboard scene 2').name).toBe('Other');
  });

  it("puts a task in the user's chosen category, built-in or their own", async () => {
    const { timeBreakdown } = await import('./breakdown');
    const s = emptyState();
    s.tasks = [done('a', 'Write chapter', 60, 90), done('b', 'Read sources', 30, 40), done('c', 'Reply to emails', 20, 20)];
    s.groups = { 'write chapter': 'Thesis', 'read sources': 'Thesis', 'reply to emails': 'work' };
    const b = timeBreakdown(s, today(), today());
    expect(b.items.map(i => [i.name, i.emoji, i.custom, i.minutes, i.balance])).toEqual([
      ['Thesis', '🗂️', true, 130, 40], ['Work', '💼', false, 20, 0]]);
    expect(b.choices.at(-1)?.name).toBe('Thesis');
  });
});


describe('how long did it take', () => {
  it('slides from 5 minutes to 12 hours, finer for short tasks', async () => {
    const { TIME_STOPS } = await import('../components/Sheets');
    expect(TIME_STOPS[0]).toBe(5);
    expect(TIME_STOPS.at(-1)).toBe(720);      // the longest work day Your Days allows
    expect(TIME_STOPS).toContain(55);        // 5-minute steps under an hour
    expect(TIME_STOPS).toContain(165);       // 15-minute steps up to 3 hours
    expect(TIME_STOPS).toContain(270);       // half hours after that
    expect([...TIME_STOPS].sort((a, b) => a - b)).toEqual(TIME_STOPS);
  });
});
