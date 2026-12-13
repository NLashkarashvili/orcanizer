import { Orca } from '../components/Orca';
import { useState } from 'react';
import { AddBar } from '../components/AddBar';
import { Logo } from '../components/Logo';
import { ideasFor } from '../components/Suggestions';
import { TaskCard } from '../components/TaskCard';
import { copy } from '../copy/en';
import { budget, layout } from '../insights/plan';
import { shapeOf } from '../insights/life';
import { dateKey, today } from '../lib/dates';
import { fmt } from '../lib/format';
import type { Actions } from '../store/actions';
import { DEMO, GOALS_ON, dayNum, inDiscovery, isLongSession, LONG_SESSION_MIN, peekDay, sessionMinutes, workBlock } from '../store/state';
import type { AppState, Task } from '../store/types';

const RING = 2 * Math.PI * 24;

export function Today({ state, actions, now, onDone, onPlay, onPause, onOrca, onSetupDay, onYou }: {
  state: AppState; actions: Actions; now: number; onDone: (task: Task, rect?: DOMRect) => void;
  onPlay: (id: string) => void; onPause: (id: string) => void; onOrca: () => void; onSetupDay?: () => void; onYou?: () => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [undoing, setUndoing] = useState<string | null>(null);   // undo takes two taps, so a stray tap never puts something back
  const d = peekDay(state), B = budget(state), L = layout(state, now);
  const over = L.below.length > 0;
  // Everything counts here, work and self-care too: what people see should add up.
  // A running timer counts as it goes; a task inside a running block is already part of the block's time.
  // Orca mode counts only while nothing else is running (otherwise that time is already counted).
  const alone = !state.tasks.some(t => t.startedAt && !t.orca && !t.parentId);
  const live = state.tasks.filter(t => t.startedAt && !t.parentId && (!t.orca || alone)).reduce((a, t) => a + Math.min(LONG_SESSION_MIN, sessionMinutes(t, now)), 0);
  // A timer left running for hours (probably forgotten) doesn't keep adding up: Today points it out instead.
  const forgotten = state.tasks.find(t => t.startedAt && isLongSession(t, now));
  const doneMin = d.worked + live, toGo = L.toGo;
  const block = workBlock(state);
  const doneToday = state.tasks.filter(t => t.done && t.doneDate === today());
  const n = dayNum(state);

  let status;
  if (!L.open.length && !d.worked) status = <><div className="t1">{copy.today.freshTitle}</div><div className="t2">{copy.today.fresh(B.b, B.learned)}</div></>;
  else status = <><div className="t1">{copy.today.progress(doneMin, toGo)}</div>
    <div className="t2">{!L.open.length ? copy.today.allDone : !over ? copy.today.fits : inDiscovery(state) ? copy.today.overDiscovery(L.below.length) : copy.today.over(L.below.length)}</div></>;

  const card = (t: Task, later: boolean, inBlock = false) => (
    <TaskCard key={t.id} task={t} later={later} samples={state.samples} now={now} inBlock={inBlock}
      move={inBlock ? { label: copy.today.outOfBlock(state.tasks.find(x => x.id === t.parentId)?.title ?? ''), onMove: () => actions.setBlock(t.id, null) }
        : block && !t.block ? { label: copy.today.intoBlock(block.title), onMove: () => actions.setBlock(t.id, block.id) } : undefined}
      goal={GOALS_ON && t.goalId ? state.goals.find(g => g.id === t.goalId) : undefined}
      expanded={expanded === t.id} onToggleExpanded={() => setExpanded(expanded === t.id ? null : t.id)}
      onDone={rect => onDone(t, rect)}
      onPlay={() => onPlay(t.id)} onPause={() => onPause(t.id)} onSetTime={m => actions.setTime(t.id, m)}
      onOpenFocus={() => actions.setFocusOpen(true)} onRemove={() => { actions.removeTask(t.id); setExpanded(null); }}
      onCycleRepeat={() => actions.cycleRepeat(t.id)} onOrca={() => actions.toggleOrca(t.id)} onAlso={cat => actions.setAlso(t.id, cat)} />
  );

  // A block (Work) is highlighted, with the tasks that belong to it inside.
  const item = (t: Task, later: boolean) => !t.block ? card(t, later) : (
    <div key={t.id} className={`blockwrap ${t.startedAt ? 'on' : ''}`}>
      {card(t, later)}
      <div className="kids">
        {(L.kids[t.id] ?? []).map(k => card(k, later, true))}
        {!L.kids[t.id]?.length && <div className="kids-empty">{copy.today.blockEmpty}</div>}
      </div>
    </div>
  );

  return (
    <>
      <header className="top">
        <div>
          <div className="date">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          {/* Your name opens Your Orca: one tap */}
          <h1><button type="button" className="hello" onClick={onYou} disabled={!onYou} title={copy.tabs.you}>{copy.greet(new Date().getHours())}, {state.profile?.name} <i aria-hidden="true">›</i></button></h1>
        </div>
        <button className="orca" onClick={onOrca} aria-label={copy.orcaSheet.open} title={copy.orcaSheet.open}><Logo size={54} /><span className="logo-bubbles" aria-hidden="true"><i /><i /><i /></span></button>
      </header>
      {/* A clear way in to Your Orca: the tank, your name, your days, your data */}
      {onYou && <button type="button" className="yo-pill" onClick={onYou}><Orca size={30} pose="swim" /><span>{copy.you.doing}</span><i aria-hidden="true">›</i></button>}

      {!DEMO && onSetupDay && !shapeOf(state.profile) && <button className="banner sky" onClick={onSetupDay}>{copy.life.setupBanner}</button>}
      {!DEMO && !state.orcaTipSeen && L.open.length > 0 && (
        <div className="banner sky orcaintro">
          <span>{copy.today.orcaIntro}</span>
          <button type="button" onClick={actions.seeOrcaTip}>{copy.today.orcaIntroOk}</button>
        </div>
      )}
      {forgotten && (
        <div className="banner sun orcaintro" role="status">
          <span>{copy.today.stillRunning(forgotten.title, fmt(sessionMinutes(forgotten, now)), dateKey(new Date(forgotten.startedAt!)) < today())}</span>
          <button type="button" onClick={() => onDone(forgotten)}>{copy.today.itsDone}</button>
          <button type="button" className="ghost" onClick={() => onPause(forgotten.id)}>{copy.today.stopIt}</button>
        </div>
      )}
      {DEMO && <a className="banner sun" href="./" style={{ textDecoration: 'none', color: 'inherit' }}>{copy.today.demo}</a>}
      {inDiscovery(state) && (
        <div className="disc" role="status" aria-label={copy.today.discoveryLabel(n)}>
          <div className="disc-t"><b>{copy.today.discoveryTitle}</b><span>{copy.today.discoveryDay(n)}</span></div>
          <div className="disc-days" aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => <i key={i} className={i < n - 1 ? 'past' : i === n - 1 ? 'now' : ''} />)}
          </div>
        </div>
      )}

      <div className="budget">
        <svg className={`ring ${over ? 'over' : ''}`} width="56" height="56" viewBox="0 0 56 56" style={{ transform: 'rotate(-90deg)' }}>
          <circle className="track" cx="28" cy="28" r="24" fill="none" strokeWidth="7" />
          <circle className="prog" cx="28" cy="28" r="24" fill="none" strokeWidth="7" strokeLinecap="round"
            strokeDasharray={RING} strokeDashoffset={RING * (1 - (doneMin + toGo ? doneMin / (doneMin + toGo) : 0))} />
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
          {L.above.map(t => item(t, false))}
          {L.below.length > 0 && <div className="endline">{copy.today.endline}</div>}
          {L.below.map(t => item(t, true))}
        </>
      )}

      {doneToday.length > 0 && (
        <>
          <div className="donehead">{copy.today.doneHead(doneToday.length)}</div>
          {doneToday.map(t => (
            <div key={t.id} className={`doneitem ${undoing === t.id ? 'asking' : ''}`} title={copy.today.undoTitle} onClick={() => setUndoing(undoing === t.id ? null : t.id)}>
              <span className="tick">✓</span><span className="dt">{t.title}</span>
              {undoing === t.id && <button type="button" className="undo" onClick={e => { e.stopPropagation(); actions.undo(t.id); setUndoing(null); }}>{copy.today.undoBtn}</button>}
            </div>
          ))}
        </>
      )}

      <AddBar samples={state.samples} ideas={DEMO ? [] : ideasFor(state)} onAdd={actions.addTask} onLog={actions.logDone} />
    </>
  );
}
