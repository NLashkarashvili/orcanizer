import type { Milestone } from '../store/types';
import { copy } from '../copy/en';
import { Orca, Phial } from './Orca';

/** Droplets thrown up when Orca leaves (exit) and dives back into (entry) the water: sideways reach, height, timing. */
const SPLASH: [number, number, string][] = [
  [-14, -16, 'drop-exit'], [-6, -22, 'drop-exit'], [6, -18, 'drop-exit'],
  [-18, -14, 'drop-entry'], [-8, -24, 'drop-entry'], [4, -26, 'drop-entry'], [14, -17, 'drop-entry'], [20, -10, 'drop-entry'],
];

/** Gentle waves, twice as wide as the box so they can drift sideways forever. */
const WAVES = `M0 10 ${Array.from({ length: 40 }, (_, i) => `Q ${i * 15 + 7.5} ${i % 2 ? 16 : 4} ${(i + 1) * 15} 10`).join(' ')} V 20 H 0 Z`;

/** The end of the swim: a small lighthouse on a rock. Its lamp glows softly, and shines out once the goal is done. */
function Lighthouse({ lit }: { lit: boolean }) {
  return (
    <span className={`j-finish ${lit ? 'lit' : ''}`} aria-hidden="true">
      <svg width="26" height="44" viewBox="0 0 26 44">
        <defs>
          <radialGradient id="lh-glow"><stop offset="0" stopColor="var(--phial-light)" stopOpacity=".95" /><stop offset="1" stopColor="var(--phial-light)" stopOpacity="0" /></radialGradient>
          {/* the beams fade out away from the lamp */}
          <linearGradient id="lh-beam-r" gradientUnits="userSpaceOnUse" x1="13" y1="0" x2="42" y2="0"><stop offset="0" stopColor="var(--phial-light)" stopOpacity=".9" /><stop offset="1" stopColor="var(--phial-light)" stopOpacity="0" /></linearGradient>
          <linearGradient id="lh-beam-l" gradientUnits="userSpaceOnUse" x1="13" y1="0" x2="-16" y2="0"><stop offset="0" stopColor="var(--phial-light)" stopOpacity=".9" /><stop offset="1" stopColor="var(--phial-light)" stopOpacity="0" /></linearGradient>
        </defs>
        {lit && <g className="lh-beams"><path d="M13 9.4 L-16 5 Q -17 10.2 -16 15.4 L13 10.6 Z" fill="url(#lh-beam-l)" /><path d="M13 9.4 L42 5 Q 43 10.2 42 15.4 L13 10.6 Z" fill="url(#lh-beam-r)" /></g>}
        <circle className="lh-glow" cx="13" cy="10" r="9" fill="url(#lh-glow)" />
        {/* rock */}
        <path d="M2 44 C 2 38, 5 34.5, 9 34 C 11 33, 16 33, 18 34 C 22 34.5, 25 39, 24.5 44 Z" fill="var(--lh-rock)" />
        <path d="M9 34 C 11 33, 16 33, 18 34 C 16.5 35.5, 11 35.6, 9 34 Z" fill="var(--lh-rock-top)" />
        {/* tower: tapering, with two stripes */}
        <path d="M8.6 34.4 L 10 15 H 16 L 17.4 34.4 C 15 35.2, 11 35.2, 8.6 34.4 Z" fill="var(--lh-tower)" />
        <path d="M9.7 19 H 16.3 L 16.6 23 H 9.4 Z M 9.1 27 H 16.9 L 17.2 31 H 8.8 Z" fill="var(--lh-stripe)" />
        {/* gallery, lantern room and roof */}
        <rect x="8.4" y="13.6" width="9.2" height="1.8" rx=".6" fill="var(--lh-dark)" />
        <rect x="10" y="7.4" width="6" height="6.2" rx="1" fill="var(--lh-lamp)" stroke="var(--lh-dark)" strokeWidth=".9" />
        <path d="M9.2 7.6 L 13 3.4 L 16.8 7.6 Z" fill="var(--lh-dark)" />
        <circle cx="13" cy="2.8" r=".9" fill="var(--lh-dark)" />
      </svg>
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
  // how far Orca has swum, whichever steps were done; at the end it rests just in front of the lighthouse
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
      <span className="j-end" style={{ left: `${x(n)}%` }}><Lighthouse lit={complete} /></span>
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
