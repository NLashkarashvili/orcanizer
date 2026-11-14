import { useState, type ReactNode } from 'react';
import { Faces, WeekStrip } from '../components/WeekBits';
import { copy, MOODS, PEAK_EMOJI } from '../copy/en';
import { engine } from '../insights/engine';
import type { Actions } from '../store/actions';
import { dayNum, goalsOpen, weekIdx } from '../store/state';
import type { AppState } from '../store/types';

export function YourWeek({ state, actions, onOpenGoals }: { state: AppState; actions: Actions; onOpenGoals: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const n = dayNum(state);

  const chart = (end: number) => (
    <div className="stripcard">
      <WeekStrip days={state.days} end={end} picked={picked} onPick={k => setPicked(picked === k ? null : k)} />
      {picked && (
        <div className="mood" style={{ boxShadow: 'none', background: 'var(--bg)', marginTop: 12 }}>
          <span>{copy.week.dayFeel(picked)}</span>
          <Faces value={state.days[picked]?.mood} onPick={v => { actions.setDayFeel(picked, v); setPicked(null); }} />
        </div>
      )}
      <div className="cap">{copy.week.chartCaption}</div>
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
          <span className="mascot">🐋</span>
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
  const facts: [string, ReactNode][] = [['✅', copy.week.facts.done(r.done)], ['🎯', copy.week.facts.sweet(r.sweet)]];
  if (r.guessN >= 3) facts.push(['⏱', copy.week.facts.mult(r.mult)]);
  if (r.peak) facts.push([PEAK_EMOJI[r.peak], copy.week.facts.peak(r.peak)]);
  facts.push(['⭐', copy.week.facts.stars(r.stars)]);
  if (r.bestDay) facts.push([MOODS[(state.days[r.bestDay]?.mood ?? 3) - 1][0], copy.week.facts.bestDay(r.bestDay)]);
  if (r.goalMoves) facts.push(['🎯', copy.week.facts.goals(r.goalMoves)]);

  return (
    <>
      <h2>{copy.week.title}</h2>
      <p className="lead">{copy.week.reviewLead}</p>
      {goalsOpen(state) && !state.goalsSeen && <button className="banner sun" onClick={onOpenGoals}>{copy.week.goalsOpen}</button>}
      {chart(1)}
      {facts.map(([emoji, text], i) => (
        <div key={i} className="fact" style={{ animationDelay: `${i * 0.08}s` }}><span className="e">{emoji}</span><div>{text}</div></div>
      ))}
      {feel(weekIdx(n) - 1)}
      <div className="section">{copy.week.nextWeek}</div>
      {r.tips.map((t, i) => <div key={i} className="tip">{copy.week.tip(t)}</div>)}
    </>
  );
}
