import { afterEach, describe, expect, it, vi } from 'vitest';
import { today } from '../lib/dates';
import { monthBudget } from '../insights/month';
import { makeActions } from './actions';
import { emptyState, MAX_SESSION_MIN } from './state';
import type { AppState } from './types';

function setup(extra: Partial<AppState> = {}) {
  const s: AppState = { ...emptyState(), profile: { name: 'Nila' }, startDate: today(), ...extra };
  const actions = makeActions(change => change(s));
  return { s, actions };
}

afterEach(() => vi.useRealTimers());

describe('finish and undo', () => {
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

  it('removes the crown from the day and reopens the goal step', () => {
    const { s, actions } = setup();
    actions.addGoal('Make a short film', '🎬');
    const g = s.goals[0];
    actions.addMilestone(g.id, 'Shoot first scene');
    actions.milestoneToToday(g.id, g.milestones[0].id);
    const id = s.tasks[0].id;
    actions.toggleStar(id);
    actions.finish(id, 45);
    expect(s.days[today()].star).toBe(true);
    expect(g.milestones[0].done).toBe(true);
    actions.undo(id);
    expect(s.days[today()].star).toBe(false);
    expect(g.milestones[0].done).toBe(false);
    expect(s.days[today()].done).toBe(0);
  });
});

describe('forgotten timer', () => {
  it('adds nothing for a session longer than the limit', () => {
    vi.useFakeTimers();
    const { s, actions } = setup();
    actions.addTask('Read paper', null);
    const id = s.tasks[0].id;
    actions.play(id);
    vi.advanceTimersByTime((MAX_SESSION_MIN + 60) * 60000);
    actions.pause(id);
    expect(s.tasks[0].actual).toBe(0);
    expect(s.days[today()].worked ?? 0).toBe(0);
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

describe('free time this month', () => {
  const free = (s: AppState) => monthBudget(s).free;
  it('does not grow when you finish a planned task', () => {
    const { s, actions } = setup();
    actions.addTask('Write report', 60);
    const before = free(s);
    actions.finish(s.tasks[0].id, 90);          // took exactly what Orca predicted (60 × 1.5)
    expect(Math.round(free(s))).toBe(Math.round(before));
  });
  it('shrinks when a task takes longer than planned', () => {
    const { s, actions } = setup();
    actions.addTask('Write report', 60);
    const before = free(s);
    actions.finish(s.tasks[0].id, 150);
    expect(free(s)).toBeLessThan(before);
  });
  it('counts the estimate when the time question is skipped, and undo gives it back', () => {
    const { s, actions } = setup();
    actions.addTask('Write report', 60);
    const before = free(s);
    actions.finish(s.tasks[0].id, null);
    expect(Math.round(free(s))).toBe(Math.round(before));
    expect(s.samples).toHaveLength(0);          // an assumption is never learned from
    actions.undo(s.tasks[0].id);
    expect(Math.round(free(s))).toBe(Math.round(before));
  });
  it('shrinks when new things are added', () => {
    const { s, actions } = setup();
    const before = free(s);
    actions.addTask('Something new', 30);
    expect(free(s)).toBeLessThan(before);
  });
});

