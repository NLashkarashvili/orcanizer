import { useState, type ReactNode } from 'react';
import { Orca } from '../components/Orca';
import { Faces, WeekStrip } from '../components/WeekBits';
import { copy } from '../copy/en';
import { engine } from '../insights/engine';
import type { WeekReview } from '../insights/week';
import type { Actions } from '../store/actions';
import { dayNum, goalsOpen, weekIdx } from '../store/state';
import type { AppState } from '../store/types';

/** The number tiles shared by the review and Orca's summary popup. */
export function weekTiles(r: WeekReview, limit = 6): [ReactNode, string][] {
  const t = copy.week.tiles;
  const tiles: [ReactNode, string][] = [[r.done, t.finished], [r.stars, t.stars], [t.pace(r.sweet), t.paceLabel]];
  if (r.guessN >= 3) tiles.push([t.mult(r.mult), t.multLabel]);
  if (r.peak) tiles.push([t.peak[r.peak], t.peakLabel]);
  if (r.goalMoves) tiles.push([r.goalMoves, t.goalsLabel]);
  return tiles.slice(0, limit);
}

export function YourWeek({ state, actions, onOpenGoals }: { state: AppState; actions: Actions; onOpenGoals: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [moreIdeas, setMoreIdeas] = useState(false);
  const n = dayNum(state);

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

  if (n <= 7) {
    return (
      <>
        <h2>{copy.week.title}</h2>
        <p className="lead">{copy.week.discoveryLead}</p>
        <div className="hero">
          <span className="mascot"><Orca size={64} /></span>
          <div style={{ flex: 1 }}>
            {copy.week.discoveryHero(n)}
            <div className="dots">{Array.from({ length: 7 }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</div>
          </div>
        </div>
        {chart(0)}
        {n >= 6 && feel(weekIdx(n))}
        <p className="lead" style={{ marginTop: 16 }}>{copy.week.timerTip}</p>
      </>
    );
  }

  const r = engine.weekReview(state);
  const [tip, ...otherTips] = r.tips;

  return (
    <>
      <h2>{copy.week.title}</h2>
      <p className="lead">{copy.week.reviewLead}</p>
      {goalsOpen(state) && !state.goalsSeen && <button className="banner sun" onClick={onOpenGoals}>{copy.week.goalsOpen}</button>}

      {chart(1, r.bestMood ? copy.week.feltBest(r.bestDays, r.bestMood) : copy.week.chartCaption)}

      <div className="tiles">
        {weekTiles(r).map(([value, label], i) => (
          <div key={label} className="tile" style={{ animationDelay: `${i * 0.05}s` }}><b>{value}</b><span>{label}</span></div>
        ))}
      </div>

      {feel(weekIdx(n) - 1)}

      <div className="tip">
        <div className="tiplabel">{copy.week.nextWeek}</div>
        {copy.week.tip(tip)}
      </div>
      {otherTips.length > 0 && (moreIdeas
        ? otherTips.map((t, i) => <div key={i} className="tip">{copy.week.tip(t)}</div>)
        : <button className="moreideas" onClick={() => setMoreIdeas(true)}>{copy.week.moreIdeas(otherTips.length)}</button>)}
    </>
  );
}
