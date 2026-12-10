import { useState, type ReactNode } from 'react';
import { copy } from '../copy/en';
import { OrcaSleuth } from './OrcaSleuth';
import { OrcaThinking } from './OrcaThinking';

/** Orca the analyst: findings wait behind 'Orca Thinks…'; tapping the heading folds them away again. */
export function OrcaThinks({ lines }: { lines: ReactNode[] }) {
  const [open, setOpen] = useState(false);
  const c = copy.week.thinks;
  if (!lines.length) return null;
  if (!open) return (
    <button type="button" className="ot-open" onClick={() => setOpen(true)}><OrcaSleuth /> {c.open(lines.length)}<i aria-hidden="true">›</i></button>
  );
  return (
    <div className="orcathinks">
      <button type="button" className="ot-head" aria-expanded="true" onClick={() => setOpen(false)}><b><OrcaSleuth /> {c.found}</b><i aria-hidden="true">⌃</i></button>
      {lines.map((l, i) => <p key={i}>{l}</p>)}
      {/* deeper insights come later: Orca the philosopher is on it */}
      <div className="ot-soon"><OrcaThinking size={30}><span className="ot-q">?</span></OrcaThinking><span>{c.soon}</span></div>
    </div>
  );
}
