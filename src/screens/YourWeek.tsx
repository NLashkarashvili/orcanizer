import { useRef, useState, type ReactNode } from 'react';
import { DayParts, TimeBreakdown } from '../components/Insights';
import { Star } from '../components/Orca';
import { Orcanizing } from '../components/Orcanizing';
import { Logo } from '../components/Logo';
import { Backfill, BACKFILL_DAYS } from '../components/Backfill';
import { YourYear } from './YourYear';
import { Faces, WeekStrip } from '../components/WeekBits';
import { copy } from '../copy/en';
import { engine } from '../insights/engine';
import { timeBreakdown } from '../insights/breakdown';
import { partsOfDay, workedHours } from '../insights/week';
import type { WeekReview } from '../insights/week';
import type { Actions } from '../store/actions';
import { dateKey, daysAgo, today, weekDays } from '../lib/dates';
import { fmt } from '../lib/format';
import { dayNum, goalsNudge, GOALS_ON, weekIdx } from '../store/state';
import type { AppState } from '../store/types';

/** The week's three headline numbers, shared by the review and Orca's summary popup. */
export function weekTiles(r: WeekReview): [ReactNode, string][] {
  const t = copy.week.tiles;
  const tiles: [ReactNode, string][] = [[r.done, t.finished], [r.done ? t.pace(r.sweet) : t.paceSoon, t.paceLabel]];
  if (GOALS_ON) tiles.splice(1, 0, [<>{r.goalMoves} <Star on size={18} /></>, t.goalSteps]);
  return tiles;
}

const Tiles = ({ tiles }: { tiles: [ReactNode, string][] }) => (
  <div className="tiles">
    {tiles.map(([value, label], i) => (
      <div key={label} className="tile" style={{ animationDelay: `${i * 0.05}s` }}><b>{value}</b><span>{label}</span></div>
    ))}
  </div>
);

type View = 'day' | 'week' | 'year';

export function YourWeek({ state, actions, onOpenGoals, start = 'day' }: {
  state: AppState; actions: Actions; onOpenGoals: () => void; start?: 'day' | 'week';
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [view, setView] = useState<View>(start);   // today first, then the week
  const [dayKey, setDayKey] = useState(today);     // the day the Day view shows: today, or an earlier one
  const [removing, setRemoving] = useState<string | null>(null);
  const [activity, setActivity] = useState('all');
  const [thinks, setThinks] = useState(false);   // 'Orca thinks': closed until tapped
  const cardRef = useRef<HTMLDivElement>(null);   // the week chart: everything, or one activity   // removing a logged item takes two taps
  const n = dayNum(state);

  const header = (title: string, lead: string) => (
    <>
      <div className="viewhead">
        <h2>{view === 'day' ? copy.week.day.title : title}</h2>
        <div className="seg" role="tablist">
          {(['day', 'week'] as const).map(v => (
            <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => { setView(v); if (v === 'day') setDayKey(today()); }}>{copy.week.views[v]}</button>
          ))}
        </div>
      </div>
      {view !== 'day' && <p className="lead">{lead}</p>}
    </>
  );

  // Looking back further (a month, a year, any dates): its own page, reached from the link at the bottom, with a way back.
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
      ...(GOALS_ON ? [[<>{doneToday.filter(x => x.goalId).length} <Star on size={18} /></>, t.goalSteps] as [ReactNode, string]] : []),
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
              {canAdd && <Backfill key={key} dayLabel={dayLabel} compact onLog={(title, m, hour) => actions.logDone(title, m, key, hour)} />}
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

  // The week in one card: time each day on top; below, where it went. Tapping an activity shows its days above.
  const weekCard = (from: string, to: string, end: number, caption: ReactNode = copy.week.chartCaption) => {
    const keys = weekDays(end).map(d => d.key);
    const b = timeBreakdown(state, from, to);
    const act = b.items.find(a => a.id === activity);
    const perDay = keys.map(k => {
      const day = timeBreakdown(state, k, k), it = act ? day.items.find(i => i.id === act.id) : undefined;
      return act ? { m: it?.minutes ?? 0, over: Math.max(0, it?.balance ?? 0) } : { m: day.total, over: Math.max(0, day.balance ?? 0) };
    });
    const values = Object.fromEntries(keys.map((k, i) => [k, perDay[i].m]));
    const overs = Object.fromEntries(keys.map((k, i) => [k, perDay[i].over]));
    return (
      <div className="stripcard weekcard" ref={cardRef}>
        <div className="sc-head"><b>{act ? `${act.emoji} ${act.name}` : copy.week.activity.title}</b></div>
        <WeekStrip days={state.days} end={end} picked={picked} onPick={k => setPicked(picked === k ? null : k)} values={values} show={fmt} quiet overs={overs} />
        {picked && (
          <div className="mood inset">
            <span>{copy.week.dayFeel(picked)} <small className="wc-daytime">{fmt(values[picked] ?? 0)}{(overs[picked] ?? 0) > 5 && <b className="over"> +{fmt(overs[picked])}</b>}</small></span>
            <Faces value={state.days[picked]?.mood} onPick={v => { actions.setDayFeel(picked, v); setPicked(null); }} />
            <button type="button" className="seeday" onClick={() => { setDayKey(picked); setView('day'); setPicked(null); scrollTo(0, 0); }}>{copy.week.day.see}</button>
          </div>
        )}
        <div className="cap">{caption}</div>
        <TimeBreakdown b={b} onGroup={actions.setGroup} selected={act?.id ?? null} onSelect={id => { setActivity(id ?? 'all'); cardRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); }} />
      </div>
    );
  };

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
        {weekCard(from, today(), 0)}
        <DayParts parts={partsOfDay(thisWeekHours)} peak={null} />
        {n >= 6 && feel(weekIdx(n))}
        <p className="lead" style={{ marginTop: 16 }}>{copy.week.timerTip}</p>
        {lookBack}
      </>
    );
  }

  const r = engine.weekReview(state);
  const tips = r.tips;
  const reviewed = weekIdx(n) - 1;

  return (
    <>
      {state.orcanizedWeek !== reviewed && <Orcanizing what="week" onDone={() => actions.markOrcanized(reviewed)} />}
      {header(copy.week.title, copy.week.reviewLead)}
      {GOALS_ON && goalsNudge(state) && !state.goalsSeen && <button className="banner sun" onClick={onOpenGoals}>{copy.week.goalsOpen}</button>}
      {/* Orca's suggestions wait behind a small button; open them when you want them */}
      {tips.length > 0 && (thinks
        ? <div className="orcathinks">
            <div className="ot-head"><b><Logo size={22} /> {copy.week.thinks.title}</b><button type="button" onClick={() => setThinks(false)}>{copy.week.thinks.hide}</button></div>
            {tips.map((t, i) => <p key={i}>{copy.week.tip(t)}</p>)}
          </div>
        : <button type="button" className="ot-open" onClick={() => setThinks(true)}><Logo size={22} /> {copy.week.thinks.open(tips.length)}<i aria-hidden="true">›</i></button>)}

      {weekCard(daysAgo(7), daysAgo(1), 1, r.bestMood ? copy.week.feltBest(r.bestDays, r.bestMood) : copy.week.chartCaption)}
      {/* The week in short, at the end: its numbers on one line, its best time, and how it felt */}
      <div className="weeksum">
        <div className="dp-title">{copy.week.inShort}</div>
        <div className="ws-stats">
          {weekTiles(r).map(([v, l]) => <span key={l}><b>{v}</b> {l}</span>)}
          {r.peak && <span>{copy.week.parts.peak(r.peak)}</span>}
        </div>
        {feel(weekIdx(n) - 1)}
      </div>

      {lookBack}
    </>
  );
}
