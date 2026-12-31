// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { copy } from '../copy/en';
import { DayTank, OrcaTank } from './DayTank';

const mood = (room: number, done: number, toGo: number) => {
  const { container } = render(<DayTank room={room} done={done} toGo={toGo} />);
  return ['happy', 'tired', 'puddle', 'sleepy'].find(m => container.querySelector(`.tank.${m}`));
};

describe('DayTank', () => {
  it("shows Orca's mood from today's free time", () => {
    expect(mood(300, 0, 0)).toBe('sleepy');      // nothing planned yet
    expect(mood(300, 60, 60)).toBe('happy');     // plenty left
    expect(mood(300, 200, 40)).toBe('happy');    // exactly 20% left: still room
    expect(mood(300, 200, 45)).toBe('tired');    // under 20%
    expect(mood(300, 200, 90)).toBe('tired');    // a little left
    expect(mood(300, 100, 260)).toBe('puddle');  // more planned than fits
    expect(mood(300, 360, 0)).toBe('puddle');    // already spent more than there was
  });

  it('Orca says how it feels in one line', () => {
    const { container, rerender } = render(<OrcaTank room={300} done={100} toGo={260} />);
    expect(container.textContent).toBe(' ' + copy.you.orcaSays.puddle);
    rerender(<OrcaTank room={300} done={60} toGo={60} />);
    expect(container.textContent).toBe(' ' + copy.you.orcaSays.happy);
  });
});
