import { describe, expect, it } from 'vitest';
import { matchIdeas, type Idea } from './Suggestions';

const ideas: Idea[] = [
  { title: 'Work', minutes: 300, fixed: true }, { title: 'pilates', minutes: 40, fixed: true },
  { title: 'Laundry', minutes: 30, fixed: false }, { title: 'Groceries', minutes: 45, fixed: false }, { title: 'Read paper', minutes: 60, fixed: false },
];

describe('suggestions while typing', () => {
  it('shows a few to start from when nothing is typed', () => {
    expect(matchIdeas(ideas, '', 3).map(i => i.title)).toEqual(['Work', 'pilates', 'Laundry']);
  });
  it('puts words that start with what you typed first', () => {
    expect(matchIdeas(ideas, 'r').map(i => i.title)).toEqual(['Read paper', 'Work', 'Laundry', 'Groceries']);
    expect(matchIdeas(ideas, 'pil').map(i => i.title)).toEqual(['pilates']);
  });
  it('stays quiet when nothing matches', () => {
    expect(matchIdeas(ideas, 'zebra')).toEqual([]);
  });
});
