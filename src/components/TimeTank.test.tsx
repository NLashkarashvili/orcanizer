// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { MonthBudget } from '../insights/month';
import { TimeBudget } from './Insights';

const budget = (free: number): MonthBudget => ({
  label: 'November', capacity: 6000, used: 1000, planned: 6000 - 1000 - free, free, daysLeft: 17,
  finished: 10, crowned: 4, goalSteps: 2, mult: 1.5, guessN: 5,
});
afterEach(cleanup);

describe('time tank', () => {
  // capacity 6000, used 1000 → 5000 minutes left in the month
  const mood = (free: number) => render(<TimeBudget b={budget(free)} />).container.querySelector('.tank')?.className;
  it('dozes off when almost all of the rest of the month is unplanned', () => {
    expect(mood(4600)).toContain('sleepy');
    expect(screen.getByText(/Orca dozed off/)).toBeTruthy();
  });
  it('is happy with a good balance', () => {
    cleanup();
    expect(mood(2500)).toContain('happy');
  });
  it('gets tired when little is left', () => {
    cleanup();
    expect(mood(600)).toContain('tired');
    expect(screen.getByText(/water is getting low/)).toBeTruthy();
  });
  it('becomes a calm puddle when more is planned than fits', () => {
    cleanup();
    expect(mood(-300)).toContain('puddle');
    expect(screen.getByText(/more planned than fits/)).toBeTruthy();
  });
});
