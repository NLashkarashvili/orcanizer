import { useEffect, useRef } from 'react';
import { copy } from '../copy/en';
import { OrcaFront } from './OrcaFront';

/** A short, playful moment while Orca "prepares" the week's report: shown once per week, then fades away. */
export function Orcanizing({ onDone }: { onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t = setTimeout(() => done.current(), 1700);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="orcanizing" role="status">
      <div className="og-stage">
        <span className="og-bubble b1" /><span className="og-bubble b2" /><span className="og-bubble b3" /><span className="og-bubble b4" />
        <OrcaFront size={92} className="busy" />
      </div>
      <div className="og-text">{copy.week.orcanizing}</div>
    </div>
  );
}
