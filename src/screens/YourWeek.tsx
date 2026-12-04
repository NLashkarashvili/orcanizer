import { useState, type ReactNode } from 'react';
import { DayParts, MonthDots, TimeBreakdown, TimeBudget } from '../components/Insights';
import { Star } from '../components/Orca';
import { Orcanizing } from '../components/Orcanizing';
import { YourYear } from './YourYear';
import { Faces, WeekStrip } from '../components/WeekBits';
import { copy, PEAK_EMOJI } from '../copy/en';
import { engine } from '../insights/engine';
import { timeBreakdown } from '../insights/breakdown';
import { monthBudget } from '../insights/month';
import { shapeOf } from '../insights/life';
import { PARTS, partOfDay, partsOfDay } from '../insights/week';
import type { WeekReview } from '../insights/week';
import type { Actions } from '../store/actions';
import { daysAgo, today } from '../lib/dates';
import { fmt } from '../lib/format';
import { dayNum, goalsNudge, weekIdx } from '../store/state';
import type { AppState, Task } from '../store/types';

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

/** Today, in order: what got done in each part of the day (empty parts left out), with the time each took. */
function DayLog({ tasks }: { tasks: Task[] }) {
  const parts = copy.week.parts;
  return (
    <div className="daylog">
      <div className="dp-title">{copy.week.day.logTitle}</div>
      {PARTS.map(p => {
        const here = tasks.filter(t => t.doneHour != null && partOfDay(t.doneHour) === p);
        if (!here.length) return null;
        return (
          <div key={p} className="dl-part">
            <div className="dl-h"><span aria-hidden="true">{PEAK_EMOJI[p]}</span> {parts.names[p]} <small>{parts.hours[p]}</small></div>
            {here.map(t => {
              const m = t.actual || t.assumed || 0;
              return <div key={t.id} className="dl-i"><span>{t.title}</span>{m >= 1 && <small>{fmt(m)}</small>}</div>;
            })}
          </div>
        );
      })}
    </div>
  );
}

type View = 'day' | 'week' | 'month' | 'year';

export function YourWeek({ state, actions, onOpenGoals, onSetupDay, start = 'day' }: {
  state: AppState; actions: Actions; onOpenGoals: () => void; onSetupDay?: () => void; start?: 'day' | 'week';
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [moreIdeas, setMoreIdeas] = useState(false);
  const [view, setView] = useState<View>(start);   // today first, then the week
  const n = dayNum(state);

  const header = (title: string, lead: string) => (
    <>
      <div className="viewhead">
        <h2>{view === 'month' ? copy.week.month.title(monthBudget(state).label) : view === 'day' ? copy.week.day.title : title}</h2>
        <div className="seg" role="tablist">
          {(['day', 'week', 'month'] as const).map(v => (
            <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{copy.week.views[v]}</button>
          ))}
        </div>
      </div>
      <p className="lead">{view === 'month' ? copy.week.month.lead : view === 'day' ? copy.week.day.lead : lead}</p>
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
    const key = today(), d = state.days[key];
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
        <Tiles tiles={tiles} />
        {doneToday.length === 0
          ? <p className="lead">{copy.week.day.empty}</p>
          : <>
              <TimeBreakdown b={timeBreakdown(state, key, key)} onGroup={actions.setGroup} />
              <DayLog tasks={doneToday} />
            </>}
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
  const thisWeekHours = state.tasks.filter(t => t.done && t.doneDate && t.doneDate >= from && t.doneHour != null).map(t => t.doneHour as number);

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
