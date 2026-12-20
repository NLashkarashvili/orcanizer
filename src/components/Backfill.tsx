import { useState } from 'react';
import { copy, PEAK_EMOJI } from '../copy/en';
import { PARTS, type PartOfDay } from '../insights/week';
import { parseTime } from '../lib/format';
import { BLOCK_HOUR } from './Sheets';

/** How far back things can be filled in: two weeks, while it's still fresh enough to remember. */
export const BACKFILL_DAYS = 14;

/**
 * Fill in something already done on the day being looked at.
 * An empty day gets the full form as its main content; a day with things on it gets one slim row.
 */
export function Backfill({ dayLabel, compact, onLog }: { dayLabel: string; compact: boolean; onLog: (title: string, minutes: number, hour?: number) => void }) {
  const [title, setTitle] = useState('');
  const [took, setTook] = useState('');
  const [part, setPart] = useState<PartOfDay | null>(null);
  const [open, setOpen] = useState(!compact);   // a day with things on it: just a small ＋ until it's wanted
  const minutes = parseTime(took, false);
  const ok = !!title.trim() && !!minutes;
  const c = copy.week.backfill;
  if (!open) return (
    <div className="bf-plus"><button type="button" aria-label={c.add} title={c.add} onClick={() => setOpen(true)}>＋</button></div>
  );
  return (
    <form className={`backfill ${compact ? 'slim' : ''}`} onSubmit={e => {
      e.preventDefault();
      if (!ok) return;
      onLog(title.trim(), minutes!, part ? BLOCK_HOUR[part] : undefined);
      setTitle(''); setTook(''); setPart(null);
      if (compact) setOpen(false);   // added: fold back to the small ＋
    }} onKeyDown={e => { if (e.key === 'Escape' && compact) setOpen(false); }}>
      {!compact && <div className="bf-h">{c.title(dayLabel)}</div>}
      <div className="bf-row">
        <input value={title} autoFocus={compact} onChange={e => setTitle(e.target.value)} placeholder={compact ? c.more : c.what} aria-label={c.what} />
        <input className="bf-took" value={took} onChange={e => setTook(e.target.value)} placeholder={c.took} aria-label={c.tookLabel} inputMode="text" />
        <button className="bf-add" disabled={!ok} aria-label={c.add}>＋</button>
        {compact && <button type="button" className="bf-x" aria-label={c.close} title={c.close} onClick={() => setOpen(false)}>×</button>}
      </div>
      {(!compact || title.trim()) && (
        <div className="bf-when" role="group" aria-label={copy.timeCheck.when}>
          <span>{c.when}</span>
          {PARTS.map(p => (
            <button key={p} type="button" aria-pressed={part === p} className={part === p ? 'on' : ''} title={copy.week.parts.names[p]}
              aria-label={copy.week.parts.names[p]} onClick={() => setPart(part === p ? null : p)}>{PEAK_EMOJI[p]}</button>
          ))}
        </div>
      )}
    </form>
  );
}
