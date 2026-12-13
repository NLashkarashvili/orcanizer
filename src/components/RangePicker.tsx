import { useState } from 'react';
import { copy } from '../copy/en';
import { dateKey, daysAgo, today } from '../lib/dates';
import type { Period } from '../insights/period';

const short = (k: string) => new Date(`${k}T12:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** Pick dates the obvious way: a From box and a To box above a small calendar. The box that's lit is the one a tapped day fills;
 * after From, it moves on to To. Then one button shows those days. Days ahead of today can't be picked. */
export function RangePicker({ value, onPick }: { value: Period; onPick: (p: Period) => void }) {
  const c = copy.week.year;
  const [from, setFrom] = useState(value.from);
  const [to, setTo] = useState(value.to > today() ? today() : value.to);
  const [which, setWhich] = useState<'from' | 'to'>('from');
  const [month, setMonth] = useState(() => { const d = new Date(`${value.from}T12:00`); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const now = today();
  const first = (month.getDay() + 6) % 7;                    // weeks start on Monday
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const keys = Array.from({ length: count }, (_, i) => dateKey(new Date(month.getFullYear(), month.getMonth(), i + 1)));
  const isThisMonth = month.getFullYear() === new Date().getFullYear() && month.getMonth() === new Date().getMonth();
  const step = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const tap = (k: string) => {
    if (which === 'from') { setFrom(k); if (k > to) setTo(k); setWhich('to'); }
    else if (k < from) { setFrom(k); }   // a day before From: it becomes the new From
    else setTo(k);
  };
  const jump = (k: string) => { const d = new Date(`${k}T12:00`); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); };
  // Typed (or chosen with the phone's own date wheel): any day, any year, no tapping through months.
  const typed = (w: 'from' | 'to', k: string) => {
    if (!k || k > now) return;
    if (w === 'from') { setFrom(k); if (k > to) setTo(k); } else { setTo(k); if (k < from) setFrom(k); }
    jump(k);
  };
  const box = (w: 'from' | 'to', label: string, k: string) => (
    <label className={`rp-box ${which === w ? 'on' : ''}`} onClick={() => setWhich(w)}>
      <small>{label}</small>
      <input type="date" value={k} max={now} aria-label={label} onFocus={() => setWhich(w)} onChange={e => typed(w, e.target.value)} />
    </label>
  );
  // Quick picks for longer looks back
  const y = new Date().getFullYear();
  const quick: [string, string, string][] = [
    [c.quick.days30, daysAgo(29), now],
    [c.quick.months3, daysAgo(90), now],
    [c.quick.thisYear, `${y}-01-01`, now],
    [c.quick.lastYear, `${y - 1}-01-01`, `${y - 1}-12-31`],
  ];
  return (
    <div className="rp" role="group" aria-label={c.custom}>
      <div className="rp-quick">
        {quick.map(([label, f, t]) => (
          <button key={label} type="button" className={from === f && to === t ? 'on' : ''} onClick={() => onPick({ from: f, to: t })}>{label}</button>
        ))}
      </div>
      <div className="rp-boxes">{box('from', c.from, from)}<span aria-hidden="true">→</span>{box('to', c.to, to)}</div>
      <div className="rp-hint">{which === 'from' ? c.pickFirst : c.pickLast}</div>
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
      <button type="button" className="cta rp-go" onClick={() => onPick({ from, to })}>{c.showDays(from === to ? short(from) : `${short(from)} – ${short(to)}`)}</button>
    </div>
  );
}
