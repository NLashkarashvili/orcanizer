import { clamp, median, r5, sum } from '../lib/format';
import type { Sample } from '../store/types';

export const DEFAULT_MULT = 1.5;     // assumed underestimate, until there is enough history
export const DEFAULT_TASK = 30;      // minutes, when nothing else is known
const MIN_SAMPLES = 3;
const SIMILAR = 0.34;                // word-overlap threshold for "similar task"

const STOP = new Set('the and for with from that this into about my your our his her its are was get got make do did'.split(' '));

export const words = (s: string) =>
  new Set(s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2 && !STOP.has(w)));

/** Jaccard overlap of two word sets. A text-embedding model can replace this later. */
export function similarity(a: Set<string>, b: Set<string>) {
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  return shared / (a.size + b.size - shared);
}

/** How much longer things take than the user's guess (actual / guess), from history. */
export function multiplier(samples: Sample[]) {
  const s = samples.filter(x => x.guess).slice(-40);
  return s.length >= MIN_SAMPLES ? clamp(sum(s, x => x.actual) / sum(s, x => x.guess ?? 0), 1, 3) : DEFAULT_MULT;
}

/** Why a prediction is what it is; turned into words in copy/. */
export type Why =
  | { kind: 'similar'; n: number; withGuess: boolean }
  | { kind: 'guess'; mult: number | null }
  | { kind: 'typical' }
  | { kind: 'first' };

export interface Prediction { min: number; why: Why }

// History arrays are replaced (never mutated) on every change, so caching by array identity is safe:
// a new history means a fresh cache. This keeps the once-a-second timer re-render cheap.
const cache = new WeakMap<Sample[], Map<string, Prediction>>();
const sampleWords = new WeakMap<Sample, Set<string>>();
const wordsOf = (s: Sample) => {
  let w = sampleWords.get(s);
  if (!w) { w = words(s.title); sampleWords.set(s, w); }
  return w;
};

/** Predict real minutes from similar past tasks, the guess corrected by history, or the typical task. */
export function predict(samples: Sample[], title: string, guess: number | null): Prediction {
  let byKey = cache.get(samples);
  if (!byKey) { byKey = new Map(); cache.set(samples, byKey); }
  const key = `${guess ?? ''}\u0000${title}`;
  let p = byKey.get(key);
  if (!p) { p = computePrediction(samples, title, guess); byKey.set(key, p); }
  return p;
}

function computePrediction(samples: Sample[], title: string, guess: number | null): Prediction {
  const m = multiplier(samples), w = words(title);
  const similar = samples
    .map(s => ({ s, k: similarity(w, wordsOf(s)) }))
    .filter(x => x.k >= SIMILAR)
    .sort((a, b) => b.k - a.k)
    .slice(0, 5);
  const fromGuess = guess ? guess * m : null;

  if (similar.length) {
    const med = median(similar.map(x => x.s.actual));
    if (fromGuess && similar.length < 3) return { min: r5((med + fromGuess) / 2), why: { kind: 'similar', n: similar.length, withGuess: true } };
    return { min: r5(med), why: { kind: 'similar', n: similar.length, withGuess: false } };
  }
  if (fromGuess) {
    const learned = samples.filter(x => x.guess).length >= MIN_SAMPLES;
    return { min: r5(fromGuess), why: { kind: 'guess', mult: learned ? m : null } };
  }
  if (samples.length >= MIN_SAMPLES) return { min: r5(median(samples.map(x => x.actual))), why: { kind: 'typical' } };
  return { min: DEFAULT_TASK, why: { kind: 'first' } };
}
