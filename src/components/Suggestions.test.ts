import { describe, expect, it, vi } from 'vitest';
import { emptyState } from '../store/state';
import { ideasFor, matchIdeas, type Idea } from './Suggestions';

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

describe('ideasFor', () => {
  it('puts Work you did before under Work, as your block, not under Done before', () => {
    const s = emptyState();
    s.samples = [{ id: 'a', title: 'Work', guess: null, actual: 420 }, { id: 'b', title: 'Read paper', guess: null, actual: 50 }];
    const work = ideasFor(s).find(i => i.title === 'Work')!;
    expect(work).toMatchObject({ group: 'work', block: true, fixed: true, minutes: 420 });
    expect(ideasFor(s).find(i => i.title === 'Read paper')?.group).toBe('again');
  });
});

it('suggests Work as long as you said it is', () => {
  vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 8, 9, 0));
  const s = emptyState();
  s.profile = { name: 'Nila', day: { work: { kind: 'fulltime', hours: 480, commute: 0, inList: false }, routines: [] } };
  expect(ideasFor(s).find(i => i.title === 'Work')!.minutes).toBe(480);
  vi.useRealTimers();
});
