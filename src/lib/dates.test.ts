import { describe, expect, it } from 'vitest';
import { daysAgo, weekDays } from './dates';

describe('daysAgo', () => {
  it('steps back one calendar day at a time across a clock change', () => {
    // UK clocks go forward on 29 March 2026, so that day is only 23 hours long.
    const justAfterMidnight = new Date(2026, 2, 30, 0, 30);
    expect(daysAgo(1, justAfterMidnight)).toBe('2026-03-29');
    expect(daysAgo(2, justAfterMidnight)).toBe('2026-03-28');
  });

  it('handles the autumn change and month boundaries', () => {
    const lateEvening = new Date(2026, 9, 25, 23, 30);   // clocks go back on 25 October 2026
    expect(daysAgo(0, lateEvening)).toBe('2026-10-25');
    expect(daysAgo(25, lateEvening)).toBe('2026-09-30');
  });
});

describe('weekDays', () => {
  it('gives seven distinct consecutive days', () => {
    const keys = weekDays(1).map(d => d.key);
    expect(new Set(keys).size).toBe(7);
    expect([...keys].sort()).toEqual(keys);
  });
});
