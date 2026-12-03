import { describe, expect, it } from 'vitest';
import { emptyState } from '../store/state';
import type { AppState } from '../store/types';
import { monthPeriod, periodStats, yearPeriod } from './period';

const s: AppState = {
  ...emptyState(),
  days: {
    '2025-12-30': { added: 2, done: 2, worked: 90, star: true },
    '2026-03-04': { added: 3, done: 3, worked: 120, star: false },
    '2026-12-02': { added: 1, done: 1, worked: 540, star: true },
  },
};

describe('looking back over a time frame', () => {
  it('this year counts only this year', () => {
    const st = periodStats(s, yearPeriod(2026));
    expect([st.finished, st.worked, st.starred]).toEqual([4, 660, 1]);
    expect(st.months[2].worked).toBe(120);
    expect(st.months[11].worked).toBe(540);
  });
  it('last year and a single month', () => {
    expect(periodStats(s, yearPeriod(2025)).finished).toBe(2);
    expect(periodStats(s, monthPeriod(2026, 2)).worked).toBe(120);
    expect(monthPeriod(2026, 1)).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  });
  it('any dates you pick, both ends included', () => {
    expect(periodStats(s, { from: '2025-12-30', to: '2026-03-04' }).finished).toBe(5);
  });
});
