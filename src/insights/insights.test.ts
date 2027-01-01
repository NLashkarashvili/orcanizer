import { describe, expect, it, vi } from 'vitest';
import { daysAgo, today } from '../lib/dates';
import { emptyState } from '../store/state';
import type { AppState, Sample, Task } from '../store/types';
import { budget, DEFAULT_BUDGET, layout } from './plan';
import { estimate } from './estimate';
import { DEFAULT_MULT, DEFAULT_TASK, multiplier, predict, similarity, words } from './predict';
import { weekReview } from './week';

const sample = (title: string, guess: number | null, actual: number): Sample => ({ id: title + actual, title, guess, actual });
const task = (title: string, guess: number | null, extra: Partial<Task> = {}): Task => ({
  id: title, title, guess, ts: 0, created: today(), done: false, actual: 0, startedAt: null, starDate: null, ...extra,
});

describe('predict', () => {
  it('starts with a default estimate when nothing is known', () => {
    expect(predict([], 'Anything', null)).toEqual({ min: DEFAULT_TASK, why: { kind: 'first' } });
  });

  it('adds a buffer to a guess until there is history', () => {
    expect(predict([], 'Write report', 40)).toEqual({ min: 60, why: { kind: 'guess', mult: null } });
  });

  it('learns how much longer things take than guessed', () => {
    const history = [sample('a', 30, 60), sample('b', 20, 40), sample('c', 10, 20)];
    expect(multiplier(history)).toBe(2);
    expect(predict(history, 'Something new', 30).min).toBe(60);
  });

  it('caps the multiplier between 1 and 3', () => {
    expect(multiplier([sample('a', 10, 100), sample('b', 10, 100), sample('c', 10, 100)])).toBe(3);
    expect(multiplier([sample('a', 100, 10), sample('b', 100, 10), sample('c', 100, 10)])).toBe(1);
    expect(multiplier([])).toBe(DEFAULT_MULT);
  });

  it('prefers similar past tasks', () => {
    const history = [sample('Write ML report', 30, 90), sample('Write ML report draft', 30, 100), sample('Call mom', 10, 15)];
    const p = predict(history, 'Write the ML report', null);
    expect(p.why).toEqual({ kind: 'similar', n: 2, withGuess: false });
    expect(p.min).toBe(100);
  });

  it('compares words, ignoring case and filler', () => {
    expect(similarity(words('Write the ML report'), words('write report'))).toBeGreaterThan(0.5);
    expect(similarity(words('Call mom'), words('Write report'))).toBe(0);
  });
});

describe('budget and layout', () => {
  it('keeps tasks inside a block out of the list and its time', () => {
    const t = (id: string, extra: Partial<Task> = {}): Task => ({ id, title: id, guess: 60, ts: 1, created: today(), done: false, actual: 0, startedAt: null, starDate: null, ...extra });
    const s: AppState = { ...emptyState(), profile: { name: 'N' }, startDate: today(),
      tasks: [t('Work', { block: true, fixed: true, guess: 300 }), t('Meeting', { parentId: 'Work' })] };
    const L = layout(s);
    expect(L.open.map(x => x.id)).toEqual(['Work']);
    expect(L.kids.Work.map(x => x.id)).toEqual(['Meeting']);
    expect(L.toGo).toBe(300);   // the meeting is part of Work's 5h
  });

  it('counts every open thing, chores too, in what is still to go', () => {
    const t = (title: string, guess: number): Task => ({ id: title, title, guess, ts: 1, created: today(), done: false, actual: 0, startedAt: null, starDate: null });
    const s: AppState = { ...emptyState(), profile: { name: 'N' }, startDate: today(), tasks: [t('Cleaning', 45), t('Cooking', 70)] };
    expect(layout(s).toGo).toBe(s.tasks.reduce((a, x) => a + estimate([], x).min, 0));   // the same ~times the cards show
  });

  it('uses a default day until three past days are tracked', () => {
    expect(budget({ days: {} })).toEqual({ b: DEFAULT_BUDGET, learned: false });
  });

  it('learns the day size from past tracked work', () => {
    const days = Object.fromEntries([1, 2, 3].map(i => [daysAgo(i), { added: 1, done: 1, worked: 120, star: false }]));
    expect(budget({ days })).toEqual({ b: 120, learned: true });
  });

  it('lets a real pace make the day smaller, but never take the rest you chose', () => {
    const days = (worked: number) => Object.fromEntries(['2026-11-10', '2026-11-11', '2026-11-12'].map(k => [k, { added: 1, done: 1, worked, star: false }]));
    const on = (worked: number, restShare?: number) => budget({ days: days(worked), profile: { name: 'N', day: { routines: [], restShare } } }, '2026-11-16');
    expect(on(200)).toEqual({ b: 200, learned: true });             // a lighter pace: a smaller day
    expect(on(480)).toEqual({ b: 480, learned: true });             // exactly what Your Days leaves
    expect(on(590)).toEqual({ b: 480, learned: false });            // overworked days don't grow it
    expect(on(550, 0.7)).toEqual({ b: 240, learned: false });       // more rest chosen: it stays
  });

  it("starts from what fills the weekdays: less room on a full-time workday, more at the weekend", async () => {
    const life = await import('./life');
    const lifeRoom = (shape: Parameters<typeof life.lifeRoom>[0], day: string) => life.lifeRoom(shape && { chores: 90, ...shape }, day);
    const mon = '2026-11-16', sat = '2026-11-21';
    // here with 1h30 kept for chores: own time = 16h − 2h30 everyday − 1h30 chores − work/study − travel − regular things;
    // the list gets ~60% of it, rest & fun ~40% (at least 1h)
    const fulltime = { kind: 'fulltime' as const, hours: 480, commute: 60, inList: false };
    expect(lifeRoom({ work: fulltime, routines: [] }, mon)).toBe(105);                          // 3h own time → 1h45
    expect(lifeRoom({ work: { ...fulltime, commute: 0 }, routines: [] }, mon)).toBe(150);       // from home → 2h30
    expect(lifeRoom({ work: { ...fulltime, commute: 0, inList: true }, routines: [] }, mon)).toBe(150);   // old "plan work here" answers add nothing: work lives in its own block
    expect(lifeRoom({ work: { ...fulltime, double: true }, routines: [] }, mon)).toBe(lifeRoom({ work: fulltime, routines: [] }, mon));   // Orca mode moved to tasks: the old switch adds nothing
    expect(lifeRoom({ routines: [], restShare: 0.2 }, mon)).toBe(570);                          // dragged to more list: 80% of 12h
    expect(lifeRoom({ routines: [], restShare: 0.7 }, mon)).toBe(210);                          // more rest & fun: 30% of 12h
    expect(lifeRoom({ work: { kind: 'parttime', hours: 240, commute: 30, inList: false },
      study: { kind: 'uni', hours: 240, travel: 60 }, routines: [] }, mon)).toBe(90);
    expect(lifeRoom({ routines: [] }, mon)).toBe(435);                                          // open days: 12h own time → 7h15
    expect(lifeRoom({ routines: [{ id: 'g', name: 'Gym', emoji: '🏋️', minutes: 60, perWeek: 3 }] }, mon)).toBe(420);
    expect(lifeRoom({ work: fulltime, routines: [] }, sat)).toBe(435);
    expect(lifeRoom(undefined, mon)).toBe(DEFAULT_BUDGET);
  });

  it('lets chores use their own allowance, so they never push the list below the line', () => {
    const s: AppState = { ...emptyState(), profile: { name: 'N', day: { work: { kind: 'fulltime', hours: 480, commute: 60, inList: false }, routines: [], chores: 90 } }, tasks: [
      task('Write chapter', 60, { ts: 1 }), task('Laundry', 30, { ts: 2 }), task('Groceries', 30, { ts: 3 }),
    ] };
    // a full-time weekday has 1h45 for the list; the chapter (90m predicted) fits, and both chores (45m each) use the 1h30 allowance
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-16T10:00'));   // a Monday
    const { above, below, planned } = layout(s);
    vi.useRealTimers();
    expect(above.map(t => t.id)).toEqual(['Write chapter', 'Laundry', 'Groceries']);
    expect(below).toEqual([]);
    expect(planned).toBe(90);
  });

  it('puts what does not fit below the line, in the order things were added (no starring any more)', () => {
    const s: AppState = { ...emptyState(), tasks: [
      task('a', 60, { ts: 1 }), task('b', 60, { ts: 2 }), task('c', 60, { ts: 3 }), task('old star', 60, { ts: 4, starDate: today() }),
    ] };
    // default budget 240m, each task predicted at 60 × 1.5 = 90m
    const { above, below } = layout(s);
    expect(above.map(t => t.id)).toEqual(['a', 'b']);
    expect(below.map(t => t.id)).toEqual(['c', 'old star']);   // an old star is just a task now
  });

  it('shows a work block at its own time, above the line, without filling the list', () => {
    const s: AppState = { ...emptyState(), tasks: [task('Work', 300, { ts: 1, fixed: true }), task('a', 60, { ts: 2 })] };
    const { above, below, planned } = layout(s);
    expect(above.map(t => t.id)).toEqual(['Work', 'a']);
    expect(below).toHaveLength(0);
    expect(planned).toBe(90);   // only your list: 60 × 1.5
  });

  it('keeps a started task above the line until it is ticked off, even after running long', () => {
    const s: AppState = { ...emptyState(), days: { [today()]: { added: 2, done: 0, worked: 177, star: false } }, tasks: [
      task('work', 10, { ts: 1, actual: 177 }), task('read', 60, { ts: 2 }),
    ] };
    const { above, below } = layout(s);
    expect(above.map(t => t.id)).toEqual(['work']);
    expect(below.map(t => t.id)).toEqual(['read']);
  });
});

describe('weekReview', () => {
  it('summarises the last seven completed days', () => {
    const s = emptyState();
    for (let i = 1; i <= 7; i++) s.days[daysAgo(i)] = { added: 5, done: 2, worked: 60, star: i <= 3, mood: i === 2 ? 5 : 3 };
    s.days[today()] = { added: 9, done: 9, worked: 0, star: true };   // today is not part of the review
    const r = weekReview(s);
    expect(r.done).toBe(14);
    expect(r.sweet).toBe(2);
    expect(r.stars).toBe(3);
    expect(r.bestDays).toEqual([daysAgo(2)]);
    expect(r.bestMood).toBe(5);
    expect(r.tips[0]).toEqual({ kind: 'happyAmount', n: 2 });
  });

  it('keeps every day that ties for the best feeling', () => {
    const s = emptyState();
    [5, 3, 5, 4].forEach((mood, i) => { s.days[daysAgo(i + 1)] = { added: 1, done: 1, worked: 0, star: false, mood }; });
    expect(weekReview(s).bestDays).toEqual([daysAgo(3), daysAgo(1)]);
  });

  it('names no best day when nothing felt good', () => {
    const s = emptyState();
    [3, 2, 3].forEach((mood, i) => { s.days[daysAgo(i + 1)] = { added: 1, done: 1, worked: 0, star: false, mood }; });
    expect(weekReview(s).bestDays).toEqual([]);
  });
});

describe('Orca mode: the other thing', () => {
  it('shows a podcast-while-showering under Growing too, but counts the time once', async () => {
    const { timeBreakdown } = await import('./breakdown');
    const s = emptyState();
    s.tasks = [task('Shower', 20, { done: true, doneDate: today(), actual: 30, orca: true, alsoCat: 'growing' })];
    const b = timeBreakdown(s, today(), today());
    expect(b.items.find(i => i.id === 'growing')?.minutes).toBe(30);
    expect(b.items.find(i => i.id === 'selfcare')?.minutes).toBe(30);
    expect(b.total).toBe(30);
    const line = b.items.find(i => i.id === 'growing')!.tasks[0];
    expect(line).toMatchObject({ label: 'Shower', alongside: true });   // shown as "🐋 Alongside Shower"
  });
});

describe('meals & getting ready', () => {
  it('takes your own time for them: less leaves more for plans and for rest', async () => {
    const { lifeDay } = await import('./life');
    const usual = lifeDay({ routines: [] }, false), quick = lifeDay({ routines: [], everyday: 60 }, false);
    expect(usual.everyday).toBe(150);
    expect(quick.everyday).toBe(60);
    expect(quick.list).toBeGreaterThan(usual.list);
    expect(quick.rest).toBeGreaterThan(usual.rest);
    expect(quick.list + quick.rest - usual.list - usual.rest).toBe(90);
  });
});

describe('very full days', () => {
  it('never hold more than 16 hours, and keep an hour of rest whenever it fits', async () => {
    const { lifeDay } = await import('./life');
    const day = (hours: number, commute: number, everyday: number, chores = 0) => lifeDay({ work: { kind: 'fulltime', hours, commute, inList: false }, routines: [], everyday, chores }, false);
    expect(day(480, 60, 292).rest).toBeGreaterThanOrEqual(60);
    expect(day(720, 90, 150, 120)).toMatchObject({ list: 30, rest: 0, everyday: 0 });
    for (let h = 60; h <= 720; h += 60) for (let c = 0; c <= 240; c += 30) for (let m = 30; m <= 300; m += 7) for (const ch of [0, 30, 120]) {
      const d = day(h, c, m, ch), all = d.work + d.travel + d.everyday + d.chores + d.list + d.rest;
      if (h + c + ch <= 960 && all > 960) throw new Error(`${h} ${c} ${m} ${ch}: ${all} minutes`);
      if (960 - h - c - m - ch >= 120 && (d.rest < 60 || d.list < 60)) throw new Error(`${h} ${c} ${m} ${ch}: rest ${d.rest}, plans ${d.list}`);
    }
  });
});

describe('chores: your choice', () => {
  it('keeps no time for chores unless you choose to; what you keep comes out of your own time', async () => {
    const { lifeDay } = await import('./life');
    const usual = lifeDay({ routines: [] }, false), kept = lifeDay({ routines: [], chores: 90 }, false);
    expect(usual.chores).toBe(0);
    expect(kept.chores).toBe(90);
    expect(usual.list + usual.rest - kept.list - kept.rest).toBe(90);
  });

  it('keeps the share of rest you chose, to the nearest 15 minutes, and the day adds up to 16 hours', async () => {
    const { lifeDay } = await import('./life');
    const work = { kind: 'fulltime' as const, hours: 480, commute: 60, inList: false };
    const gym = { id: 'g', name: 'Gym', emoji: '', minutes: 60, perWeek: 3 };
    for (const restShare of [0.2, 0.4, 0.7]) {
      const d = lifeDay({ work, routines: [gym], restShare }, false);
      expect(d.routines).toBe(30);                                   // 26 minutes a day on average
      expect(d.list + d.rest).toBe(240);
      expect(Math.abs(d.rest - 240 * restShare)).toBeLessThanOrEqual(12);
      expect(d.work + d.travel + d.routines + d.everyday + d.list + d.rest).toBe(960);
    }
  });

  it('counts finished chores as plans, also ones noted back when time was kept for them', () => {
    const days = { [today()]: { added: 1, done: 1, worked: 100, chores: 40, star: false } };
    const s = (chores?: number) => ({ ...emptyState(), startDate: today(), days, profile: { name: 'N', day: { routines: [], chores } } }) as AppState;
    expect(layout(s()).planned).toBe(100);
    expect(layout(s(90)).planned).toBe(60);
  });

  it('counts open chores in the month too, unless they have time of their own', async () => {
    const { monthBudget } = await import('./month');
    const s = (chores?: number) => ({ ...emptyState(), startDate: today(), tasks: [task('Laundry', 30)], profile: { name: 'N', day: { routines: [], chores } } }) as AppState;
    expect(monthBudget(s()).planned).toBe(45);   // 30 × 1.5
    expect(monthBudget(s(90)).planned).toBe(0);
  });

  it('counts in the month only what needs time of its own, and chores only past the time kept for them', async () => {
    const { monthBudget } = await import('./month');
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-30T10:00') });   // the last day of the month
    try {
      const s = (tasks: Task[], chores?: number) => ({ ...emptyState(), startDate: today(), tasks, profile: { name: 'N', day: { routines: [], chores } } }) as AppState;
      expect(monthBudget(s([task('Cleaning', 60, { fixed: true }), task('Laundry', 30, { orca: true })])).planned).toBe(0);
      expect(monthBudget(s([task('Cleaning', 60)], 30)).planned).toBe(60);   // 90 expected, 30 of it kept for chores
    } finally { vi.useRealTimers(); }
  });

  it('moving a task to Home makes it a chore; moving it out makes it a plan', async () => {
    const { isChoreFor } = await import('./categories');
    expect(isChoreFor('Cooking')).toBe(true);
    expect(isChoreFor('Cooking', { cooking: 'Hobbies & making' })).toBe(false);
    expect(isChoreFor('Gift shopping')).toBe(false);
    expect(isChoreFor('Gift shopping', { 'gift shopping': 'Home' })).toBe(true);
  });

  it('with chores off, a chore goes on your list instead of its own allowance', () => {
    const s = { ...emptyState(), profile: { name: 'N', day: { routines: [], chores: 0 } }, startDate: today() } as AppState;
    s.tasks = [task('Laundry', 30)];
    const l = layout(s);
    expect(l.above.length + l.below.length).toBe(1);
    expect(l.planned).toBeGreaterThan(0);   // counted against your plans
  });
});
