import { useState } from 'react';
import { FocusOverlay } from './components/FocusOverlay';
import { OrcaSheet } from './components/OrcaSheet';
import { DaySheet } from './components/DaySheet';
import { shapeOf } from './insights/life';
import { dateKey, today } from './lib/dates';
import { LongRun, TimeCheck, WeekPopup } from './components/Sheets';
import { TabBar, type View } from './components/TabBar';
import { confetti } from './lib/confetti';
import { Goals } from './screens/Goals';
import { Onboarding } from './screens/Onboarding';
import { YourYear } from './screens/YourYear';
import { Today } from './screens/Today';
import { You } from './screens/You';
import { YourWeek } from './screens/YourWeek';
import { isLongSession, running, sessionMinutes, stoppedBy, weekToCelebrate, firstWeek, GOALS_ON, WEEK_SHOW_ON } from './store/state';
import type { Task } from './store/types';
import { useApp, useTick } from './store/useApp';

export default function App() {
  const { state, actions } = useApp();
  const [view, setView] = useState<View>('today');
  const [asking, setAsking] = useState<string | null>(null);
  const [orcaOpen, setOrcaOpen] = useState(false);
  const [longAsk, setLongAsk] = useState<{ id: string; then: (minutes?: number) => void } | null>(null);   // a long timer: count all of it? (for that task, not whichever is running)
  const [weekFirst, setWeekFirst] = useState<string | null>(null);   // Orca's week popup opens that week (its Monday), not the day
  const [dayOpen, setDayOpen] = useState(false);   // the 'your days' sheet   // task waiting for "how long did it take?"
  const active = running(state);
  const longTask = longAsk ? state.tasks.find(t => t.id === longAsk.id) : undefined;
  const now = useTick(active ? 1000 : null);

  if (!state.profile) {
    return <div className="app start"><Onboarding onFinish={(name, day) => { actions.finishOnboarding(name, day); confetti(innerWidth / 2, innerHeight / 3, 30); }} /></div>;
  }

  const go = (v: View, week: string | null = null) => {
    setView(v); setWeekFirst(week);
    if (v === 'goals' && !state.goalsSeen) actions.markGoalsSeen();
    scrollTo(0, 0);
  };

  /** Before stopping a timer that ran for hours in one go, ask whether to count all of it. */
  const stopping = (r: Task | undefined, then: (minutes?: number) => void) => {
    if (r && isLongSession(r)) setLongAsk({ id: r.id, then }); else then();
  };
  const pause = (id: string) => stopping(state.tasks.find(t => t.id === id), m => actions.pause(id, m));
  // Starting a task inside a block leaves the block running; anything else stops first.
  const play = (id: string) => { const r = stoppedBy(state, id)[0]; stopping(r, m => { if (r && m != null) actions.pause(r.id, m); actions.play(id); }); };

  // Timed tasks finish right away; untimed ones ask how long they took first.
  const done = (t: Task) => {
    if (t.startedAt && isLongSession(t)) {
      // After the answer, decide from the corrected time, not the stale task (which still has the long timer on it).
      // They just said how long it took, so don't ask again.
      // Left on since an earlier day: it was done on the day the timer started.
      const ran = dateKey(new Date(t.startedAt)), day = ran < today() ? ran : today();
      setLongAsk({ id: t.id, then: m => { actions.pause(t.id, m); actions.finish(t.id, null, undefined, day); confetti(innerWidth / 2, innerHeight / 2, t.msId ? 36 : 16); } });
      return;
    }
    finishNow(t);
  };
  // Finishing always asks how long it took; a timed task starts from the timer's time, so one tap keeps it.
  const finishNow = (t: Task) => {
    if (t.startedAt) actions.pause(t.id);
    setAsking(t.id);
  };

  const askingTask = asking ? state.tasks.find(t => t.id === asking) : undefined;
  const celebrate = WEEK_SHOW_ON && view === 'today' ? weekToCelebrate(state) : null;
  // With a sheet or the timer over it, the screen behind can't be reached by keyboard, so nothing opens underneath.
  const covered = dayOpen || orcaOpen || !!askingTask || !!longTask?.startedAt || !!(active && state.focusOpen) || celebrate != null;

  return (
    <>
      <div className={view === 'today' ? 'app today' : 'app'} inert={covered}>
        {view === 'today' && <Today state={state} actions={actions} now={now} onDone={done} onPlay={play} onPause={pause} onSetupDay={() => setDayOpen(true)} onOpenOrca={() => go('you')} />}
        {view === 'week' && <YourWeek key={weekFirst ?? 'd'} start={weekFirst ? 'week' : 'day'} week={weekFirst ?? undefined} state={state} actions={actions} onOpenGoals={() => go('goals')} />}
        {view === 'goals' && GOALS_ON && <Goals state={state} actions={actions} />}
        {view === 'logbook' && <YourYear state={state} actions={actions} />}
        {view === 'you' && <You state={state} actions={actions} onSetupDay={() => setDayOpen(true)} onNote={() => setOrcaOpen(true)} />}
        <TabBar view={view} showGoals={GOALS_ON} go={go} />
      </div>

      {active && state.focusOpen && (
        <FocusOverlay task={active} samples={state.samples} now={now}
          onPause={() => pause(active.id)} onDone={() => done(active)} onHide={() => actions.setFocusOpen(false)} />
      )}

      {longAsk && longTask?.startedAt && (
        <LongRun task={longTask} minutes={sessionMinutes(longTask, now)}
          onAnswer={m => { const go = longAsk.then; setLongAsk(null); go(m); }} onCancel={() => setLongAsk(null)} />
      )}

      {askingTask && (
        <TimeCheck task={askingTask} samples={state.samples} onAnswer={(minutes, hour) => {
          // The answer is the whole time. For a timed task it's kept as a correction to the timer's time,
          // so undo puts back exactly what the timer counted and asks again from there.
          const timed = askingTask.actual >= 2;
          actions.finish(askingTask.id, minutes == null ? null : timed ? minutes - askingTask.actual : minutes, hour);
          setAsking(null);
          confetti(innerWidth / 2, innerHeight / 2, askingTask.msId ? 36 : 16);
        }} />
      )}

      {dayOpen && <DaySheet value={shapeOf(state.profile) ?? { routines: [] }} onSave={actions.setDay} onClose={() => setDayOpen(false)} />}
      {orcaOpen && <OrcaSheet notes={state.feedback ?? []} actions={actions} onClose={() => setOrcaOpen(false)} />}

      {celebrate != null && !askingTask && !orcaOpen && (
        <WeekPopup name={state.profile.name} first={firstWeek(state)}
          onShow={() => { actions.celebrateWeek(celebrate); go('week', celebrate); confetti(innerWidth / 2, 120, 30); }} />
      )}
    </>
  );
}
