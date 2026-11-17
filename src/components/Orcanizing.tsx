import { useEffect, useRef, useState } from 'react';
import { copy } from '../copy/en';
import { Orca, Sparkle, Star } from './Orca';
import { Orca3D } from './orca3d/Orca3D';
import { ORBIT_CANVAS, orbitScript } from './orca3d/orbit';

const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A short, playful moment while Orca "prepares" a report: the words on top, and Orca swimming round
 * and round a twinkling silver star (in 3D, passing in front of it and behind it), with bubbles and
 * a few silver sparkles rising, then it all fades away. Once per week / month. The drawn Orca circles
 * until the 3D one is ready, and stays for reduced motion or if 3D can't run here.
 */
export function Orcanizing({ what, onDone }: { what: 'week' | 'month'; onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t = setTimeout(() => done.current(), 2600);
    return () => clearTimeout(t);
  }, []);
  const o = copy.orcanizing;
  const [three, setThree] = useState<'off' | 'loading' | 'ready'>(() => (reduceMotion() ? 'off' : 'loading'));
  return (
    <div className="orcanizing" role="status" aria-label={o.final(what)}>
      <div className="og-captions">
        <span>{o.thinking}</span><span>{o.counting}</span><span>{o.final(what)}</span>
      </div>
      <div className="og-stage" aria-hidden="true">
        <span className="og-star"><Star on size={46} /></span>
        {three !== 'ready' && <span className="og-loop"><span className="og-orca"><Orca size={74} pose="swim" /></span></span>}
        {three !== 'off' && (
          <Orca3D className="og-3d" width={ORBIT_CANVAS.width} height={ORBIT_CANVAS.height} view={ORBIT_CANVAS.view}
            script={orbitScript} onReady={() => setThree('ready')} onFail={() => setThree('off')} />
        )}
        {[[22, 0, 8], [70, 0.8, 6], [46, 1.5, 7]].map(([left, delay, size], i) => (
          <i key={i} className="og-rise" style={{ left: `${left}%`, width: size, height: size, animationDelay: `${delay}s` }} />
        ))}
        {[[34, 0.4, 9], [62, 1.1, 7], [80, 1.7, 8]].map(([left, delay, size], i) => (
          <span key={i} className="og-rise og-glint silver" style={{ left: `${left}%`, animationDelay: `${delay}s` }}><Sparkle size={size} /></span>
        ))}
      </div>
    </div>
  );
}
