import { useState, type ReactNode } from 'react';
import { DayParts, MonthDots, TimeBreakdown, TimeBudget } from '../components/Insights';
import { Star } from '../components/Orca';
import { Orcanizing } from '../components/Orcanizing';
import { Backfill, BACKFILL_DAYS } from '../components/Backfill';
import { YourYear } from './YourYear';
import { Faces, WeekStrip } from '../components/WeekBits';
import { copy } from '../copy/en';
import { engine } from '../insights/engine';
import { timeBreakdown } from '../insights/breakdown';
import { monthBudget } from '../insights/month';
import { shapeOf } from '../insights/life';
import { partsOfDay, workedHours } from '../insights/week';
import type { WeekReview } from '../insights/week';
import type { Actions } from '../store/actions';
import { dateKey, daysAgo, today } from '../lib/dates';
import { fmt } from '../lib/format';
import { dayNum, goalsNudge, weekIdx } from '../store/state';
import type { AppState } from '../store/types';

/** The week's three headline numbers, shared by the review and Orca's summary popup. */
export function weekTiles(r: WeekReview): [ReactNode, string][] {
  const t = copy.week.tiles;
  return [[r.done, t.finished], [<>{r.stars} <Star on size={18} /></>, t.stars], [r.done ? t.pace(r.sweet) : t.paceSoon, t.paceLabel]];
}

const Tiles = ({ tiles }: { tiles: [ReactNode, string][] }) => (
  <div className="tiles">
    {tiles.map(([value, label], i) => (
      <div key={label} className="tile" style={{ animationDelay: `${i * 0.05}s` }}><b>{value}</b><span>{label}</span></div>
    ))}
  </div>
);

type View = 'day' | 'week' | 'month' | 'year';

export function YourWeek({ state, actions, onOpenGoals, onSetupDay, start = 'day' }: {
  state: AppState; actions: Actions; onOpenGoals: () => void; onSetupDay?: () => void; start?: 'day' | 'week';
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [moreIdeas, setMoreIdeas] = useState(false);
  const [view, setView] = useState<View>(start);   // today first, then the week
  const [dayKey, setDayKey] = useState(today);     // the day the Day view shows: today, or an earlier one
  const [removing, setRemoving] = useState<string | null>(null);   // removing a logged item takes two taps
  const n = dayNum(state);

  const header = (title: string, lead: string) => (
    <>
      <div className="viewhead">
        <h2>{view === 'month' ? copy.week.month.title(monthBudget(state).label) : view === 'day' ? copy.week.day.title : title}</h2>
        <div className="seg" role="tablist">
          {(['day', 'week', 'month'] as const).map(v => (
            <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => { setView(v); if (v === 'day') setDayKey(today()); }}>{copy.week.views[v]}</button>
          ))}
        </div>
      </div>
      {view !== 'day' && <p className="lead">{view === 'month' ? copy.week.month.lead : lead}</p>}
    </>
  );

  // Looking back further: its own page, reached from the link under the week (and the month), with a way back.
  if (view === 'year') return (
    <>
      <button className="lookback-back" onClick={() => { setView('day'); scrollTo(0, 0); }}>‹ {copy.week.title}</button>
      <h2 className="lookback-h">{copy.week.year.title}</h2>
      <p className="lead">{copy.week.year.lead}</p>
      <YourYear state={state} actions={actions} />
    </>
  );
  const lookBack = (
    <button className="lookback" onClick={() => { setView('year'); scrollTo(0, 0); }}>
      <span aria-hidden="true">⏳</span><span>{copy.week.year.link}</span><i aria-hidden="true">›</i>
    </button>
  );

  if (view === 'day') {
    const key = dayKey > today() ? today() : dayKey, d = state.days[key], isToday = key === today();
    const shift = (n: number) => { const x = new Date(`${key}T12:00`); x.setDate(x.getDate() + n); setDayKey(dateKey(x)); };
    // Back to the first day, or a week for filling in (also before you started using Orcanizer), whichever is earlier.
    const canAdd = key >= daysAgo(BACKFILL_DAYS);
    const first = state.startDate && state.startDate < daysAgo(BACKFILL_DAYS) ? state.startDate : daysAgo(BACKFILL_DAYS);
    const dayLabel = isToday ? copy.week.day.today : copy.week.day.on(key);
    const doneToday = state.tasks.filter(t => t.done && t.doneDate === key);
    const t = copy.week.tiles;
    const tiles: [ReactNode, string][] = [
      [doneToday.length, t.finished],
      [fmt(d?.worked ?? 0), copy.week.day.spent],
      [<>{d?.star ? 1 : 0} <Star on size={18} /></>, t.stars],
    ];
    const reviewedWeek = weekIdx(n) - 1;
    return (
      <>
        {n > 7 && state.orcanizedWeek !== reviewedWeek && <Orcanizing what="week" onDone={() => actions.markOrcanized(reviewedWeek)} />}
        {header('', '')}
        {/* Step back through earlier days, and forward again up to today */}
        <div className="daynav">
          <button type="button" aria-label={copy.week.day.prev} title={copy.week.day.prev} disabled={key <= first} onClick={() => shift(-1)}>‹</button>
          <span>{copy.week.day.label(key, isToday)}</span>
          <button type="button" aria-label={copy.week.day.next} title={copy.week.day.next} disabled={isToday} onClick={() => shift(1)}>›</button>
        </div>
        <Tiles tiles={tiles} />
        {doneToday.length === 0 && canAdd && !isToday && <Backfill key={key} dayLabel={dayLabel} compact={false} onLog={(title, m, hour) => actions.logDone(title, m, key, hour)} />}
        {doneToday.length === 0
          ? (isToday || !canAdd) && <p className="lead">{isToday ? copy.week.day.empty : copy.week.day.emptyPast}</p>
          : <>
              <TimeBreakdown b={timeBreakdown(state, key, key)} onGroup={actions.setGroup} />
              <DayParts parts={partsOfDay(workedHours(doneToday))} peak={null} />
            </>}
        {/* An earlier day's finished things, so a mistake can be taken back (today's are on Today) */}
        {!isToday && doneToday.length > 0 && (
          <div className="dayfinished">
            <div className="donehead">{copy.week.day.list}</div>
            {doneToday.map(x => (
              <div key={x.id} className="doneitem" onClick={() => setRemoving(removing === x.id ? null : x.id)}>
                <span className="tick">✓</span><span>{x.title}</span><small>{fmt(x.actual)}</small>
                {removing === x.id && <button type="button" className="undo" onClick={e => { e.stopPropagation(); actions.removeLogged(x.id); setRemoving(null); }}>{copy.week.day.remove}</button>}
              </div>
            ))}
          </div>
        )}
        {doneToday.length > 0 && canAdd && <Backfill key={key} dayLabel={dayLabel} compact onLog={(title, m, hour) => actions.logDone(title, m, key, hour)} />}
        {!canAdd && <p className="bf-note">{copy.week.backfill.tooLong}</p>}
        {/* How the day felt, like the week's question: optional, and it can be changed */}
        <div className="mood">
          <span>{isToday ? copy.week.day.feel : copy.week.dayFeel(key)}</span>
          <Faces value={d?.mood} onPick={v => actions.setDayFeel(key, v)} />
        </div>
        {lookBack}
      </>
    );
  }

  if (view === 'month') {
    const b = monthBudget(state);
    const thisMonth = today().slice(0, 7);
    const t = copy.week.tiles;
    const tiles: [ReactNode, string][] = [[b.finished, t.finished], [<>{b.starred} <Star on size={18} /></>, t.stars]];
    if (b.guessN >= 3) tiles.push([t.mult(b.mult), t.multLabel]);
    if (b.goalSteps) tiles.push([b.goalSteps, t.goalsLabel]);
    return (
      <>
        {state.orcanizedMonth !== thisMonth && <Orcanizing what="month" onDone={() => actions.markMonthOrcanized(thisMonth)} />}
        {header('', '')}
        <TimeBudget b={b} hasFixed={!!(shapeOf(state.profile)?.work || shapeOf(state.profile)?.study)} onEdit={onSetupDay} />
        <Tiles tiles={tiles.slice(0, 3)} />
        <TimeBreakdown b={timeBreakdown(state, `${today().slice(0, 7)}-01`, today())} onGroup={actions.setGroup} />
        <MonthDots days={state.days} />
        {lookBack}
      </>
    );
  }

  const chart = (end: number, caption: ReactNode = copy.week.chartCaption) => (
    <div className="stripcard">
      <WeekStrip days={state.days} end={end} picked={picked} onPick={k => setPicked(picked === k ? null : k)} />
      {picked && (
        <div className="mood inset">
          <span>{copy.week.dayFeel(picked)}</span>
          <Faces value={state.days[picked]?.mood} onPick={v => { actions.setDayFeel(picked, v); setPicked(null); }} />
          <button type="button" className="seeday" onClick={() => { setDayKey(picked); setView('day'); setPicked(null); scrollTo(0, 0); }}>{copy.week.day.see}</button>
        </div>
      )}
      <div className="cap">{caption}</div>
    </div>
  );

  const feel = (week: number) => {
    const mood = state.weeks[week]?.mood;
    return (
      <div className="mood">
        <span>{mood ? copy.week.weekFelt(mood) : copy.week.weekFeelAsk}</span>
        <Faces value={mood} onPick={v => actions.setWeekFeel(week, v)} />
      </div>
    );
  };

  const from = daysAgo(6);
  const thisWeekHours = workedHours(state.tasks.filter(t => t.done && t.doneDate && t.doneDate >= from));

  if (n <= 7) {
    return (
      <>
        {header(copy.week.title, copy.week.discoveryLead)}
        {chart(0)}
        <DayParts parts={partsOfDay(thisWeekHours)} peak={null} />
        <TimeBreakdown b={timeBreakdown(state, from, today())} onGroup={actions.setGroup} />
        {n >= 6 && feel(weekIdx(n))}
        <p className="lead" style={{ marginTop: 16 }}>{copy.week.timerTip}</p>
        {lookBack}
      </>
    );
  }

  const r = engine.weekReview(state);
  const [tip, ...otherTips] = r.tips;
  const reviewed = weekIdx(n) - 1;

  return (
    <>
      {state.orcanizedWeek !== reviewed && <Orcanizing what="week" onDone={() => actions.markOrcanized(reviewed)} />}
      {header(copy.week.title, copy.week.reviewLead)}
      {goalsNudge(state) && !state.goalsSeen && <button className="banner sun" onClick={onOpenGoals}>{copy.week.goalsOpen}</button>}

      {chart(1, r.bestMood ? copy.week.feltBest(r.bestDays, r.bestMood) : copy.week.chartCaption)}

      <Tiles tiles={weekTiles(r)} />
      <DayParts parts={r.parts} peak={r.peak} />
      <TimeBreakdown b={timeBreakdown(state, daysAgo(7), daysAgo(1))} onGroup={actions.setGroup} />

      {feel(weekIdx(n) - 1)}

      <div className="tip">
        <div className="tiplabel">{copy.week.nextWeek}</div>
        {copy.week.tip(tip)}
      </div>
      {otherTips.length > 0 && (moreIdeas
        ? otherTips.map((t, i) => <div key={i} className="tip">{copy.week.tip(t)}</div>)
        : <button className="moreideas" onClick={() => setMoreIdeas(true)}>{copy.week.moreIdeas(otherTips.length)}</button>)}
      {lookBack}
    </>
  );
}
