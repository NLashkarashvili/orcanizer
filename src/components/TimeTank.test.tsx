// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { MonthBudget } from '../insights/month';
import { TimeBudget } from './Insights';

const budget = (unplanned: number): MonthBudget => ({
  label: 'November', used: 1000, left: 5000, planned: 5000 - unplanned, unplanned, daysLeft: 17,
  finished: 10, crowned: 4, goalSteps: 2, mult: 1.5, guessN: 5, perDay: 150, learned: false, weekday: 150, weekend: 360,
});
afterEach(cleanup);

describe('time tank', () => {
  // 5000 minutes left in the month
  const mood = (free: number) => render(<TimeBudget b={budget(free)} />).container.querySelector('.tank')?.className;
  it('dozes off when almost all of the rest of the month is unplanned', () => {
    expect(mood(4600)).toContain('sleepy');
    expect(screen.getByText(/Orca dozed off/)).toBeTruthy();
  });
  it('is happy with a good balance', () => {
    cleanup();
    expect(mood(2500)).toContain('happy');
  });
  it('stays happy while a little slack is left (rest is already set aside in each day), tired below that', () => {
    cleanup();
    expect(mood(750)).toContain('happy');   // 15% unplanned
    cleanup();
    expect(mood(700)).toContain('tired');   // 14% unplanned
  });
  it('gets tired when little is left', () => {
    cleanup();
    expect(mood(400)).toContain('tired');
    expect(screen.getByText(/water is getting low/)).toBeTruthy();
  });
  it('becomes a calm puddle when more is planned than fits', () => {
    cleanup();
    expect(mood(-300)).toContain('puddle');
    expect(screen.getByText(/planned than fits/)).toBeTruthy();
  });
});
