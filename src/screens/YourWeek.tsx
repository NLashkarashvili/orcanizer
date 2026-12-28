import { useRef, useState, type ReactNode } from 'react';
import { DayParts, TimeBreakdown } from '../components/Insights';
import { CatIcon } from '../components/CatIcon';
import { Orcanizing } from '../components/Orcanizing';
import { OrcaThinks } from '../components/OrcaThinks';
import { Backfill, BACKFILL_DAYS } from '../components/Backfill';
import { Faces, WeekStrip } from '../components/WeekBits';
import { copy } from '../copy/en';
import { engine } from '../insights/engine';
import { timeBreakdown } from '../insights/breakdown';
import { doneHours, partsOfDay } from '../insights/week';
import type { Actions } from '../store/actions';
import { addDays, dateKey, daysAgo, mondayOf, today, weekDays, weekLabel } from '../lib/dates';
import { fmt, fmtHours } from '../lib/format';
import { dayNum, goalsNudge, GOALS_ON, WEEK_SHOW_ON } from '../store/state';
import type { AppState } from '../store/types';

type View = 'day' | 'week';

export function YourWeek({ state, actions, onOpenGoals, start = 'day', week }: {
  state: AppState; actions: Actions; onOpenGoals: () => void; start?: 'day' | 'week';
  /** The week to open on (its Monday), e.g. the one Orca just celebrated; this week by default. */
  week?: string;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [view, setView] = useState<View>(start);   // today first, then the week
  const [dayKey, setDayKey] = useState(today);     // the day the Day view shows: today, or an earlier one
  const [removing, setRemoving] = useState<string | null>(null);
  const [activity, setActivity] = useState('all');
  const [weekMon, setWeekMon] = useState(() => week ?? mondayOf(today()));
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
      {view !== 'day' && lead && <p className="lead">{lead}</p>}
    </>
  );

  if (view === 'day') {
    const key = dayKey > today() ? today() : dayKey, d = state.days[key], isToday = key === today();
    const shift = (n: number) => { const x = new Date(`${key}T12:00`); x.setDate(x.getDate() + n); setDayKey(dateKey(x)); };
    // Back to the first day, or a week for filling in (also before you started using Orcanizer), whichever is earlier.
    const canAdd = key >= daysAgo(BACKFILL_DAYS);
    const first = state.startDate && state.startDate < daysAgo(BACKFILL_DAYS) ? state.startDate : daysAgo(BACKFILL_DAYS);
    const dayLabel = isToday ? copy.week.day.today : copy.week.day.on(key);
    const doneToday = state.tasks.filter(t => t.done && t.doneDate === key);
    const lastMon = addDays(mondayOf(today()), -7);
    const weekToOrcanize = WEEK_SHOW_ON && !!state.startDate && state.startDate <= addDays(lastMon, 6) && state.orcanizedMonday !== lastMon;
    return (
      <>
        {weekToOrcanize && <Orcanizing what="week" onDone={() => actions.markOrcanized(lastMon)} />}
        {header('', '')}
        {/* Step back through earlier days, and forward again up to today */}
        <div className="daynav">
          <button type="button" aria-label={copy.week.day.prev} title={copy.week.day.prev} disabled={key <= first} onClick={() => shift(-1)}>‹</button>
          <span>{copy.week.day.label(key, isToday)}</span>
          <button type="button" aria-label={copy.week.day.next} title={copy.week.day.next} disabled={isToday} onClick={() => shift(1)}>›</button>
        </div>
        {doneToday.length === 0 && canAdd && !isToday && <Backfill key={key} dayLabel={dayLabel} compact={false} onLog={(title, m, hour) => actions.logDone(title, m, key, hour)} />}
        {doneToday.length === 0
          ? (isToday || !canAdd) && <p className="lead">{isToday ? copy.week.day.empty : copy.week.day.emptyPast}</p>
          : <>
              <TimeBreakdown b={timeBreakdown(state, key, key)} onGroup={actions.setGroup} />
              {canAdd && <Backfill key={key} dayLabel={dayLabel} compact onLog={(title, m, hour) => actions.logDone(title, m, key, hour)} />}
              <DayParts parts={partsOfDay(doneHours(doneToday))} peak={null} />
            </>}
        {/* An earlier day's finished things, so something filled in by mistake can be taken back (today has Undo on Today) */}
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
      </>
    );
  }

  // The week in one card: time each day on top; below, where it went. Tapping an activity shows its days above.
  const weekCard = (from: string, to: string, monday: string, caption?: ReactNode) => {
    const keys = weekDays(monday).map(d => d.key).filter(k => k <= to);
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
        {act && <div className="sc-head"><b><CatIcon id={act.id} /> {act.name}</b></div>}
        <WeekStrip days={state.days} monday={monday} picked={picked} onPick={k => setPicked(picked === k ? null : k)} values={values} show={fmtHours} overs={overs} />
        {picked && (
          <div className="mood inset">
            <span>{picked === today() ? copy.week.day.feel : copy.week.dayFeel(picked)} <small className="wc-daytime">{fmt(values[picked] ?? 0)}{(overs[picked] ?? 0) > 5 && <b className="over"> +{fmt(overs[picked])}</b>}</small></span>
            <Faces value={state.days[picked]?.mood} onPick={v => { actions.setDayFeel(picked, v); setPicked(null); }} />
            <button type="button" className="seeday" onClick={() => { setDayKey(picked); setView('day'); setPicked(null); scrollTo(0, 0); }}>{copy.week.day.see}</button>
          </div>
        )}
        {caption && <div className="cap">{caption}</div>}
        <TimeBreakdown b={b} onGroup={actions.setGroup} selected={act?.id ?? null} onSelect={id => { setActivity(id ?? 'all'); cardRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); }} />
      </div>
    );
  };

  const feel = (week: string) => {
    const mood = state.weeks[week]?.mood;
    return (
      <div className="mood">
        <span>{mood ? copy.week.weekFelt(mood) : copy.week.weekFeelAsk(week === mondayOf(today()))}</span>
        <Faces value={mood} onPick={v => actions.setWeekFeel(week, v)} />
      </div>
    );
  };

  // Weeks run Monday to Sunday: this week first, ‹ › to step back to earlier ones (like days).
  const thisMon = mondayOf(today()), sun = addDays(weekMon, 6), isThis = weekMon === thisMon;
  const last = isThis ? today() : sun;
  // As far back as days go: the week you started, or the ones that can still be filled in.
  const fillFrom = daysAgo(BACKFILL_DAYS);
  const firstMon = mondayOf(state.startDate && state.startDate < fillFrom ? state.startDate : fillFrom);
  const r = engine.weekReview(state, weekMon, last);
  const label = isThis ? copy.week.thisWeek : weekMon === addDays(thisMon, -7) ? copy.week.lastWeek : weekLabel(weekMon);
  const lead = !isThis && r.done > 0 ? copy.week.reviewLead : '';

  // The week that just ended gets Orca's short 'orcanizing' moment, once.
  const lastMon = addDays(thisMon, -7);
  const orcanize = WEEK_SHOW_ON && weekMon === lastMon && !!state.startDate && state.startDate <= addDays(lastMon, 6) && state.orcanizedMonday !== lastMon;

  return (
    <>
      {orcanize && <Orcanizing what="week" onDone={() => actions.markOrcanized(lastMon)} />}
      {header(copy.week.title, lead)}
      <div className="daynav">
        <button type="button" aria-label={copy.week.prevWeek} title={copy.week.prevWeek} disabled={weekMon <= firstMon} onClick={() => { setWeekMon(addDays(weekMon, -7)); setPicked(null); }}>‹</button>
        <span>{label}</span>
        <button type="button" aria-label={copy.week.nextWeek} title={copy.week.nextWeek} disabled={isThis} onClick={() => { setWeekMon(addDays(weekMon, 7)); setPicked(null); }}>›</button>
      </div>
      {/* Orca's suggestions wait behind a small button; open them when you want them */}
      {n > 7 && r.done > 0 && <OrcaThinks lines={[
        ...(r.peak ? [copy.week.thinksPeak(r.peak)] : []),
        ...(r.done ? [copy.week.thinksPace(r.sweet)] : []),
        ...r.tips.map(t => copy.week.tip(t)),
      ]} />}
      {GOALS_ON && goalsNudge(state) && !state.goalsSeen && <button className="banner sun" onClick={onOpenGoals}>{copy.week.goalsOpen}</button>}
      {weekCard(weekMon, last, weekMon, r.bestMood ? copy.week.feltBest(r.bestDays, r.bestMood) : undefined)}
      {/* At the end, just how the week felt */}
      {feel(weekMon)}
    </>
  );
}
