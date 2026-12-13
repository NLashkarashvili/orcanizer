import { useState } from 'react';
import { copy } from '../copy/en';
import { dateKey, today } from '../lib/dates';
import type { Period } from '../insights/period';

/** A small month calendar: tap the first day, then the last. Days ahead of today can't be picked. */
export function RangePicker({ value, onPick }: { value: Period; onPick: (p: Period) => void }) {
  const c = copy.week.year;
  const [month, setMonth] = useState(() => { const d = new Date(`${value.to}T12:00`); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [start, setStart] = useState<string | null>(null);   // first tap, waiting for the second
  const now = today();
  const first = (month.getDay() + 6) % 7;                    // weeks start on Monday
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const keys = Array.from({ length: count }, (_, i) => dateKey(new Date(month.getFullYear(), month.getMonth(), i + 1)));
  const isThisMonth = month.getFullYear() === new Date().getFullYear() && month.getMonth() === new Date().getMonth();
  const step = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const from = start ?? value.from, to = start ?? value.to;
  const tap = (k: string) => {
    if (!start) { setStart(k); return; }
    onPick(k < start ? { from: k, to: start } : { from: start, to: k });
    setStart(null);
  };
  return (
    <div className="rp" role="group" aria-label={c.custom}>
      <div className="rp-head">
        <button type="button" aria-label={c.prevMonth} onClick={() => step(-1)}>‹</button>
        <b>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b>
        <button type="button" aria-label={c.nextMonth} disabled={isThisMonth} onClick={() => step(1)}>›</button>
      </div>
      <div className="rp-grid">
        {c.weekLetters.map((l, i) => <span key={i} className="rp-wd">{l}</span>)}
        {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
        {keys.map((k, i) => {
          const inside = k >= from && k <= to, end = k === from || k === to;
          return (
            <button key={k} type="button" disabled={k > now} aria-pressed={inside}
              className={`${inside ? 'in' : ''} ${end ? 'end' : ''} ${k === now ? 'now' : ''}`} onClick={() => tap(k)}>{i + 1}</button>
          );
        })}
      </div>
      <div className="rp-hint">{start ? c.pickLast : c.pickFirst}</div>
    </div>
  );
}
