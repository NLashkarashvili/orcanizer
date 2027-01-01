import { afterEach, describe, expect, it, vi } from 'vitest';
import { timeBreakdown } from '../insights/breakdown';
import { estimate } from '../insights/estimate';
import { layout, tankFor } from '../insights/plan';
import { today } from '../lib/dates';
import { monthBudget } from '../insights/month';
import { makeActions } from './actions';
import { emptyState, fromBackup, LONG_SESSION_MIN } from './state';
import type { AppState } from './types';

function setup(extra: Partial<AppState> = {}) {
  const s: AppState = { ...emptyState(), profile: { name: 'Nila' }, startDate: today(), ...extra };
  const actions = makeActions(change => change(s));
  return { s, actions };
}

afterEach(() => vi.useRealTimers());

describe('finish and undo', () => {
  it('a timer left on overnight counts, and finishes, on the day it ran', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 8, 21, 0));
    const { s, actions } = setup();
    actions.addTask('Shower', 20);
    const t = s.tasks[0];
    actions.play(t.id);
    vi.setSystemTime(new Date(2026, 11, 9, 9, 0));   // the next morning
    actions.pause(t.id, 25);                          // "it really took 25m"
    actions.finish(t.id, null, undefined, '2026-12-08');
    expect(s.days['2026-12-08'].worked).toBe(25);
    expect(s.days['2026-12-09']?.worked ?? 0).toBe(0);
    expect(t.doneDate).toBe('2026-12-08');
    expect(s.days['2026-12-08'].done).toBe(1);
  });

  it('undo puts back exactly what the timer counted, not the time typed when ticking off', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3, 12, 0));
    const { s, actions } = setup();
    actions.addTask('Lunch', 45);
    const t = s.tasks[0];
    actions.play(t.id);
    vi.setSystemTime(new Date(2026, 11, 3, 12, 50));
    actions.pause(t.id);
    actions.finish(t.id, 65 - 50);   // "it took 1h 5m"
    expect(t.actual).toBe(65);
    expect(s.days[today()].worked).toBe(65);
    actions.undo(t.id);
    expect(t.actual).toBe(50);       // the timer's 50m, not the answer
    expect(s.days[today()].worked).toBe(50);
    actions.finish(t.id, 40 - 50);   // a shorter answer works too
    expect(t.actual).toBe(40);
    expect(s.days[today()].worked).toBe(40);
  });

  it('remembers when the work happened, not when it was ticked off', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3, 10, 0));
    const { s, actions } = setup();
    actions.addTask('Write report', 60);
    const id = s.tasks[0].id;
    actions.play(id);
    vi.setSystemTime(new Date(2026, 11, 3, 11, 0));
    actions.pause(id);
    vi.setSystemTime(new Date(2026, 11, 3, 23, 30));   // ticked off late at night
    actions.finish(id);
    expect(s.tasks[0].doneHour).toBe(23);
    expect(s.tasks[0].workedHour).toBe(10);   // the morning, when the timer ran
  });

  it('lets a new time block replace the old one after undo', () => {
    const { s, actions } = setup();
    actions.addTask('Read paper', 30);
    const id = s.tasks[0].id;
    actions.finish(id, 30, 19);
    actions.undo(id);
    expect(s.tasks[0].workedHour).toBeUndefined();
    actions.finish(id, 30, 9);
    expect(s.tasks[0].workedHour).toBe(9);
  });

  it('does not count a forgotten timer on a task that gets deleted', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3, 8, 0));
    const { s, actions } = setup();
    actions.addTask('Write report', 30);
    actions.play(s.tasks[0].id);
    vi.setSystemTime(new Date(2026, 11, 3, 20, 0));
    actions.removeTask(s.tasks[0].id);
    expect(s.days[today()]?.worked ?? 0).toBe(0);
  });

  it('only treats a plain shower or bath as self-care, not any title with a meal in it', () => {
    const { s, actions } = setup();
    actions.addTask('Book dinner with a client', 30);
    actions.addTask('Take a shower', 20);
    expect(s.tasks.map(t => !!t.fixed)).toEqual([false, true]);
  });

  it('learns from a finished task straight away (new samples array, fresh predictions)', () => {
    const { s, actions } = setup();
    actions.addTask('Write report', 30);
    const before = s.samples;
    actions.finish(s.tasks[0].id, 90);
    expect(s.samples).not.toBe(before);
  });

  it('keeps self-care like a shower out of the list room', () => {
    const { s, actions } = setup();
    actions.addTask('Shower', 20);
    expect(s.tasks[0].fixed).toBe(true);
    actions.logDone('Bath', 40);
    expect(s.days[today()].fixed).toBe(40);
  });

  it('logs something already done with the time it took', () => {
    const { s, actions } = setup();
    actions.logDone('Cooking', 50);
    const t = s.tasks[0];
    expect(t.done).toBe(true);
    expect(t.actual).toBe(50);
    expect(s.days[today()].worked).toBe(50);
    expect(s.days[today()].done).toBe(1);
    expect(s.samples.map(x => x.actual)).toEqual([50]);   // real time, so Orca learns from it
    expect(timeBreakdown(s, today(), today()).balance).toBeNull();   // no plan to compare with: not 'on time'
    actions.undo(t.id);
    expect(s.days[today()].worked).toBe(0);
  });

  it('never counts answered minutes twice', () => {
    const { s, actions } = setup();
    actions.addTask('Write report', 40);
    const id = s.tasks[0].id;
    actions.finish(id, 60);
    expect(s.days[today()].worked).toBe(60);
    actions.undo(id);
    expect(s.tasks[0].actual).toBe(0);
    expect(s.days[today()].worked).toBe(0);
    expect(s.samples).toHaveLength(0);
    actions.finish(id, 30);
    expect(s.tasks[0].actual).toBe(30);
    expect(s.days[today()].worked).toBe(30);
    expect(s.samples.map(x => x.actual)).toEqual([30]);
  });

  it('keeps real timer minutes on undo', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3, 10, 0));   // a fixed time, so the run never crosses midnight
    const { s, actions } = setup();
    actions.addTask('Deep work', null);
    const id = s.tasks[0].id;
    actions.play(id);
    vi.advanceTimersByTime(25 * 60000);
    actions.finish(id);
    actions.undo(id);
    expect(Math.round(s.tasks[0].actual)).toBe(25);
    expect(Math.round(s.days[today()].worked)).toBe(25);
  });

  it('undo reopens the goal step', () => {
    const { s, actions } = setup();
    actions.addGoal('Make a short film', '🎬');
    const g = s.goals[0];
    actions.addMilestone(g.id, 'Shoot first scene');
    actions.milestoneToToday(g.id, g.milestones[0].id);
    const id = s.tasks[0].id;
    actions.finish(id, 45);
    expect(g.milestones[0].done).toBe(true);
    actions.undo(id);
    expect(g.milestones[0].done).toBe(false);
    expect(s.days[today()].done).toBe(0);
  });
});

describe('goal steps', () => {
  it('keeps the time you had in mind, and brings it to today as your guess', () => {
    const { s, actions } = setup();
    actions.addGoal('Finish script', '🎯');
    const g = s.goals[0];
    actions.addMilestone(g.id, 'Edit one scene', 45);
    expect(s.goals[0].milestones[0].minutes).toBe(45);
    actions.milestoneToToday(g.id, s.goals[0].milestones[0].id);
    expect(s.tasks[0].guess).toBe(45);
  });
});

describe('fixed parts of the day', () => {
  it('a work block keeps its own time and does not use the list\'s room', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3, 8, 0));
    const { s, actions } = setup();
    actions.addTask('Work', 300, true);
    actions.addTask('Read paper', 60);
    const id = s.tasks[0].id;
    actions.play(id);
    vi.advanceTimersByTime(300 * 60000);
    actions.pause(id);
    const d = s.days[today()];
    expect(d.worked).toBe(300);
    expect(d.fixed).toBe(300);
    actions.finish(id);
    expect(s.samples).toHaveLength(0);   // a work block doesn't teach Orca about your list
  });
});

describe('long timer', () => {
  it('counts every minute of a long session', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3, 8, 0));   // a working day that doesn't cross midnight
    const { s, actions } = setup();
    actions.addTask('Work', 10);
    const id = s.tasks[0].id;
    actions.play(id);
    vi.advanceTimersByTime(177 * 60000);
    actions.pause(id);
    actions.play(id);
    vi.advanceTimersByTime((LONG_SESSION_MIN + 130) * 60000);   // 6h 10m in one go
    actions.pause(id);
    expect(Math.round(s.tasks[0].actual)).toBe(177 + 370);
    expect(Math.round(s.days[today()].worked)).toBe(547);
  });

  it('counts the corrected time when the timer was left running', () => {
    vi.useFakeTimers();
    const { s, actions } = setup();
    actions.addTask('Read paper', null);
    const id = s.tasks[0].id;
    const started = today();
    actions.play(id);
    vi.advanceTimersByTime(14 * 60 * 60000);   // forgotten overnight
    actions.pause(id, 90);
    expect(s.tasks[0].actual).toBe(90);
    expect(s.days[started].worked).toBe(90);   // on the day the timer started, whatever the clock says now
  });

  it('lets you fix the total time on a paused task', () => {
    const { s, actions } = setup();
    actions.addTask('Work', 10);
    const id = s.tasks[0].id;
    actions.setTime(id, 177);
    actions.setTime(id, 547);
    expect(s.tasks[0].actual).toBe(547);
    expect(s.days[today()].worked).toBe(547);
  });
});

describe('time zone', () => {
  it('is recorded at onboarding', () => {
    const s = emptyState();
    makeActions(change => change(s)).finishOnboarding('Nila');
    expect(s.profile?.timeZone).toBe('Europe/London');
  });
});

describe('repeating tasks', () => {
  it('creates the next occurrence on finish and removes it again on undo', () => {
    const { s, actions } = setup();
    actions.addTask('Stretch', 10);
    const id = s.tasks[0].id;
    actions.cycleRepeat(id);
    expect(s.tasks[0].repeat).toBe('daily');
    actions.finish(id, 10);
    expect(s.tasks).toHaveLength(2);
    expect(s.tasks[1]).toMatchObject({ title: 'Stretch', repeat: 'daily', done: false });
    expect(s.tasks[1].showFrom! > today()).toBe(true);
    actions.undo(id);
    expect(s.tasks).toHaveLength(1);
  });

  it('cycles off → daily → weekdays → weekly → off', () => {
    const { s, actions } = setup();
    actions.addTask('Walk', null);
    const id = s.tasks[0].id;
    const seen = [1, 2, 3, 4].map(() => { actions.cycleRepeat(id); return s.tasks[0].repeat; });
    expect(seen).toEqual(['daily', 'weekdays', 'weekly', null]);
  });
});

describe('feedback', () => {
  it('saves a reaction or text, and ignores empty notes', () => {
    const { s, actions } = setup();
    actions.addFeedback(null, '   ');
    expect(s.feedback ?? []).toHaveLength(0);
    actions.addFeedback('love', '');
    actions.addFeedback(null, '  More orca please  ');
    expect(s.feedback?.map(f => [f.reaction, f.text])).toEqual([['love', undefined], [undefined, 'More orca please']]);
  });
});

describe('time left this month', () => {
  const month = (s: AppState) => monthBudget(s);
  it('goes down when you tick a task off: doing things uses time', () => {
    const { s, actions } = setup();
    actions.addTask('Write report', 60);
    const before = month(s).left;
    actions.finish(s.tasks[0].id, 60);
    expect(Math.round(before - month(s).left)).toBe(60);
    expect(month(s).used).toBe(60);
  });
  it('counts the estimate when the time question is skipped, and undo gives it back', () => {
    const { s, actions } = setup();
    actions.addTask('Write report', 60);
    const before = month(s).left;
    actions.finish(s.tasks[0].id, null);
    expect(Math.round(before - month(s).left)).toBe(90);   // Orca's estimate: 60 × 1.5
    expect(s.samples).toHaveLength(0);                      // an assumption is never learned from
    actions.undo(s.tasks[0].id);
    expect(Math.round(month(s).left)).toBe(Math.round(before));
  });
  it('adding things lowers the unplanned part, not the time left', () => {
    const { s, actions } = setup();
    const before = month(s);
    actions.addTask('Something new', 30);
    expect(month(s).left).toBe(before.left);
    expect(month(s).unplanned).toBeLessThan(before.unplanned);
  });
});

describe('groups', () => {
  it('puts a task title into a group (ignoring case and spaces) and takes it out again', () => {
    const { s, actions } = setup();
    actions.setGroup(' Write Chapter ', '  Thesis ');
    expect(s.groups).toEqual({ 'write chapter': 'Thesis' });
    actions.setGroup('write chapter', null);
    expect(s.groups).toEqual({});
  });
});

describe('chores', () => {
  it('notes chore time separately, and undo takes it back', () => {
    const { s, actions } = setup({ profile: { name: 'N', day: { routines: [], chores: 90 } } });
    actions.addTask('Do the laundry', 30);
    const id = s.tasks[0].id;
    actions.finish(id, 40);
    expect(s.days[today()]).toMatchObject({ worked: 40, chores: 40 });
    actions.undo(id);
    expect(s.days[today()]).toMatchObject({ worked: 0, chores: 0 });
  });
});

describe('what fills your weekdays', () => {
  it('changes the room for the list right away, even after Orca has learned a pace', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-17T10:00'));   // a Tuesday
    const days = Object.fromEntries(['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-16']
      .map(k => [k, { added: 1, done: 1, worked: 200, star: false }]));
    const { s, actions } = setup({ days, profile: { name: 'N', life: ['uni'] } });
    const before = monthBudget(s, new Date());
    expect(before.weekday).toBe(200);                 // learned from real days
    actions.setDay({ work: { kind: 'fulltime', hours: 480, commute: 60, inList: false }, routines: [] });
    const after = monthBudget(s, new Date());
    expect(after.weekday).toBe(165);                  // fresh start from the new answer
    expect(after.left).toBeLessThan(before.left);
    actions.setDay({ work: { kind: 'parttime', hours: 240, commute: 30, inList: false }, study: { kind: 'uni', hours: 240, travel: 60 }, routines: [] });
    expect(monthBudget(s, new Date()).weekday).toBe(150);
  });
});

describe('You: name and data', () => {
  it('changes the name, ignoring blanks', () => {
    const { s, actions } = setup();
    actions.setName('  Sam ');
    expect(s.profile?.name).toBe('Sam');
    actions.setName('   ');
    expect(s.profile?.name).toBe('Sam');
  });

  it('a saved copy comes back exactly', () => {
    const { s, actions } = setup();
    actions.addTask('Read', 30);
    const file = JSON.stringify({ app: 'orcanizer', version: 2, saved: 1, state: s });
    const back = fromBackup(file);
    expect(back?.tasks.map(t => t.title)).toEqual(['Read']);
    const other = setup();
    other.actions.replaceAll(back!);
    expect(other.s.tasks.map(t => t.title)).toEqual(['Read']);
    expect(other.s.profile?.name).toBe('Nila');
  });

  it('refuses files that are not Orcanizer data', () => {
    expect(fromBackup('not json')).toBeNull();
    expect(fromBackup('{"hello":1}')).toBeNull();
    expect(fromBackup('{"tasks":[],"days":{},"profile":{"name":5}}')).toBeNull();
    expect(fromBackup('[1,2]')).toBeNull();
  });

  it('start fresh forgets everything', () => {
    const { s, actions } = setup();
    actions.addTask('Read', 30);
    actions.startFresh();
    expect(s).toEqual({ ...emptyState(), orcaCounted: true, weeksByMonday: true });   // so old-data repairs never run on new data
  });
});

describe('weeks run Monday to Sunday (moving older data over)', () => {
  it('keeps week feelings, now under each week\'s Monday, and never celebrates a week twice after the update', async () => {
    const { addDays, mondayOf } = await import('../lib/dates');
    const start = '2026-11-25';   // a Wednesday: old week 0 = 25 Nov – 1 Dec, week 1 = 2–8 Dec
    const saved = JSON.stringify({ ...emptyState(), profile: { name: 'N' }, startDate: start, revealSeen: true, celebratedWeek: 1,
      weeks: { 0: { mood: 4 }, 1: { mood: 2 } } });
    vi.stubGlobal('localStorage', { getItem: () => saved, setItem: () => {} });
    const { load, weekToCelebrate } = await import('./state');
    const s = load();
    vi.unstubAllGlobals();
    expect(s.weeks['2026-11-30']?.mood).toBe(4);   // old week 0 ended Tue 1 Dec: the week of Mon 30 Nov
    expect(s.weeks['2026-12-07']?.mood).toBe(2);   // old week 1 ended Tue 8 Dec
    expect(s.celebratedMonday).toBe(addDays(mondayOf(today()), -7));
    expect(weekToCelebrate(s)).toBeNull();          // no second popup right after updating
  });
});

describe('review fixes', () => {
  it('after starting fresh, Orca-mode time is never added a second time on reload', async () => {
    const { s, actions } = setup();
    actions.startFresh();
    Object.assign(s, { profile: { name: 'N' }, startDate: today() });
    actions.addTask('Shower', 20);
    actions.toggleOrca(s.tasks[0].id);
    actions.finish(s.tasks[0].id, 30);
    const before = s.days[today()].worked;
    const saved = JSON.stringify(s);
    vi.stubGlobal('localStorage', { getItem: () => saved, setItem: () => {} });
    const { load } = await import('./state');
    expect(load().days[today()].worked).toBe(before);
    vi.unstubAllGlobals();
  });

  it('a regular thing with no usual time never counts as running long', () => {
    const { s, actions } = setup();
    actions.addTask('Shower', null);
    actions.finish(s.tasks[0].id, 60);
    expect(tankFor(s, today()).done).toBe(0);
  });

  it('a task still open when Work is ticked off keeps its time in Work, counted once', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 8, 18, 0));
    const { s, actions } = setup();
    actions.addTask('Work', 240, true, { block: true });
    const work = s.tasks[0];
    actions.addTask('Report', 90, false, { work: true });
    const report = s.tasks[1];
    expect(report.parentId).toBe(work.id);
    report.actual = 60;                       // an hour on it inside Work
    actions.finish(work.id, 240);
    expect(report.parentId).toBeUndefined();  // what's left joins the list
    actions.play(report.id);                  // 30m more on a timer, after Work
    vi.setSystemTime(Date.now() + 30 * 60_000);
    actions.finish(report.id);
    const b = timeBreakdown(s, today(), today());
    expect(b.total).toBe(270);                // 4h of Work + 30m after, not 5h30
    actions.undo(report.id); actions.undo(work.id);
  });

  it('undoing Work brings back what left it', () => {
    const { s, actions } = setup();
    actions.addTask('Work', 240, true, { block: true });
    actions.addTask('Report', 90, false, { work: true });
    s.tasks[1].actual = 20;
    actions.finish(s.tasks[0].id, 240);
    actions.undo(s.tasks[0].id);
    expect(s.tasks[1].parentId).toBe(s.tasks[0].id);
  });

  it('a task with time already on it is not moved into a block', () => {
    const { s, actions } = setup();
    actions.addTask('Work', 240, true, { block: true });
    actions.addTask('Emails', 30);
    s.tasks[1].actual = 30;
    actions.setBlock(s.tasks[1].id, s.tasks[0].id);
    expect(s.tasks[1].parentId).toBeUndefined();
  });
});

describe('Orca mode', () => {
  it('runs alongside another timer, and takes no time of its own from the day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3, 9, 0));
    const { s, actions } = setup();
    actions.addTask('Gym', 60);
    actions.addTask('Podcast', 60);
    const [gym, pod] = s.tasks;
    actions.toggleOrca(pod.id);
    expect(pod.orca).toBe(true);
    expect(layout(s).toGo).toBe(estimate(s.samples, gym).min);   // the podcast rides along, nothing extra to go
    actions.play(gym.id);
    actions.play(pod.id);
    expect(gym.startedAt).not.toBeNull();   // starting the podcast leaves the gym running
    vi.setSystemTime(new Date(2026, 11, 3, 10, 0));
    actions.pause(pod.id);
    actions.pause(gym.id);
    expect(pod.actual).toBe(60);                 // its own time is still known
    expect(s.days[today()].worked).toBe(60);     // the hour counts once
    actions.toggleOrca(pod.id);
    expect(pod.orca).toBeUndefined();
  });

  it('counts Orca-mode time when nothing else was running, and once when something was', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3, 9, 0));
    const { s, actions } = setup();
    actions.addTask('Shower', 20);
    actions.addTask('Gym', 60);
    actions.addTask('Podcast', 60);
    const [shower, gym, pod] = s.tasks;
    actions.toggleOrca(shower.id);
    actions.toggleOrca(pod.id);
    actions.play(shower.id);                         // on its own
    vi.setSystemTime(new Date(2026, 11, 3, 10, 5));
    actions.pause(shower.id);
    expect(s.days[today()].worked).toBe(65);         // counts: nothing else covered that hour
    actions.play(gym.id);
    actions.play(pod.id);
    vi.setSystemTime(new Date(2026, 11, 3, 11, 5));
    actions.pause(gym.id);                           // the gym stops first this time
    vi.setSystemTime(new Date(2026, 11, 3, 11, 20));
    actions.pause(pod.id);                           // 15 more minutes of podcast on its own
    expect(pod.actual).toBe(75);
    expect(s.days[today()].worked).toBe(65 + 60 + 15);
  });

  it('learns: a task done in Orca mode last time starts in Orca mode again', () => {
    const { s, actions } = setup();
    actions.addTask('Podcast', 30);
    actions.toggleOrca(s.tasks[0].id);
    actions.finish(s.tasks[0].id, 30);
    actions.addTask('podcast ', 30);
    expect(s.tasks[1].orca).toBe(true);
    actions.toggleOrca(s.tasks[1].id);   // turned off this time
    actions.addTask('Podcast', 30);
    expect(s.tasks[2].orca).toBeUndefined();   // follows the latest choice
  });

  it('remembers the other thing (picked once), and forgets it when Orca mode goes off', () => {
    const { s, actions } = setup();
    actions.addTask('Shower', 20);
    actions.toggleOrca(s.tasks[0].id);
    actions.setAlso(s.tasks[0].id, 'growing');
    actions.finish(s.tasks[0].id, 20);
    actions.addTask('Shower', 20);
    expect(s.tasks[1].alsoCat).toBe('growing');   // asked once, then Orca knows
    actions.toggleOrca(s.tasks[1].id);
    expect(s.tasks[1].alsoCat).toBeUndefined();
  });
});

describe('blocks', () => {
  it('runs a meeting inside Work at the same time, and counts the time once', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3, 9, 0));
    const { s, actions } = setup();
    actions.addTask('Work', 300, true, { block: true });
    actions.addTask('Meeting', 60, false, { work: true });
    const [work, meeting] = s.tasks;
    expect(meeting.parentId).toBe(work.id);
    actions.play(work.id);
    vi.setSystemTime(new Date(2026, 11, 3, 10, 0));
    actions.play(meeting.id);
    expect(work.startedAt).not.toBeNull();   // Work keeps running
    vi.setSystemTime(new Date(2026, 11, 3, 11, 0));
    actions.pause(meeting.id);
    expect(meeting.actual).toBe(60);
    vi.setSystemTime(new Date(2026, 11, 3, 12, 0));
    actions.pause(work.id);
    expect(s.days[today()].worked).toBe(180);   // 3h of work, the meeting inside it not added again
    actions.finish(meeting.id);
    actions.finish(work.id);
    const b = timeBreakdown(s, today(), today());
    expect(b.total).toBe(180);   // the breakdown counts it once too
    expect(b.items[0].name).toBe('Work');
    expect(b.items[0].minutes).toBe(180);
    expect(b.items[0].tasks.map(t => [t.label, t.minutes])).toEqual([['Meeting', 60]]);   // Work › Meeting, not Work › Work
  });

  it('stopping Work stops what runs inside it; starting something else stops both', () => {
    const { s, actions } = setup();
    actions.addTask('Work', 300, true);
    actions.addTask('Emails', 30, false, { work: true });
    actions.addTask('Groceries', 45);
    const [work, emails, groceries] = s.tasks;
    expect(work.block).toBe(true);
    actions.play(work.id); actions.play(emails.id);
    actions.play(groceries.id);
    expect([work.startedAt, emails.startedAt]).toEqual([null, null]);
    actions.play(work.id); actions.play(emails.id);
    actions.pause(work.id);
    expect(emails.startedAt).toBeNull();
  });

  it('moves tasks in and out, and lets what is left out when Work is done', () => {
    const { s, actions } = setup();
    actions.addTask('Work', 300, true);
    actions.addTask('Write report', 60);
    const [work, report] = s.tasks;
    actions.setBlock(report.id, work.id);
    expect(report.parentId).toBe(work.id);
    actions.finish(work.id);
    expect(report.parentId).toBeUndefined();
  });
});


describe("Your Orca's tank", () => {
  const gym = { id: 'g', name: 'Gym', emoji: '🏋️', minutes: 60, perWeek: 3 };
  it('typing a routine by name makes it a regular thing, not an extra plan', () => {
    const { s, actions } = setup({ profile: { name: 'N', day: { routines: [gym] } } });
    actions.addTask('gym', null);
    actions.addTask('Paint', 30);
    expect(s.tasks[0].fixed).toBe(true);
    expect(s.tasks[1].fixed).toBeUndefined();
  });

  it('work and routines never drain the tank; only plans and chores do', () => {
    const { s, actions } = setup({ profile: { name: 'N', day: { routines: [gym] } } });
    const before = tankFor(s, today());
    actions.addTask('Work', 300, true, { block: true });
    actions.addTask('Gym', 60);
    actions.logDone('Gym', 60);
    actions.finish(s.tasks[0].id, 300);
    const after = tankFor(s, today());
    expect(after.room).toBe(before.room);
    expect(after.done).toBe(0);
    expect(after.toGo).toBe(0);
    actions.addTask('Paint', 30);
    expect(tankFor(s, today()).toGo).toBeGreaterThan(0);
    actions.finish(s.tasks.find(t => t.title === 'Paint')!.id, 40);
    // Your Day and the tank agree: everything spent counts in the total, only plans use free time
    const b = timeBreakdown(s, today(), today());
    expect(b.total).toBe(400);
    expect(b.freeUsed).toBe(40);
    expect(tankFor(s, today()).done).toBe(b.freeUsed);
    expect(tankFor(s, today()).room).toBe(b.room);
  });

  it('a regular thing that takes longer than usual uses time for plans, but only the extra', () => {
    const { s, actions } = setup();
    actions.addTask('Shower', 20);
    actions.finish(s.tasks[0].id, 20);
    expect(tankFor(s, today()).done).toBe(0);         // as usual: set aside already
    actions.addTask('Shower', 20);
    actions.finish(s.tasks[1].id, 80);
    expect(tankFor(s, today()).done).toBe(60);        // an hour longer: that hour comes from your plans
    expect(timeBreakdown(s, today(), today()).freeUsed).toBe(60);
  });
});

describe('CodeRabbit review fixes', () => {
  const at = (h: number, m = 0, d = 3) => vi.setSystemTime(new Date(2026, 11, d, h, m));

  it('removing a logged task takes its timer time off the days it ran, not the day it was finished', () => {
    vi.useFakeTimers(); at(21, 0, 8);
    const { s, actions } = setup();
    actions.addTask('Essay', 60);
    const t = s.tasks[0];
    actions.play(t.id); at(22, 0, 8); actions.pause(t.id);     // an hour yesterday
    at(9, 0, 9);
    actions.logDone('Gym', 45);                                // something else today
    actions.play(t.id); at(9, 30, 9); actions.finish(t.id);    // half an hour more today, finished today
    expect(s.days['2026-12-08'].worked).toBe(60);
    expect(s.days['2026-12-09'].worked).toBe(75);
    actions.removeLogged(t.id);
    expect(s.days['2026-12-08'].worked).toBe(0);
    expect(s.days['2026-12-09'].worked).toBe(45);              // the gym stays
  });

  it('removing a task that left Work keeps the minutes Work counted', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 8, 18, 0));
    const { s, actions } = setup();
    actions.addTask('Work', 240, true, { block: true });
    actions.addTask('Report', 90, false, { work: true });
    const [work, report] = s.tasks;
    report.actual = 60;                       // an hour on it inside Work (Work's time)
    actions.finish(work.id, 240);
    actions.play(report.id);                  // 30m more on a timer, after Work
    vi.setSystemTime(Date.now() + 30 * 60_000);
    actions.finish(report.id);
    expect(s.days[today()].worked).toBe(270);
    actions.removeLogged(report.id);
    expect(s.days[today()].worked).toBe(240); // Work's 4h stay
  });

  it("removing a ticked-off Work leaves no task pointing at it, and their time counts again", () => {
    const { s, actions } = setup();
    actions.addTask('Work', 240, true, { block: true });
    actions.addTask('Report', 90, false, { work: true });
    const [work, report] = s.tasks;
    report.actual = 20;
    actions.finish(work.id, 240);
    actions.removeLogged(work.id);
    expect(report.parentId).toBeUndefined();
    expect(layout(s).open.map(t => t.id)).toContain(report.id);
    actions.finish(report.id, 10);
    expect(s.days[today()].worked).toBeGreaterThan(0);
  });

  it('saying a timed task took less takes it off the day the timer counted, and undo puts back exactly that', () => {
    vi.useFakeTimers(); at(21, 0, 8);
    const { s, actions } = setup();
    actions.addTask('Reading', 30);
    const t = s.tasks[0];
    actions.play(t.id); at(22, 0, 8); actions.pause(t.id);     // 60m yesterday
    at(9, 0, 9);
    actions.finish(t.id, 20 - 60);                             // "it really took 20m"
    expect(s.days['2026-12-08'].worked).toBe(20);
    expect(s.days['2026-12-09']?.worked ?? 0).toBe(0);
    actions.undo(t.id);
    expect(s.days['2026-12-08'].worked).toBe(60);
    expect(s.days['2026-12-09']?.worked ?? 0).toBe(0);         // nothing made up on today
    expect(t.actual).toBe(60);
  });

  it("correcting an Orca-mode task's time only changes what it counted itself", () => {
    vi.useFakeTimers(); at(9);
    const { s, actions } = setup();
    actions.addTask('Gym', 60); actions.addTask('Podcast', 60);
    const [gym, pod] = s.tasks;
    actions.toggleOrca(pod.id);
    actions.play(pod.id); at(9, 30);                           // 30m on its own
    actions.play(gym.id); at(10, 0);                           // 30m alongside the gym
    actions.pause(gym.id); actions.pause(pod.id);
    expect(pod.actual).toBe(60); expect(pod.uncounted).toBe(30);
    expect(s.days[today()].worked).toBe(60);
    actions.setTime(pod.id, 20);
    expect(s.days[today()].worked).toBe(30);                   // the gym's 30m stay
  });

  it('two Orca-mode timers running together count the shared time once', () => {
    vi.useFakeTimers(); at(9);
    const { s, actions } = setup();
    actions.addTask('Shower', 20); actions.addTask('Podcast', 30);
    const [shower, pod] = s.tasks;
    actions.toggleOrca(shower.id); actions.toggleOrca(pod.id);
    actions.play(shower.id); actions.play(pod.id); at(9, 20);
    actions.pause(shower.id); at(9, 30); actions.pause(pod.id);
    expect(s.days[today()].worked).toBe(30);
  });

  it('a meeting inside Work does not make an Orca-mode timer lose its own time', () => {
    vi.useFakeTimers(); at(9);
    const { s, actions } = setup();
    actions.addTask('Work', 300, true, { block: true });
    actions.addTask('Meeting', 60, false, { work: true });
    actions.addTask('Music', 60);
    const [work, meeting, music] = s.tasks;
    actions.toggleOrca(music.id);
    actions.play(music.id);                                    // 9:00, alone
    at(10); actions.play(work.id);
    at(10, 30); actions.play(meeting.id);
    at(11); actions.pause(work.id);                            // stops the meeting too
    at(11, 30); actions.pause(music.id);
    expect(music.uncounted).toBe(60);                          // only Work's hour, the meeting inside it not again
    expect(s.days[today()].worked).toBe(150);                  // 9:00–11:30, once
  });

  it('an ordinary timer and two Orca-mode timers together: the shared hour counts once', () => {
    vi.useFakeTimers(); at(9);
    const { s, actions } = setup();
    actions.addTask('Cooking', 60); actions.addTask('Podcast', 60); actions.addTask('Call mum', 60);
    const [cook, pod, call] = s.tasks;
    actions.toggleOrca(pod.id); actions.toggleOrca(call.id);
    actions.play(pod.id); actions.play(call.id); actions.play(cook.id);
    at(10);
    actions.pause(pod.id); actions.pause(call.id); actions.pause(cook.id);
    expect(s.days[today()].worked).toBe(60);
    expect(cook.uncounted ?? 0).toBe(0);   // the ordinary timer counts it
  });

  it("Orca mode can't be switched while its timer runs", () => {
    const { s, actions } = setup();
    actions.addTask('Podcast', 30);
    actions.play(s.tasks[0].id);
    actions.toggleOrca(s.tasks[0].id);
    expect(s.tasks[0].orca).toBeUndefined();
  });
});

describe('reset', () => {
  it('erases your data and the demo week (which has your name in it), and only Orcanizer\'s own entries', async () => {
    const mem = new Map<string, string>([['orcanizer-demo', '{"profile":{"name":"Sam"}}'], ['orcanizer-v2', '{"profile":{"name":"Sam"}}']]);
    const local = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) };
    const session = new Map([['orcanizer-tank-last', '1'], ['another-app', 'keep me']]);
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', { removeItem: (k: string) => session.delete(k) });
    const { forgetStored } = await import('./state');
    expect(forgetStored()).toBe(true);
    vi.unstubAllGlobals();
    expect(mem.size).toBe(0);
    expect(session.has('orcanizer-tank-last')).toBe(false);
    expect(session.get('another-app')).toBe('keep me');
  });

  it('says so when the device refuses, instead of looking done', async () => {
    vi.stubGlobal('localStorage', { getItem: () => '{"profile":{"name":"Sam"}}', removeItem: () => { throw new Error('denied'); } });
    vi.stubGlobal('sessionStorage', { removeItem: () => { throw new Error('denied'); } });
    const { forgetStored } = await import('./state');
    expect(forgetStored()).toBe(false);
    vi.stubGlobal('localStorage', { getItem: () => 'still here', removeItem: () => {} });   // "removed" but still there
    expect(forgetStored()).toBe(false);
    vi.unstubAllGlobals();
  });
});

describe("what's left of Work, ticked off after Work", () => {
  const FULLTIME = { work: { kind: 'fulltime' as const, hours: 480, commute: 0, inList: false }, routines: [] };
  /** A Tuesday with a full-time job: Work with two tasks inside, Work ticked off as 8h, both still open. */
  function workday(guess = 480) {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 8, 18, 0));
    const { s, actions } = setup({ profile: { name: 'Nila', day: FULLTIME } });
    actions.addTask('Work', guess, true, { block: true });
    actions.addTask('Emails', 60, false, { work: true });
    actions.addTask('Report', 90, false, { work: true });
    const [work, emails, report] = s.tasks;
    const before = tankFor(s, today());
    actions.finish(work.id, 480);
    return { s, actions, work, emails, report, before };
  }

  it('adds nothing to the day or the tank: Work already covers it', () => {
    const { s, actions, emails, report, before } = workday();
    expect(tankFor(s, today())).toEqual(before);         // still open: takes no room either
    actions.finish(emails.id, 60);                       // "how long did it take?" answered
    actions.finish(report.id);                           // skipped
    expect(s.days[today()].worked).toBe(480);
    expect(tankFor(s, today())).toEqual(before);
    const b = timeBreakdown(s, today(), today());
    expect(b.total).toBe(480);
    expect(b.items.map(i => i.name)).toEqual(['Work']);  // shown inside Work
  });

  it('undo puts it back on the list, and Work back as it was', () => {
    const { s, actions, work, emails } = workday();
    actions.finish(emails.id, 60);
    actions.undo(emails.id);
    expect(emails).toMatchObject({ done: false, actual: 0 });
    expect(emails.parentId).toBeUndefined();
    expect(s.days[today()].worked).toBe(480);
    actions.finish(emails.id, 60);
    actions.undo(work.id);
    expect(emails.parentId).toBe(work.id);
    expect(s.days[today()].worked).toBe(0);
    actions.undo(emails.id);                             // Work is open again: it stays inside
    expect(emails.parentId).toBe(work.id);
  });

  it('time on a timer after Work is extra, and so is doing it another day', () => {
    const { s, actions, emails, report } = workday();
    actions.play(emails.id);
    vi.setSystemTime(new Date(2026, 11, 8, 18, 30));
    actions.finish(emails.id);
    expect(s.days['2026-12-08'].worked).toBe(510);
    vi.setSystemTime(new Date(2026, 11, 9, 10, 0));
    actions.finish(report.id, 40);
    expect(s.days['2026-12-09'].worked).toBe(40);
  });

  it('removing Work makes the time of what was ticked off inside it count on its own', () => {
    const { s, actions, work, emails, report } = workday();
    actions.finish(emails.id, 60);
    actions.finish(report.id);                           // skipped: Orca's estimate
    actions.removeLogged(work.id);
    expect(s.days[today()].worked).toBe(60 + report.assumed!);
    expect(timeBreakdown(s, today(), today()).total).toBe(s.days[today()].worked);
    actions.undo(emails.id); actions.undo(report.id);
    expect(s.days[today()].worked).toBe(0);
  });

  it('what is inside never adds up to more than Work itself', () => {
    const { s, actions, work, emails, report } = workday();
    actions.undo(work.id); actions.finish(work.id, 60);
    actions.finish(emails.id, 90);
    expect(timeBreakdown(s, today(), today()).total).toBeCloseTo(60);
    actions.finish(report.id, 30);
    const b = timeBreakdown(s, today(), today());
    expect(b.total).toBeCloseTo(60);
    expect(s.days[today()].worked).toBe(60);
  });

  it('time after Work is its own, also for an Orca mode task that shared time inside Work', () => {
    const { s, actions, work, emails } = workday();
    actions.undo(work.id);
    Object.assign(emails, { orca: true, actual: 60, uncounted: 60 });
    actions.finish(work.id, 480);
    actions.play(emails.id);
    vi.setSystemTime(new Date(2026, 11, 8, 18, 30));
    actions.finish(emails.id);
    expect(emails.parentId).toBeUndefined();
    expect(s.days[today()].worked).toBe(510);
    expect(timeBreakdown(s, today(), today()).total).toBe(510);
  });

  it('a very short Work still shows its minute, shared by what is inside', () => {
    const { s, actions, work, emails, report } = workday();
    actions.undo(work.id); actions.finish(work.id, 1);
    actions.finish(emails.id, 90); actions.finish(report.id, 90);
    expect(timeBreakdown(s, today(), today()).total).toBeCloseTo(1);
  });

  it('time shared with another timer is left out once, also after ticking off and undoing', () => {
    const { s, actions, work, emails } = workday();
    Object.assign(emails, { orca: true, actual: 60, uncounted: 60 });   // an hour alongside something else, after Work
    s.days[today()].worked += 60;                                        // which counted it
    actions.finish(emails.id); actions.undo(emails.id);
    actions.play(emails.id);
    vi.setSystemTime(new Date(2026, 11, 8, 18, 30));
    actions.pause(emails.id);                                            // half an hour on its own
    actions.setTime(emails.id, 120);                                     // and half an hour more
    expect(s.days[today()].worked).toBe(480 + 60 + 60);
    actions.setTime(emails.id, 60);
    actions.undo(work.id);
    expect(emails.parentId).toBe(work.id);                               // nothing of its own left: back inside
  });

  it('removing Work never counts time another timer already did, however often it was ticked off and undone', () => {
    for (const times of [0, 1, 3]) {
      const { s, actions, work, emails } = workday();
      Object.assign(emails, { orca: true, actual: 60, uncounted: 60 });
      s.days[today()].worked += 60;                                      // Painting's hour, which counted it
      actions.finish(emails.id);
      for (let i = 0; i < times; i++) { actions.undo(emails.id); actions.finish(emails.id); }
      actions.removeLogged(work.id);
      expect(s.days[today()].worked).toBe(60);
    }
  });

  it('shared time inside Work stays shared after Work is undone and ticked off again', () => {
    const { s, actions, work, emails } = workday();
    actions.undo(work.id);
    Object.assign(emails, { orca: true, actual: 60, uncounted: 60 });
    actions.finish(work.id, 480); actions.undo(work.id);
    expect(emails).toMatchObject({ parentId: work.id, uncounted: 60 });
    s.days[today()].worked += 60;
    actions.finish(emails.id); actions.finish(work.id, 480); actions.removeLogged(work.id);
    expect(s.days[today()].worked).toBe(60);
  });

  it('a share of a very short Work shows under the other thing too', () => {
    const { s, actions, work, emails, report } = workday();
    actions.undo(work.id); actions.finish(work.id, 1);
    Object.assign(emails, { orca: true, alsoCat: 'growing' });
    actions.finish(emails.id, 90); actions.finish(report.id, 90);
    const b = timeBreakdown(s, today(), today());
    expect(b.items.some(i => i.tasks.some(l => l.alongside))).toBe(true);
    expect(b.total).toBeCloseTo(1);
  });

  it('removing Work keeps "it took less than the timer" as it was said, and undo too', () => {
    const { s, actions, work, emails } = workday();
    actions.undo(work.id);
    emails.actual = 60;                                                  // a timer inside Work
    actions.finish(emails.id, 30 - 60);                                  // "it really took 30m"
    actions.finish(work.id, 480);
    actions.removeLogged(work.id);
    expect(s.days[today()].worked).toBe(30);
    expect(timeBreakdown(s, today(), today()).total).toBe(30);
    actions.undo(emails.id);
    expect(emails.actual).toBe(60);
    expect(s.days[today()].worked).toBe(60);
  });

  it('a full day of work never uses the time for plans, even when Work was added as shorter', () => {
    const { s, before } = workday(300);                  // how Orca used to suggest an 8h job
    expect(tankFor(s, today()).done).toBe(before.done);
  });

  it('only what goes past your usual work hours does', () => {
    const { s, actions, work } = workday(300);
    actions.undo(work.id);
    actions.finish(work.id, 540);
    expect(tankFor(s, today()).done).toBe(60);
  });
});
