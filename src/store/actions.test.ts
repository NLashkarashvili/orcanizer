import { afterEach, describe, expect, it, vi } from 'vitest';
import { today } from '../lib/dates';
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
