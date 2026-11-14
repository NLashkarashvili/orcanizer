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
        <span className="og-trail">{[0, 1, 2, 3, 4].map(i => <i key={i} style={{ animationDelay: `${-i * 0.09}s` }} />)}</span>
        <span className="og-loop"><span className="og-orca"><Orca size={78} pose="swim" /></span></span>
      </div>
      <div className="og-text">{copy.week.orcanizing}</div>
    </div>
  );
}
