import { useEffect, useRef, useState } from 'react';
import { Journey } from '../components/Journey';
import { Orca } from '../components/Orca';
import { QuestDone } from '../components/Quest';
import { copy } from '../copy/en';
import { quarterLabel, quarterOf, weeksToGo } from '../lib/dates';
import { fmt, parseTime } from '../lib/format';
import { stepIdeas } from '../insights/steps';
import { stars } from '../lib/stars';
import type { Actions } from '../store/actions';
import type { AppState, Goal } from '../store/types';

/** Goal icons with a quest feel: target, scroll (study), map (travel), volcano (big challenges), leaf (health),
 *  sail (new beginnings), bow (skills), candle (learning), quill (creative), heart (people). */
const GOAL_EMOJI = ['🎯', '📜', '🗺️', '🌋', '🌿', '⛵', '🏹', '🕯️', '🪶', '💛'];
const MAX_GOALS = 3;

const preload3D = () => {
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const go = () => { import('three').catch(() => {}); import('../components/orca3d/model').catch(() => {}); };
  if ('requestIdleCallback' in window) requestIdleCallback(go); else setTimeout(go, 1500);
};

/** One season (quarter) at a time, at most three goals, each broken into small steps. */
export function Goals({ state, actions }: { state: AppState; actions: Actions }) {
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState(0);
  const q = quarterOf(), year = new Date().getFullYear();
  const goals = state.goals.filter(g => g.quarter === q);
  const [quest, setQuest] = useState<Goal | null>(null);
  // get the 3D Orca ready in the background, so it's there the moment a quest is done
  useEffect(() => { preload3D(); }, []);

  return (
    <>
      <h2 className="sr-only">{copy.goals.title}</h2>
      {/* The season at a glance: when, and the steps taken toward your stars; the quote stays small */}
      <div className="goal-lead">
        <div className="gl-season"><b>{quarterLabel(q)}</b><span>{copy.goals.weeksToGo(weeksToGo())}</span></div>
        <div className="gl-top">
          <span className="gl-art"><Orca size={52} pose="rest" /></span>
          <p className="gl-text">{copy.goals.stepsTaken(goals.reduce((a, g) => a + g.milestones.filter(m => m.done).length, 0))}</p>
        </div>
        <p className="gl-quote">{copy.goals.lead}</p>
      </div>

      {goals.map(g => <GoalCard key={g.id} goal={g} state={state} actions={actions} onComplete={() => setQuest(g)} />)}
      {quest && <QuestDone emoji={quest.emoji} title={quest.title} onClose={() => setQuest(null)} />}

      {goals.length < MAX_GOALS ? (
        <form className="addgoal" onSubmit={e => {
          e.preventDefault();
          if (!title.trim()) return;
          actions.addGoal(title.trim(), GOAL_EMOJI[emoji]);
          setTitle(''); setEmoji(0);
        }}>
          <button type="button" className="emo" title={copy.goals.changeIcon} onClick={() => setEmoji((emoji + 1) % GOAL_EMOJI.length)}>{GOAL_EMOJI[emoji]}</button>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder={goals.length ? copy.goals.addAnother : copy.goals.addFirst} autoComplete="off" />
          <button className="plus" aria-label="Add goal">+</button>
        </form>
      ) : <p className="lead">{copy.goals.enough}</p>}

      <div className="section">{copy.goals.year}</div>
      <div className="year">
        {[1, 2, 3, 4].map(n => {
          const key = `${year}-Q${n}`;
          return (
            <div key={key} className={`q ${key === q ? 'now' : ''}`}>
              <div className="ql">{quarterLabel(key)}</div>
              <div className="qe">{state.goals.filter(g => g.quarter === key).map(g => g.emoji).join(' ') || '·'}</div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function GoalCard({ goal, state, actions, onComplete }: { goal: Goal; state: AppState; actions: Actions; onComplete: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  // Stars stirred up in Orca's wake as it swims on to the next step.
  const stirStars = () => setTimeout(() => {
    const o = card.current?.querySelector('.j-orca')?.getBoundingClientRect();
    if (o) stars(o.left + o.width / 2, o.top + o.height / 2, 8);
  }, 450);
  const [step, setStep] = useState('');
  const [mins, setMins] = useState('');
  const minsRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [showIdeas, setShowIdeas] = useState(false);   // ideas wait behind a small button, so the card stays calm
  const done = goal.milestones.filter(m => m.done).length, total = goal.milestones.length;
  const complete = total > 0 && done === total;
  const onToday = (msId: string) => state.tasks.some(t => t.msId === msId && !t.done);

  return (
    <div ref={card} className={`goal ${complete ? 'complete' : ''}`}>
      <div className="ghead" onClick={() => setOpen(!open)}>
        <button className="gemoji" title={copy.goals.changeIcon} aria-label={copy.goals.changeIcon} onClick={e => {
          e.stopPropagation();   // tapping the icon changes it; it doesn't open the card
          actions.setGoalEmoji(goal.id, GOAL_EMOJI[(GOAL_EMOJI.indexOf(goal.emoji) + 1) % GOAL_EMOJI.length]);
        }}>{goal.emoji}</button>
        <div>
          <div className="gt">{goal.title}</div>
          <div className="gsub">{complete ? copy.goals.complete : total ? copy.goals.steps(done, total) : copy.goals.firstStep}</div>
        </div>
      </div>
      <Journey steps={goal.milestones} seed={goal.id} />
      {goal.milestones.map(m => (
        <div key={m.id} className={`step ${m.done ? 'done' : ''}`}>
          <button className="scheck" aria-label="Step done" onClick={() => {
            actions.toggleMilestone(goal.id, m.id);
            if (m.done) return;
            if (done + 1 === total) onComplete();   // the last step: the quest is over
            else stirStars();
          }}>{m.done ? '✓' : ''}</button>
          <span className="st">{m.title}{m.minutes ? <small className="st-min"> · {fmt(m.minutes)}</small> : null}</span>
          {!m.done && (onToday(m.id)
            ? <span className="ontoday">{copy.goals.onToday}</span>
            : <button className="totoday" onClick={() => actions.milestoneToToday(goal.id, m.id)}>{copy.goals.toToday}</button>)}
        </div>
      ))}
      {!complete && (() => {
        const ideas = stepIdeas(goal.title, goal.milestones.map(m => m.title));
        if (!ideas.length) return null;
        if (!showIdeas) return <button type="button" className="si-open" onClick={() => setShowIdeas(true)}>{copy.goals.ideasOpen}</button>;
        return (
          <div className="stepideas">
            <span className="si-h">{copy.goals.ideas}</span>
            {ideas.map(([t, m]) => (
              <button key={t} type="button" className="si" onClick={() => { setStep(t); setMins(fmt(m)); minsRef.current?.focus(); minsRef.current?.select(); }}>
                {t}
              </button>
            ))}
          </div>
        );
      })()}
      <form className="addstep" onSubmit={e => {
        e.preventDefault();
        if (!step.trim()) return;
        actions.addMilestone(goal.id, step.trim(), parseTime(mins, false));
        setStep(''); setMins('');
      }}>
        <input value={step} onChange={e => setStep(e.target.value)} placeholder={copy.goals.addStep} autoComplete="off" aria-label={copy.goals.addStep} />
        <input ref={minsRef} className="as-min" value={mins} onChange={e => setMins(e.target.value)} placeholder={copy.goals.howLong} title={copy.goals.howLongTitle} aria-label={copy.goals.howLongTitle} autoComplete="off" />
        <button className="as-plus" aria-label={copy.goals.addStep} disabled={!step.trim()}>+</button>
      </form>
      {open && <button className="gremove" onClick={() => actions.removeGoal(goal.id)}>{copy.goals.remove}</button>}
    </div>
  );
}
