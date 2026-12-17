import { describe, expect, it } from 'vitest';
import { daysAgo, weekDays, mondayOf, weekLabel } from './dates';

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

describe('weeks run Monday to Sunday', () => {
  it('finds the Monday of any day, across months and years', () => {
    expect(mondayOf('2026-12-17')).toBe('2026-12-14');   // a Thursday
    expect(mondayOf('2026-12-14')).toBe('2026-12-14');   // a Monday is its own week's start
    expect(mondayOf('2026-12-20')).toBe('2026-12-14');   // Sunday still belongs to that week
    expect(mondayOf('2027-01-01')).toBe('2026-12-28');
  });

  it('gives the seven days Monday first', () => {
    const keys = weekDays('2026-12-28').map(d => d.key);
    expect(keys).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
  });

  it('labels a week by its dates', () => {
    expect(weekLabel('2026-12-07')).toMatch(/7.*13/);
    expect(weekLabel('2026-12-28')).toMatch(/28.*3/);
  });
});
