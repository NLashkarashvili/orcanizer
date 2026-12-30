import { useEffect, useRef, useState } from 'react';
import { Orca, Star } from './Orca';
import { Orca3D } from './orca3d/Orca3D';
import { REVEAL_CANVAS, revealScript } from './orca3d/reveal';

// Four equal waves, so sliding the drawing along by one of them loops without a seam.
const WAVE = 'M0 9 Q10 3 20 9 T40 9 T60 9 T80 9 T100 9 T120 9 T140 9 T160 9 V30 H0 Z';
const Water = ({ back }: { back?: boolean }) => (
  <span className={`ho-water ${back ? 'back' : ''}`}><svg viewBox="0 0 160 30" preserveAspectRatio="none"><path d={WAVE} /></svg></span>
);
/** [left %, top px, size, delay s]: silver stars in the air around Orca, none of them on it. */
const STARS: [number, number, number, number][] = [[10, 62, 13, 0.6], [23, 22, 18, 0], [43, 2, 12, 1.1], [73, 12, 20, 0.4], [87, 56, 14, 0.9]];
/** How many times 3D is tried again before the drawn Orca takes over. */
const TRIES = 3;
const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The list is done: Orca rises out of the rolling water and floats there smiling, stars around it, with
 *  a happy wiggle now and then. The same 3D Orca as the week's celebration; the drawn one stands in for reduced motion or if 3D can't run. */
export function HappyOrca() {
  const [flat, setFlat] = useState(reduceMotion);
  // The phone can take the 3D drawing away for a moment (to save memory, or after sleep): Orca comes back in 3D,
  // and only after a few failed tries does the drawn one take over.
  const [attempt, setAttempt] = useState(0);
  const again = useRef<() => void>(() => {});
  useEffect(() => () => again.current(), []);
  const failed = () => {
    if (attempt >= TRIES) { setFlat(true); return; }
    const retry = () => { if (document.hidden) return; again.current(); setAttempt(attempt + 1); };
    const t = setTimeout(retry, 400);
    document.addEventListener('visibilitychange', retry);   // not while the app is in the background: once it's back
    again.current = () => { clearTimeout(t); document.removeEventListener('visibilitychange', retry); };
  };
  const [script] = useState(() => revealScript(performance.now(), undefined, 9, 0.3));
  return (
    <div className="happyorca" aria-hidden="true">
      {STARS.map(([left, top, size, delay]) => (
        <span key={left} className="ho-star" style={{ left: `${left}%`, top, animationDelay: `-${delay}s` }}><Star on size={size} /></span>
      ))}
      <Water back />
      {flat ? <span className="ho-flat"><Orca size={150} pose="rest" /></span>
        : <Orca3D key={attempt} className="ho-3d" width={REVEAL_CANVAS.width} height={REVEAL_CANVAS.height} view={REVEAL_CANVAS.view} script={script} onFail={failed} />}
      <Water />
    </div>
  );
}
