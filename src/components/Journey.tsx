import type { Milestone } from '../store/types';
import { copy } from '../copy/en';
import { Orca, Phial, Star } from './Orca';

/** Droplets thrown up when Orca leaves (exit) and dives back into (entry) the water: sideways reach, height, timing. */
const SPLASH: [number, number, string][] = [
  [-14, -16, 'drop-exit'], [-6, -22, 'drop-exit'], [6, -18, 'drop-exit'],
  [-18, -14, 'drop-entry'], [-8, -24, 'drop-entry'], [4, -26, 'drop-entry'], [14, -17, 'drop-entry'], [20, -10, 'drop-entry'],
];

/** Gentle waves, twice as wide as the box so they can drift sideways forever. */
const WAVES = `M0 10 ${Array.from({ length: 40 }, (_, i) => `Q ${i * 15 + 7.5} ${i % 2 ? 16 : 4} ${(i + 1) * 15} 10`).join(' ')} V 20 H 0 Z`;

/** The end of the swim: the silver star, low over the water like an evening star. It shimmers while Orca
 *  swims towards it, and shines out once the goal is done. */
function HorizonStar({ lit }: { lit: boolean }) {
  return (
    <span className={`j-finish ${lit ? 'lit' : ''}`} aria-hidden="true">
      <span className="j-star"><Star on size={24} /></span>
      <i className="j-glimmer" />
    </span>
  );
}

/**
 * A goal as a swim: one bubble per step along the waves, filled in order as steps get done (in any
 * order), so Orca always swims forward when something is finished. Orca waits at the next bubble,
 * hopping out of the water like a dolphin, following a little phial of light that floats on its own just ahead.
 */
export function Journey({ steps, seed = '' }: { steps: Milestone[]; seed?: string }) {
  if (!steps.length) return null;
  const n = steps.length;
  const done = steps.filter(m => m.done).length;
  const complete = done === n;
  const x = (i: number) => 7 + (i / n) * 84;                  // % positions; the finish buoy sits at i = n
  // how far Orca has swum, whichever steps were done; at the end it rests just below the star
  const at = complete ? n - 0.42 : done;

  return (
    <div className="journey" aria-label={`${done} of ${n} steps`}>
      <div className="j-water" aria-hidden="true">
        <svg viewBox="0 0 600 20" preserveAspectRatio="none"><path d={WAVES} /></svg>
      </div>
      <div className="j-front" aria-hidden="true">
        <svg viewBox="0 0 600 20" preserveAspectRatio="none"><path d={WAVES} /></svg>
      </div>
      {steps.map((m, i) => (
        <span key={m.id} className={`j-bubble ${i < done ? 'done' : ''}`} style={{ left: `${x(i)}%` }} />
      ))}
      <span className="j-end" style={{ left: `${x(n)}%` }}><HorizonStar lit={complete} /></span>
      <span className={`j-orca ${complete ? 'arrived' : ''} ${x(at) > 55 ? 'say-left' : ''}`} style={{ left: `${x(at)}%` }}>
        <Orca size={60} pose={complete ? 'rest' : 'swim'} />
        <Phial size={18} className="j-phial" />
        {!complete && <>
          {SPLASH.map(([dx, h, anim], i) => <i key={i} className="j-drop" style={{ ['--dx' as string]: `${dx}px`, ['--h' as string]: `${h}px`, ['--anim' as string]: anim }} />)}
          <i className="j-ring" style={{ ['--anim' as string]: 'ring-exit' }} /><i className="j-ring" style={{ ['--anim' as string]: 'ring-entry' }} />
          <i className="j-rise r1" /><i className="j-rise r2" /><i className="j-rise r3" />
        </>}
        <span className="j-say">{copy.goals.cheer(done, n, seed)}</span>
      </span>
    </div>
  );
}
