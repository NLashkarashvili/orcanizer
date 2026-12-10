import { useState } from 'react';
import { copy, PEAK_EMOJI } from '../copy/en';
import { PARTS, type PartOfDay } from '../insights/week';
import { parseTime } from '../lib/format';
import { BLOCK_HOUR } from './Sheets';

/** Fill in something already done on the day being looked at (today or an earlier day). */
export function Backfill({ dayLabel, onLog }: { dayLabel: string; onLog: (title: string, minutes: number, hour?: number) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [took, setTook] = useState('');
  const [part, setPart] = useState<PartOfDay | null>(null);
  const minutes = parseTime(took, false);
  const c = copy.week.backfill;
  if (!open) return <button type="button" className="bf-open" onClick={() => setOpen(true)}>{c.open(dayLabel)}</button>;
  return (
    <form className="backfill" onSubmit={e => {
      e.preventDefault();
      if (!title.trim() || !minutes) return;
      onLog(title.trim(), minutes, part ? BLOCK_HOUR[part] : undefined);
      setTitle(''); setTook(''); setPart(null);
    }}>
      <div className="bf-h">{c.title(dayLabel)}</div>
      <div className="bf-row">
        <input autoFocus value={title} onChange={e => setTitle(e.target.value)} placeholder={c.what} aria-label={c.what} />
        <input className="bf-took" value={took} onChange={e => setTook(e.target.value)} placeholder={c.took} aria-label={c.tookLabel} inputMode="text" />
      </div>
      <div className="tc-when" role="group" aria-label={copy.timeCheck.when}>
        <span>{copy.timeCheck.when}</span>
        {PARTS.map(p => (
          <button key={p} type="button" aria-pressed={part === p} className={part === p ? 'on' : ''} onClick={() => setPart(part === p ? null : p)}>
            <i aria-hidden="true">{PEAK_EMOJI[p]}</i>{copy.week.parts.names[p]}
          </button>
        ))}
      </div>
      <div className="bf-actions">
        <button type="button" className="bf-close" onClick={() => setOpen(false)}>{c.done}</button>
        <button className="bf-add" disabled={!title.trim() || !minutes}>{c.add}</button>
      </div>
    </form>
  );
}
