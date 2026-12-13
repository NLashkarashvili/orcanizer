import { useState, type ReactNode } from 'react';
import { copy } from '../copy/en';
import { OrcaSleuth } from './OrcaSleuth';
import { OrcaThinking } from './OrcaThinking';

/** Orca the analyst: closed, a peek at the first finding; open, each finding as its own little note. Tap the heading to fold. */
export function OrcaThinks({ lines }: { lines: ReactNode[] }) {
  const [open, setOpen] = useState(false);
  const c = copy.week.thinks;
  if (!lines.length) return null;
  return (
    <div className={`orcathinks ${open ? 'open' : ''}`}>
      <button type="button" className="ot-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <OrcaSleuth size={38} />
        <span className="ot-titles">
          <b>{open ? c.found : c.title}</b>
          {!open && <span className="ot-peek">{lines[0]}</span>}
        </span>
        {!open && lines.length > 1 && <span className="ot-n">{c.more(lines.length - 1)}</span>}
        <i aria-hidden="true">{open ? '⌃' : '›'}</i>
      </button>
      {open && <>
        <ul className="ot-list">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
        {/* deeper insights come later: Orca the philosopher is on it */}
        <div className="ot-soon"><OrcaThinking size={26}><span className="ot-q">?</span></OrcaThinking><span>{c.soon}</span></div>
      </>}
    </div>
  );
}
