import type { Milestone } from '../store/types';
import { Orca } from './Orca';

/**
 * A goal as a swim: one bubble per step along the waves. Orca waits at the next step,
 * hopping out of the water like a dolphin, and wears its crown once every step is done.
 */
export function Journey({ steps }: { steps: Milestone[] }) {
  if (!steps.length) return null;
  const n = steps.length;
  const done = steps.filter(m => m.done).length;
  const complete = done === n;
  const x = (i: number) => 7 + (i / n) * 84;                  // % positions; the finish buoy sits at i = n
  const at = complete ? n : steps.findIndex(m => !m.done);

  return (
    <div className="journey" aria-label={`${done} of ${n} steps`}>
      <svg viewBox="0 0 300 20" preserveAspectRatio="none" className="j-water" aria-hidden="true">
        <path d="M0 10 Q 7.5 4 15 10 T 30 10 T 45 10 T 60 10 T 75 10 T 90 10 T 105 10 T 120 10 T 135 10 T 150 10 T 165 10 T 180 10 T 195 10 T 210 10 T 225 10 T 240 10 T 255 10 T 270 10 T 285 10 T 300 10 V 20 H 0 Z" />
      </svg>
      {steps.map((m, i) => (
        <span key={m.id} className={`j-bubble ${m.done ? 'done' : ''}`} style={{ left: `${x(i)}%` }} title={m.title} />
      ))}
      <span className="j-finish" style={{ left: `${x(n)}%` }}>🏁</span>
      <span className={`j-orca ${complete ? 'arrived' : ''}`} style={{ left: `${x(at)}%` }}>
        <Orca size={50} look={complete ? 'crown' : 'plain'} />
        {!complete && <><i className="j-splash s1" /><i className="j-splash s2" /><i className="j-splash s3" /></>}
      </span>
    </div>
  );
}
