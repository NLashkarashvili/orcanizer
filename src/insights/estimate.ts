import type { Sample, Task } from '../store/types';
import { engine } from './engine';

/**
 * Orca's estimate for a task. Fixed parts of the day (your job, a regular thing) take the time you set,
 * with no buffer: a 5h work block is 5h, not a guess to be padded.
 */
export function estimate(samples: Sample[], t: Pick<Task, 'title' | 'guess' | 'fixed'>) {
  const p = engine.predict(samples, t.title, t.guess);
  return t.fixed && t.guess ? { ...p, min: t.guess } : p;
}
