import { useState } from 'react';
import { DayParts, TimeBreakdown } from '../components/Insights';
import { copy } from '../copy/en';
import { timeBreakdown } from '../insights/breakdown';
import { monthPeriod, periodStats, type Period } from '../insights/period';
import { today } from '../lib/dates';
import { fmtHours } from '../lib/format';
import type { Actions } from '../store/actions';
import { GOALS_ON } from '../store/state';
import type { AppState } from '../store/types';

type Preset = 'month' | 'last' | 'custom';

/** Look back: this month, last month, or dates you pick. */
export function YourYear({ state, actions }: { state: AppState; actions: Actions }) {
  const c = copy.week.year;
  const thisYear = +today().slice(0, 4);
  const [preset, setPreset] = useState<Preset>('month');   // this month first: what the old Month tab showed
  const [custom, setCustom] = useState<Period>(() => monthPeriod(thisYear, new Date().getMonth()));
  const now = new Date(), prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const p: Period = preset === 'month' ? monthPeriod(thisYear, now.getMonth()) : preset === 'last' ? monthPeriod(prev.getFullYear(), prev.getMonth()) : custom;
  const st = periodStats(state, p);

  const tiles: [string | number, string][] = [[st.finished, c.finished], [fmtHours(st.worked), c.worked]];
  if (GOALS_ON && st.goalSteps) tiles.push([st.goalSteps, c.goalSteps]);

  return (
    <>
      <div className="frames" role="radiogroup" aria-label={c.frame}>
        {(['month', 'last', 'custom'] as Preset[]).map(k => (
          <button key={k} role="radio" aria-checked={preset === k} className={preset === k ? 'on' : ''} onClick={() => setPreset(k)}>
            {k === 'month' ? c.thisMonth : k === 'last' ? c.lastMonth : c.custom}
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

      {st.finished === 0 && st.worked === 0
        ? <p className="lead" style={{ marginTop: 12 }}>{c.empty}</p>
        : <>
            <DayParts parts={st.parts} peak={null} />
            <TimeBreakdown b={timeBreakdown(state, p.from, p.to)} onGroup={actions.setGroup} />
          </>}
    </>
  );
}
