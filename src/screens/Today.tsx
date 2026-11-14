import { useState } from 'react';
import { AddBar } from '../components/AddBar';
import { Logo } from '../components/Logo';
import { Orca } from '../components/Orca';
import { TaskCard } from '../components/TaskCard';
import { copy } from '../copy/en';
import { budget, layout, remaining } from '../insights/plan';
import { today } from '../lib/dates';
import { sum } from '../lib/format';
import type { Actions } from '../store/actions';
import { DEMO, dayNum, inDiscovery, peekDay } from '../store/state';
import type { AppState, Task } from '../store/types';

const RING = 2 * Math.PI * 24;

export function Today({ state, actions, now, onDone, onOrca }: {
  state: AppState; actions: Actions; now: number; onDone: (task: Task, rect?: DOMRect) => void; onOrca: () => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const d = peekDay(state), B = budget(state.days), L = layout(state, now);
  const planned = d.worked + sum(L.open, t => remaining(t, state.samples, now));
  const over = planned > B.b;
  const doneToday = state.tasks.filter(t => t.done && t.doneDate === today());
  const n = dayNum(state);

  let status;
  if (!L.open.length && !d.worked) status = <><div className="t1">{copy.today.freshTitle}</div><div className="t2">{copy.today.fresh(B.b, B.learned)}</div></>;
  else status = <><div className="t1">{copy.today.planned(planned, B.b)}</div>
    <div className="t2">{!over ? copy.today.fits : inDiscovery(state) ? copy.today.overDiscovery : copy.today.over(planned - B.b)}</div></>;

  const card = (t: Task, later: boolean) => (
    <TaskCard key={t.id} task={t} later={later} samples={state.samples} now={now}
      goal={t.goalId ? state.goals.find(g => g.id === t.goalId) : undefined}
      expanded={expanded === t.id} onToggleExpanded={() => setExpanded(expanded === t.id ? null : t.id)}
      onDone={rect => onDone(t, rect)} onStar={() => actions.toggleStar(t.id)}
      onPlay={() => actions.play(t.id)} onPause={() => actions.pause(t.id)}
      onOpenFocus={() => actions.setFocusOpen(true)} onRemove={() => { actions.removeTask(t.id); setExpanded(null); }}
      onCycleRepeat={() => actions.cycleRepeat(t.id)} />
  );

  return (
    <>
      <header className="top">
        <div>
          <div className="date">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1>{copy.greet(new Date().getHours())}, {state.profile?.name}</h1>
          <div className="orcasays"><span className="mini"><span className="mini-orca"><Orca size={38} pose="swim" /></span><i className="mini-wave" /></span><span>{copy.orcaSays()}</span></div>
        </div>
        <button className="orca" onClick={onOrca} aria-label={copy.orcaSheet.open} title={copy.orcaSheet.open}><Logo size={54} /></button>
      </header>

      {DEMO && <a className="banner sun" href="./" style={{ textDecoration: 'none', color: 'inherit' }}>{copy.today.demo}</a>}
      {inDiscovery(state) && (
        <div className="banner sky">
          {copy.today.discovery(n)}
          <div className="dots">{Array.from({ length: 7 }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</div>
        </div>
      )}

      <div className="budget">
        <svg className={`ring ${over ? 'over' : ''}`} width="56" height="56" viewBox="0 0 56 56" style={{ transform: 'rotate(-90deg)' }}>
          <circle className="track" cx="28" cy="28" r="24" fill="none" strokeWidth="7" />
          <circle className="prog" cx="28" cy="28" r="24" fill="none" strokeWidth="7" strokeLinecap="round"
            strokeDasharray={RING} strokeDashoffset={RING * (1 - Math.min(1, planned / B.b))} />
        </svg>
        <div>{status}</div>
      </div>

      {!L.open.length ? (
        <div className="empty">
          <div className="e">{doneToday.length ? '🎉' : '🫧'}</div>
          {doneToday.length ? copy.today.allClear : copy.today.emptyHint}
        </div>
      ) : (
        <>
          {L.above.map(t => card(t, false))}
          {L.below.length > 0 && <div className="endline">{copy.today.endline}</div>}
          {L.below.map(t => card(t, true))}
        </>
      )}

      {doneToday.length > 0 && (
        <>
          <div className="donehead">{copy.today.doneHead(doneToday.length)}</div>
          {doneToday.map(t => (
            <div key={t.id} className="doneitem" title={copy.today.undoTitle} onClick={() => actions.undo(t.id)}>
              <span className="tick">✓</span>{t.title}
            </div>
          ))}
        </>
      )}

      <AddBar samples={state.samples} onAdd={actions.addTask} />
    </>
  );
}
