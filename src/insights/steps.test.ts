import { describe, expect, it } from 'vitest';
import { stepIdeas } from './steps';

describe('step ideas for a goal', () => {
  it('fits the goal: a script gets writing steps', () => {
    expect(stepIdeas('Finish Movie Script Editing', [])[0]).toEqual(['List what still needs fixing', 20]);
  });
  it('leaves out steps you already have, and never shows more than three', () => {
    const ideas = stepIdeas('Finish Movie Script Editing', ['List what still needs fixing']);
    expect(ideas.map(i => i[0])).not.toContain('List what still needs fixing');
    expect(ideas).toHaveLength(3);
  });
  it('has something for any goal', () => {
    expect(stepIdeas('Be braver', [])[0][0]).toBe('Decide what "done" looks like');
  });
});
