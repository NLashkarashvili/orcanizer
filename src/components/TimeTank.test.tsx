// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { MonthBudget } from '../insights/month';
import { TimeBudget } from './Insights';

const budget = (free: number): MonthBudget => ({
  label: 'November', capacity: 6000, used: 1000, planned: 6000 - 1000 - free, free, daysLeft: 17,
  finished: 10, crowned: 4, goalSteps: 2, mult: 1.5, guessN: 5,
});
afterEach(cleanup);

describe('time tank', () => {
  it('is full and calm when there is plenty of free time', () => {
    const { container } = render(<TimeBudget b={budget(4000)} />);
    expect(container.querySelector('.tank.calm')).toBeTruthy();
  });
  it('runs low when little free time is left', () => {
    const { container, getByText } = render(<TimeBudget b={budget(600)} />);
    expect(container.querySelector('.tank.low')).toBeTruthy();
    expect(getByText(/water is getting low/)).toBeTruthy();
  });
  it('becomes a calm puddle when more is planned than fits', () => {
    const { container, getByText } = render(<TimeBudget b={budget(-300)} />);
    expect(container.querySelector('.tank.puddle')).toBeTruthy();
    expect(getByText(/more planned than fits/)).toBeTruthy();
  });
});
