// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DayTank } from './DayTank';

const mood = (room: number, done: number, toGo: number) => {
  const { container } = render(<DayTank room={room} done={done} toGo={toGo} />);
  return ['happy', 'tired', 'puddle', 'sleepy'].find(m => container.querySelector(`.tank.${m}`));
};

describe('DayTank', () => {
  it("shows Orca's mood from today's free time", () => {
    expect(mood(300, 0, 0)).toBe('sleepy');      // nothing planned yet
    expect(mood(300, 60, 60)).toBe('happy');     // plenty left
    expect(mood(300, 200, 90)).toBe('tired');    // a little left
    expect(mood(300, 100, 260)).toBe('puddle');  // more planned than fits
  });
});
