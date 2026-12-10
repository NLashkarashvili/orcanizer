import { useState } from 'react';
import { DayParts, TimeBreakdown } from '../components/Insights';
import { OrcaThinks } from '../components/OrcaThinks';
import { copy } from '../copy/en';
import { categoryOf, findings } from '../insights/analyst';
import { timeBreakdown } from '../insights/breakdown';
import { monthPeriod, type Period } from '../insights/period';
import { partsOfDay, workedHours } from '../insights/week';
import { today } from '../lib/dates';
import { fmt } from '../lib/format';
import type { Actions } from '../store/actions';
import type { AppState } from '../store/types';

type Preset = 'month' | 'last' | 'custom';
const SHOWN = 30;   // the finished list shows this many, then 'more'

/** The logbook: look anything up. A time frame (this month first) and, if you like, one activity. */
export function YourYear({ state, actions }: { state: AppState; actions: Actions }) {
  const c = copy.week.year;
  const now = new Date(), prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const [preset, setPreset] = useState<Preset>('month');
  const [custom, setCustom] = useState<Period>(() => monthPeriod(now.getFullYear(), now.getMonth()));
  const [activity, setActivity] = useState<string>('all');
  const [more, setMore] = useState(false);
  const p: Period = preset === 'month' ? monthPeriod(now.getFullYear(), now.getMonth()) : preset === 'last' ? monthPeriod(prev.getFullYear(), prev.getMonth()) : custom;
  const to = p.to > today() ? today() : p.to;

  const all = timeBreakdown(state, p.from, to);
  const act = activity === 'all' ? null : all.items.find(i => i.id === activity) ?? null;
  const b = act ? { ...all, items: [act], total: act.minutes, balance: act.balance } : all;
  const done = state.tasks
    .filter(t => t.done && t.doneDate && t.doneDate >= p.from && t.doneDate <= to && (!act || categoryOf(state, t).id === act.id))
    .sort((x, y) => (y.doneDate! < x.doneDate! ? -1 : y.doneDate! > x.doneDate! ? 1 : y.ts - x.ts));
  const lines = findings(state, p.from, to, act?.id ?? null).map(copy.week.year.find);
  const day = (k: string) => new Date(`${k}T12:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <>
      <h2 className="lookback-h">{c.title}</h2>
      <div className="lb-filters">
        <div className="frames" role="radiogroup" aria-label={c.frame}>
          {(['month', 'last', 'custom'] as Preset[]).map(k => (
            <button key={k} role="radio" aria-checked={preset === k} className={preset === k ? 'on' : ''} onClick={() => setPreset(k)}>
              {k === 'month' ? c.thisMonth : k === 'last' ? c.lastMonth : c.custom}
            </button>
          ))}
        </div>
        <select className="lb-act" value={act?.id ?? 'all'} aria-label={c.activity} onChange={e => setActivity(e.target.value)}>
          <option value="all">{copy.week.activity.all}</option>
          {all.items.map(i => <option key={i.id} value={i.id}>{i.emoji} {i.name}</option>)}
        </select>
      </div>
      {preset === 'custom' && (
        <div className="frame-dates">
          <label>{c.from}<input type="date" value={custom.from} max={custom.to} onChange={e => e.target.value && setCustom({ ...custom, from: e.target.value })} /></label>
          <label>{c.to}<input type="date" value={custom.to} min={custom.from} onChange={e => e.target.value && setCustom({ ...custom, to: e.target.value })} /></label>
        </div>
      )}

      {!done.length ? <p className="lead" style={{ marginTop: 12 }}>{c.empty}</p> : <>
        <OrcaThinks lines={lines} />
        <TimeBreakdown b={b} onGroup={actions.setGroup} bare />
        <DayParts parts={partsOfDay(workedHours(done))} peak={null} />
        <div className="lb-list">
          <div className="dp-title">{c.finishedList}</div>
          {(more ? done : done.slice(0, SHOWN)).map(t => (
            <div key={t.id} className="lb-item"><span className="tick">✓</span><span className="lb-t">{t.title}</span><small>{day(t.doneDate!)}{t.actual >= 1 ? ` · ${fmt(t.actual)}` : ''}</small></div>
          ))}
          {!more && done.length > SHOWN && <button type="button" className="bd-more" onClick={() => setMore(true)}>{copy.week.breakdown.more(done.length - SHOWN)}</button>}
        </div>
      </>}
    </>
  );
}
