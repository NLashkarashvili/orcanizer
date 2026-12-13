import { useState } from 'react';
import { TimeBreakdown } from '../components/Insights';
import { OrcaThinks } from '../components/OrcaThinks';
import { RangePicker } from '../components/RangePicker';
import { copy } from '../copy/en';
import { categoryOf, findings } from '../insights/analyst';
import { timeBreakdown } from '../insights/breakdown';
import { monthPeriod, type Period } from '../insights/period';
import { today } from '../lib/dates';
import type { Actions } from '../store/actions';
import type { AppState } from '../store/types';


/** The logbook: look anything up. A time frame (this month first) and, if you like, one activity. */
export function YourYear({ state, actions }: { state: AppState; actions: Actions }) {
  const c = copy.week.year;
  const now = new Date();
  const [back, setBack] = useState(0);                       // months back from this one
  const [picking, setPicking] = useState(false);             // own dates instead of a month
  const [calOpen, setCalOpen] = useState(false);             // the little calendar is showing
  const shown = new Date(now.getFullYear(), now.getMonth() - back, 1);
  const [custom, setCustom] = useState<Period>(() => monthPeriod(now.getFullYear(), now.getMonth()));
  const [activity, setActivity] = useState<string>('all');
  const p: Period = picking ? custom : monthPeriod(shown.getFullYear(), shown.getMonth());
  const short = (k: string) => new Date(`${k}T12:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const range = custom.from === custom.to ? short(custom.from) : `${short(custom.from)} – ${short(custom.to)}`;
  const monthName = shown.toLocaleDateString(undefined, { month: 'long', ...(shown.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
  const to = p.to > today() ? today() : p.to;

  const all = timeBreakdown(state, p.from, to);
  const act = activity === 'all' ? null : all.items.find(i => i.id === activity) ?? null;
  const done = state.tasks
    .filter(t => t.done && t.doneDate && t.doneDate >= p.from && t.doneDate <= to && (!act || categoryOf(state, t).id === act.id));
  const lines = findings(state, p.from, to, act?.id ?? null).map(copy.week.year.find);

  return (
    <>
      <h2 className="lookback-h">{c.title}</h2>
      {/* One line: which month, or your own dates. Tapping an activity below narrows Orca's thoughts to it. */}
      <div className="lb-filters">
        {picking
          ? <div className="lb-month lb-range">
              <button type="button" className="lb-rtext" onClick={() => setCalOpen(!calOpen)}>{range}</button>
              <button type="button" aria-label={c.backToMonths} title={c.backToMonths} onClick={() => { setPicking(false); setCalOpen(false); }}>×</button>
            </div>
          : <div className="lb-month" role="group" aria-label={c.frame}>
              <button type="button" aria-label={c.prevMonth} onClick={() => setBack(back + 1)}>‹</button>
              <span aria-live="polite">{monthName}</span>
              <button type="button" aria-label={c.nextMonth} disabled={back === 0} onClick={() => setBack(back - 1)}>›</button>
            </div>}
        <button type="button" className={`lb-cal ${calOpen ? 'on' : ''}`} aria-label={c.custom} title={c.custom} aria-expanded={calOpen} onClick={() => setCalOpen(!calOpen)}>
          {/* a plain calendar outline: the emoji one shows a fixed date (17 July), which reads like a real date */}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" />
          </svg>{c.dates}
        </button>
      </div>
      {calOpen && <RangePicker value={picking ? custom : p} onPick={r => { setCustom(r); setPicking(true); setCalOpen(false); }} />}

      {!done.length ? <p className="lead" style={{ marginTop: 12 }}>{c.empty}</p> : <>
        <OrcaThinks lines={lines} />
        <TimeBreakdown b={all} onGroup={actions.setGroup} bare slim selected={act?.id ?? null} onSelect={id => setActivity(id ?? 'all')} />
      </>}
    </>
  );
}
