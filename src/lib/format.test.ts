import { describe, expect, it } from 'vitest';
import { parseTime, fmtHours } from './format';

describe('typing a time', () => {
  it('reads the usual ways people write a time', () => {
    expect(parseTime('1h 30m', false)).toBe(90);
    expect(parseTime('1:30', false)).toBe(90);
    expect(parseTime('1.5h', false)).toBe(90);
    expect(parseTime('45m', true)).toBe(45);
    expect(parseTime('2 hours', false)).toBe(120);
  });
  it('a plain number is hours for hours a day, minutes for a commute', () => {
    expect(parseTime('8', true)).toBe(480);
    expect(parseTime('25', false)).toBe(25);
    expect(parseTime('0', false)).toBe(0);
  });
  it('ignores what is not a time', () => {
    expect(parseTime('soon', false)).toBeNull();
    expect(parseTime('', false)).toBeNull();
  });
});

describe('fmtHours', () => {
  it('fits above a bar on a small phone: whole hours', () => {
    expect([45, 60, 89, 260, 360, 605].map(fmtHours)).toEqual(['45m', '1h', '1h', '4h', '6h', '10h']);
  });
});
