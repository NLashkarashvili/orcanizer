import { useState } from 'react';
import { DayParts, TimeBreakdown } from '../components/Insights';
import { copy } from '../copy/en';
import { timeBreakdown } from '../insights/breakdown';
import { monthPeriod, periodStats, yearPeriod, type Period } from '../insights/period';
import { today } from '../lib/dates';
import { fmtHours } from '../lib/format';
import type { Actions } from '../store/actions';
import type { AppState } from '../store/types';

type Preset = 'month' | 'this' | 'last' | 'custom';

/** Look back over any time frame, like a bank statement: this year, last year, a month, or dates you pick. */
export function YourYear({ state, actions }: { state: AppState; actions: Actions }) {
  const c = copy.week.year;
  const thisYear = +today().slice(0, 4);
  const [preset, setPreset] = useState<Preset>('month');   // this month first: what the old Month tab showed
  const [custom, setCustom] = useState<Period>(() => monthPeriod(thisYear, new Date().getMonth()));
  const p: Period = preset === 'month' ? monthPeriod(thisYear, new Date().getMonth()) : preset === 'this' ? yearPeriod(thisYear) : preset === 'last' ? yearPeriod(thisYear - 1) : custom;
  const st = periodStats(state, p);
  const max = Math.max(1, ...st.months.map(m => m.worked));
  const shownYear = +p.to.slice(0, 4);

  const tiles: [string | number, string][] = [[st.finished, c.finished], [fmtHours(st.worked), c.worked], [st.starred, c.starred]];
  if (st.goalSteps) tiles.push([st.goalSteps, c.goalSteps]);

  return (
    <>
      <div className="frames" role="radiogroup" aria-label={c.frame}>
        {(['month', 'this', 'last', 'custom'] as Preset[]).map(k => (
          <button key={k} role="radio" aria-checked={preset === k} className={preset === k ? 'on' : ''} onClick={() => setPreset(k)}>
            {k === 'month' ? c.thisMonth : k === 'this' ? c.thisYear(thisYear) : k === 'last' ? c.lastYear(thisYear - 1) : c.custom}
          </button>
        ))}
      </div>
      {preset === 'custom' && (
        <div className="frame-dates">
          <label>{c.from}<input type="date" value={custom.from} max={custom.to} onChange={e => e.target.value && setCustom({ ...custom, from: e.target.value })} /></label>
          <label>{c.to}<input type="date" value={custom.to} min={custom.from} onChange={e => e.target.value && setCustom({ ...custom, to: e.target.value })} /></label>
        </div>
      )}

      <div className="tiles">
        {tiles.map(([v, l], i) => <div key={l} className="tile" style={{ animationDelay: `${i * 0.05}s` }}><b>{v}</b><span>{l}</span></div>)}
      </div>

      <div className="months">
        <div className="dp-title">{c.monthByMonth(shownYear)}</div>
        <div className="months-row">
          {st.months.map(m => {
            const mp = monthPeriod(shownYear, m.month);
            const on = preset === 'custom' && custom.from === mp.from && custom.to === mp.to;
            const label = new Date(shownYear, m.month, 1).toLocaleDateString(undefined, { month: 'short' });
            return (
              <button key={m.month} className={`mo ${on ? 'on' : ''}`} data-tip={c.monthTip(label, fmtHours(m.worked), m.finished)}
                aria-label={c.monthTip(label, fmtHours(m.worked), m.finished)} onClick={() => { setCustom(mp); setPreset('custom'); }}>
                <span className="mo-bar"><i style={{ height: `${(m.worked / max) * 100}%` }} /></span>
                <span className="mo-l">{label.slice(0, 1)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {st.finished === 0 && st.worked === 0
        ? <p className="lead" style={{ marginTop: 12 }}>{c.empty}</p>
        : <>
            <DayParts parts={st.parts} peak={null} />
            <TimeBreakdown b={timeBreakdown(state, p.from, p.to)} onGroup={actions.setGroup} />
          </>}
    </>
  );
}
