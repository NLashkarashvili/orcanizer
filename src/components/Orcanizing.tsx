import { useEffect, useRef } from 'react';
import { copy } from '../copy/en';
import { OrcaThinking } from './OrcaThinking';

/**
 * A short, playful moment while Orca "prepares" a report: Orca thinks, the thought cloud cycles
 * through little icons and the caption changes, then it fades away. Shown once per week / month.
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
      <div className="og-stage" aria-hidden="true">
        {[[24, 0, 9], [48, 0.7, 6], [72, 1.2, 8], [36, 1.7, 5]].map(([left, delay, size], i) => (
          <i key={i} className="og-rise" style={{ left: `${left}%`, width: size, height: size, animationDelay: `${delay}s` }} />
        ))}
        <OrcaThinking size={110}>
          <span className="og-icons">{['📊', '⏱️', '🫧', '✨'].map(e => <span key={e}>{e}</span>)}</span>
        </OrcaThinking>
      </div>
      <div className="og-captions">
        <span>{o.thinking}</span><span>{o.counting}</span><span>{o.final(what)}</span>
      </div>
    </div>
  );
}
