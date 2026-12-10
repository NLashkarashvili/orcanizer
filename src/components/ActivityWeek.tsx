import { useState } from 'react';
import { copy } from '../copy/en';
import { timeBreakdown } from '../insights/breakdown';
import { dateKey, dayShort } from '../lib/dates';
import { fmt } from '../lib/format';
import type { AppState } from '../store/types';

/** One activity across the week, day by day: pick an activity, see which days it took time. */
export function ActivityWeek({ state, from, onPickDay }: { state: AppState; from: string; onPickDay: (key: string) => void }) {
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(`${from}T12:00`); d.setDate(d.getDate() + i); return dateKey(d); });
  const perDay = days.map(k => new Map(timeBreakdown(state, k, k).items.map(c => [c.id, c.minutes])));
  const acts = timeBreakdown(state, days[0], days[6]).items;
  const [picked, setPicked] = useState<string | null>(null);
  const c = copy.week.activity;
  if (!acts.length) return null;
  const act = acts.find(a => a.id === picked) ?? acts[0];
  const mins = perDay.map(m => m.get(act.id) ?? 0);
  const max = Math.max(1, ...mins);
  return (
    <div className="actweek">
      <div className="aw-h"><b>{c.title}</b><span>{act.emoji} {fmt(act.minutes)}</span></div>
      <div className="aw-chips" role="tablist" aria-label={c.title}>
        {acts.map(a => (
          <button key={a.id} type="button" role="tab" aria-selected={a.id === act.id} className={a.id === act.id ? 'on' : ''} onClick={() => setPicked(a.id)}>
            <span aria-hidden="true">{a.emoji}</span> {a.name}
          </button>
        ))}
      </div>
      <div className="aw-bars">
        {days.map((k, i) => (
          <button key={k} type="button" className="aw-day" title={c.dayTip(dayShort(k), fmt(mins[i]))} aria-label={c.dayTip(dayShort(k), fmt(mins[i]))} onClick={() => onPickDay(k)}>
            <span className="aw-val">{mins[i] ? fmt(mins[i]) : ''}</span>
            <span className="aw-bar"><i style={{ height: mins[i] ? `${Math.max(6, (mins[i] / max) * 100)}%` : 0 }} /></span>
            <span className="aw-l">{dayShort(k)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
