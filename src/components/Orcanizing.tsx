import { useEffect, useRef } from 'react';
import { copy } from '../copy/en';
import { Orca } from './Orca';

/** A short, playful moment while Orca "prepares" the week's report: Orca swims in circles, then it fades away. Once per week. */
export function Orcanizing({ onDone }: { onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t = setTimeout(() => done.current(), 1900);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="orcanizing" role="status">
      <div className="og-stage" aria-hidden="true">
        {[[30, 0, 9], [52, 0.6, 6], [70, 1.1, 8], [42, 1.5, 5]].map(([left, delay, size], i) => (
          <i key={i} className="og-rise" style={{ left: `${left}%`, width: size, height: size, animationDelay: `${delay}s` }} />
        ))}
        <span className="og-loop"><span className="og-orca"><Orca size={78} pose="swim" /></span></span>
      </div>
      <div className="og-text">{copy.week.orcanizing}</div>
    </div>
  );
}
