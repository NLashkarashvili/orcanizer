import { useEffect, useRef } from 'react';
import { copy } from '../copy/en';
import { Orca } from './Orca';

/**
 * A short, playful moment while Orca "prepares" a report: the words on top, and Orca swimming
 * circles around a little icon that keeps changing, then it all fades away. Once per week / month.
 */
export function Orcanizing({ what, onDone }: { what: 'week' | 'month'; onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t = setTimeout(() => done.current(), 2600);
    return () => clearTimeout(t);
  }, []);
  const o = copy.orcanizing;
  return (
    <div className="orcanizing" role="status" aria-label={o.final(what)}>
      <div className="og-captions">
        <span>{o.thinking}</span><span>{o.counting}</span><span>{o.final(what)}</span>
      </div>
      <div className="og-stage" aria-hidden="true">
        <span className="og-icons">{['📊', '⏱️', '🫧', '✨'].map(e => <span key={e}>{e}</span>)}</span>
        <span className="og-loop"><span className="og-orca"><Orca size={74} pose="swim" /></span></span>
        {[[22, 0, 8], [70, 0.8, 6], [46, 1.5, 7]].map(([left, delay, size], i) => (
          <i key={i} className="og-rise" style={{ left: `${left}%`, width: size, height: size, animationDelay: `${delay}s` }} />
        ))}
      </div>
    </div>
  );
}
