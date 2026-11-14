import type { Milestone } from '../store/types';
import { copy } from '../copy/en';
import { Orca } from './Orca';

/** Gentle waves, twice as wide as the box so they can drift sideways forever. */
const WAVES = `M0 10 ${Array.from({ length: 40 }, (_, i) => `Q ${i * 15 + 7.5} ${i % 2 ? 16 : 4} ${(i + 1) * 15} 10`).join(' ')} V 20 H 0 Z`;

/**
 * A goal as a swim: one bubble per step along the waves. Orca waits at the next step,
 * hopping out of the water like a dolphin, and wears its crown once every step is done.
 */
export function Journey({ steps, seed = '' }: { steps: Milestone[]; seed?: string }) {
  if (!steps.length) return null;
  const n = steps.length;
  const done = steps.filter(m => m.done).length;
  const complete = done === n;
  const x = (i: number) => 7 + (i / n) * 84;                  // % positions; the finish buoy sits at i = n
  const at = complete ? n : steps.findIndex(m => !m.done);

  return (
    <div className="journey" aria-label={`${done} of ${n} steps`}>
      <div className="j-water" aria-hidden="true">
        <svg viewBox="0 0 600 20" preserveAspectRatio="none"><path d={WAVES} /></svg>
      </div>
      <div className="j-front" aria-hidden="true">
        <svg viewBox="0 0 600 20" preserveAspectRatio="none"><path d={WAVES} /></svg>
      </div>
      {steps.map((m, i) => (
        <span key={m.id} className={`j-bubble ${m.done ? 'done' : ''}`} style={{ left: `${x(i)}%` }} title={m.title} />
      ))}
      <span className="j-finish" style={{ left: `${x(n)}%` }}>🏁</span>
      <span className={`j-orca ${complete ? 'arrived' : ''} ${x(at) > 55 ? 'say-left' : ''}`} style={{ left: `${x(at)}%` }}>
        <Orca size={60} look={complete ? 'crown' : 'plain'} pose={complete ? 'rest' : 'swim'} />
        {!complete && <>
          <i className="j-splash s1" /><i className="j-splash s2" /><i className="j-splash s3" />
          <i className="j-rise r1" /><i className="j-rise r2" /><i className="j-rise r3" />
        </>}
        <span className="j-say">{copy.goals.cheer(done, n, seed)}</span>
      </span>
    </div>
  );
}
