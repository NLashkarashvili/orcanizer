import { groupKey } from '../insights/breakdown';
import { choresOf, isEveryday, shapeOf, type DayShape } from '../insights/life';
import { isChoreFor } from '../insights/categories';
import { nextOccurrence, quarterOf, timeZone, today, dateKey } from '../lib/dates';
import { uid } from '../lib/format';
import { estimate } from '../insights/estimate';
import { dayOf, emptyState, isBlockTitle, isLongSession, sessionMinutes, stoppedBy, workBlock } from './state';
import type { AppState, FeedbackNote, Repeat, Task } from './types';

/** Apply a change to a copy of the state. */
export type Update = (change: (s: AppState) => void) => void;

const task = (s: AppState, id: string) => s.tasks.find(t => t.id === id);
const goal = (s: AppState, id: string) => s.goals.find(g => g.id === id);

/** Count minutes on a task towards a day (negative to take them back). Chores are noted separately. */
/** Everyday life (meals, getting ready) or one of your routines by name: time Orca has already set aside. */
function isRegular(s: AppState, title: string) {
  const k = title.trim().toLowerCase();
  return isEveryday(title) || !!shapeOf(s.profile)?.routines.some(r => r.name.trim().toLowerCase() === k);
}

function addWork(s: AppState, t: Task, minutes: number, key?: string) {
  if (t.parentId) return;   // inside a block: the block's own time already covers it
  const d = dayOf(s, key);
  d.worked = Math.max(0, d.worked + minutes);
  if (t.fixed) d.fixed = Math.max(0, (d.fixed ?? 0) + minutes);
  else if (choresOf(shapeOf(s.profile)) > 0 && isChoreFor(t.title, s.groups)) d.chores = Math.max(0, (d.chores ?? 0) + minutes);
}

/** Stop the timer and count the session: its real length, or `minutes` when the person corrected it. */
function stopTimer(s: AppState, t: Task, minutes = sessionMinutes(t)) {
  if (!t.startedAt) return;
  // Stopping a block stops the tasks running inside it too.
  if (t.block) s.tasks.forEach(c => { if (c.parentId === t.id && c.startedAt) stopTimer(s, c); });
  if (minutes >= 1 && minutes > (t.longestRun ?? 0)) {
    t.longestRun = minutes;
    t.workedHour = new Date(t.startedAt + (minutes * 60_000) / 2).getHours();
  }
  // Orca mode: only the time that ran alongside another timer is left out (that one counts it). On its own, it counts.
  const now = Date.now(), together = (a: number, b: number) => Math.max(0, now - Math.max(a, b)) / 60000;
  let counted = minutes;
  if (t.orca) {
    const others = s.tasks.filter(x => x.startedAt && x.id !== t.id && !x.orca).map(x => together(x.startedAt!, t.startedAt!));
    const overlap = Math.min(minutes, (t.overlap ?? 0) + Math.max(0, ...others));
    counted = minutes - overlap;
    if (overlap > 0) t.uncounted = (t.uncounted ?? 0) + overlap;
    delete t.overlap;
  } else {
    // Stopping this while an Orca-mode task runs: the time they ran together belongs to this one.
    s.tasks.forEach(o => { if (o.orca && o.startedAt && o.id !== t.id) o.overlap = (o.overlap ?? 0) + together(o.startedAt, t.startedAt!); });
  }
  t.actual += minutes;
  addWork(s, t, counted, dateKey(new Date(t.startedAt)));   // on the day it ran: a timer left on overnight is yesterday's time
  t.startedAt = null;
}

/** Reverse everything `finish` (or logging) did, so finishing again never counts anything twice. */
function reverse(s: AppState, t: Task) {
  const d = dayOf(s, t.doneDate);
  d.done = Math.max(0, d.done - 1);
  if (t.answered) {
    t.actual = Math.max(0, t.actual - t.answered);
    addWork(s, t, -t.answered, t.doneDate);
    t.answered = 0;
  }
  if (t.assumed) { addWork(s, t, -t.assumed, t.doneDate); t.assumed = 0; }
  if (t.msId) {
    const m = goal(s, t.goalId ?? '')?.milestones.find(x => x.id === t.msId);
    if (m) m.done = false;
  }
  if (t.spawnedId) {
    const spawned = task(s, t.spawnedId);
    if (spawned && !spawned.done) s.tasks = s.tasks.filter(x => x.id !== spawned.id);
    t.spawnedId = undefined;
  }
  // Undoing a block brings back the tasks that left it, if nothing happened to them since.
  if (t.block) s.tasks.forEach(c => {
    if (c.fromBlock !== t.id || c.done || c.startedAt || c.actual !== c.inBlock) return;
    c.parentId = t.id; delete c.fromBlock; delete c.inBlock;
  });
  t.done = false; t.doneDate = undefined; t.doneHour = undefined;
  if (!t.longestRun) t.workedHour = undefined;   // it came from the 'When?' answer, which is asked again
  s.samples = s.samples.filter(x => x.id !== t.id);
}

export function makeActions(update: Update) {
  return {
    finishOnboarding: (name: string, day?: DayShape) => update(s => {
      s.profile = { name, timeZone: timeZone(), ...(day ? { day, lifeSince: today() } : {}) }; s.startDate = today();
    }),

    /** Change the shape of the days (a new job, starting uni, a new gym habit). Orca starts learning the new pace afresh. */
    setDay: (day: DayShape) => update(s => { if (s.profile) { s.profile.day = day; delete s.profile.life; s.profile.lifeSince = today(); } }),

    setName: (name: string) => update(s => { if (s.profile && name.trim()) s.profile.name = name.trim().slice(0, 40); }),

    /** Put back a saved copy, replacing everything on this device. */
    replaceAll: (next: AppState) => update(s => {
      for (const k of Object.keys(s)) delete (s as unknown as Record<string, unknown>)[k];
      Object.assign(s, structuredClone(next));
    }),

    /** Forget everything on this device and start again from the welcome screen. */
    startFresh: () => update(s => {
      for (const k of Object.keys(s)) delete (s as unknown as Record<string, unknown>)[k];
      Object.assign(s, emptyState(), { orcaCounted: true, weeksByMonday: true });   // nothing old to repair
    }),

    /** Keep the stored time zone current (e.g. after travelling). */
    syncTimeZone: () => update(s => { if (s.profile && s.profile.timeZone !== timeZone()) s.profile.timeZone = timeZone(); }),

    /** `work`: a work task (emails, a meeting), which goes inside today's Work block if there is one. */
    addTask: (title: string, guess: number | null, fixedIn?: boolean, o: { block?: boolean; work?: boolean } = {}) => update(s => {
      const fixed = fixedIn ?? isRegular(s, title);   // meals, or one of your routines: its time is already set aside
      const block = o.block || isBlockTitle(title);
      const parent = o.work && !block ? workBlock(s) : undefined;
      // Orca learns: a task you did in Orca mode last time (a podcast) starts in Orca mode again.
      const last = [...s.tasks].reverse().find(x => x.title.trim().toLowerCase() === title.trim().toLowerCase());   // tasks are kept in the order they were added
      const orca = !block && !!last?.orca;
      const also = orca ? last?.alsoCat : undefined;   // and what the other thing was
      s.tasks.push({ id: uid(), title, guess, ts: Date.now(), created: today(), done: false, actual: 0, startedAt: null, starDate: null,
        ...(fixed || block ? { fixed: true } : {}), ...(block ? { block: true } : {}), ...(parent ? { parentId: parent.id } : {}), ...(orca ? { orca: true } : {}), ...(also ? { alsoCat: also } : {}) });
      dayOf(s).added++;
    }),

    /** Put a task into a block, or take it out (null). Time already on it stays where it was counted. */
    setBlock: (id: string, parentId: string | null) => update(s => {
      const t = task(s, id), p = parentId ? task(s, parentId) : undefined;
      if (!t || t.block || t.done || t.startedAt || t.actual > 0) return;   // time already counted on its own stays its own
      if (p?.block && !p.done) t.parentId = p.id; else delete t.parentId;
    }),

    /** Something already done: record it as finished with the time it really took (no guess, nothing to plan). */
    logDone: (title: string, minutes: number, key = today(), hour?: number) => update(s => {
      // `key` can be an earlier day: filling in what was done before (backfilling).
      const now = key === today();
      const t: Task = { id: uid(), title, guess: null, ts: now ? Date.now() : new Date(`${key}T12:00`).getTime(), created: key, done: true, actual: minutes, answered: minutes,
        startedAt: null, starDate: null, doneDate: key, doneHour: now ? new Date().getHours() : hour,   // no plan to compare with: never counted as on time or over
        ...(hour != null ? { workedHour: hour } : {}), ...(isRegular(s, title) ? { fixed: true } : {}) };
      s.tasks.push(t);
      const d = dayOf(s, key);
      d.added++; d.done++;
      addWork(s, t, minutes, key);
      if (minutes >= 2 && !t.fixed) s.samples = [...s.samples, { id: t.id, title, guess: null, actual: Math.round(minutes), hour: t.doneHour }];
    }),

    removeTask: (id: string) => update(s => {
      const t = task(s, id);
      // A timer forgotten for hours on a task being thrown away isn't real work: don't count it.
      if (t) stopTimer(s, t, isLongSession(t) ? 0 : undefined);
      s.tasks.forEach(c => { if (c.parentId === id) delete c.parentId; });   // a removed block's tasks stay, on the list
      s.tasks = s.tasks.filter(x => x.id !== id);
    }),

    /** One star per day: starring a task un-stars the others. */
    /** Start a timer. A task inside a block runs alongside its block (a meeting during work); anything else stops. */
    play: (id: string) => update(s => {
      for (const r of stoppedBy(s, id)) stopTimer(s, r);
      const t = task(s, id);
      if (t) { t.startedAt = Date.now(); s.focusOpen = true; }
    }),

    /** `minutes` replaces the session's length when the person said how long they really worked. */
    pause: (id: string, minutes?: number) => update(s => {
      const t = task(s, id);
      if (t) stopTimer(s, t, minutes);
      s.focusOpen = false;
    }),

    /** Correct the total time on a task that isn't finished yet; the day's work follows. */
    setTime: (id: string, total: number) => update(s => {
      const t = task(s, id);
      if (!t || t.done || t.startedAt || total < 0) return;
      const add = total - t.actual;
      t.actual = total;
      addWork(s, t, add);
    }),

    setFocusOpen: (open: boolean) => update(s => { s.focusOpen = open; }),

    /** Orca mode on or off: do this alongside something else. */
    toggleOrca: (id: string) => update(s => {
      const t = task(s, id);
      if (!t || t.done) return;
      if (t.orca) { delete t.orca; delete t.alsoCat; } else t.orca = true;
    }),

    /** Orca mode: what the other thing is (an activity), or nothing to log. */
    setAlso: (id: string, cat: string | null) => update(s => {
      const t = task(s, id);
      if (!t) return;
      if (cat) t.alsoCat = cat; else delete t.alsoCat;
    }),

    /** Mark done. `addMinutes` comes from the "how long did it take?" answer. */
    /** `day`: the day it was really done, when that was earlier (a timer left on since yesterday). */
    finish: (id: string, addMinutes: number | null = null, hour?: number, day = today()) => update(s => {
      const t = task(s, id);
      if (!t) return;
      if (hour != null) t.workedHour = hour;   // what they said beats a guess from a short or stray timer session
      stopTimer(s, t);
      s.focusOpen = false;
      t.estimate = estimate(s.samples, t).min;
      if (addMinutes) { t.actual += addMinutes; t.answered = addMinutes; addWork(s, t, addMinutes, day); }
      else if (t.actual < 2) {
        // Skipped "how long did it take?": assume Orca's estimate was spent, so the time budget stays honest.
        t.assumed = estimate(s.samples, t).min;
        addWork(s, t, t.assumed, day);
      }
      t.done = true; t.doneDate = day; t.doneHour = day === today() ? new Date().getHours() : t.workedHour;
      if (t.block) s.tasks.forEach(c => {
        if (c.parentId !== t.id || c.done) return;
        stopTimer(s, c);
        // What's left joins the list. Time it already had was part of the block's, so it stays counted there, once.
        if (c.actual > 0) { c.fromBlock = t.id; c.inBlock = c.actual; }
        delete c.parentId;
      });
      const d = dayOf(s, day);
      d.done++;
      if (t.msId) {
        const m = goal(s, t.goalId ?? '')?.milestones.find(x => x.id === t.msId);
        if (m) m.done = true;
      }
      // A new array, never push: predictions are cached per samples array.
      if (t.actual >= 2 && !t.fixed) s.samples = [...s.samples, { id: t.id, title: t.title, guess: t.guess, actual: Math.round(t.actual), hour: t.doneHour }];
      if (t.repeat) {
        const next: Task = { id: uid(), title: t.title, guess: t.guess, ts: Date.now(), created: today(), done: false, actual: 0,
          startedAt: null, starDate: null, repeat: t.repeat, showFrom: nextOccurrence(t.repeat, today()), ...(t.fixed ? { fixed: true } : {}), ...(t.block ? { block: true } : {}), ...(t.orca ? { orca: true } : {}), ...(t.alsoCat ? { alsoCat: t.alsoCat } : {}) };
        s.tasks.push(next);
        t.spawnedId = next.id;
      }
    }),

    /** Off → daily → weekdays → weekly → off. */
    cycleRepeat: (id: string) => update(s => {
      const t = task(s, id);
      if (!t) return;
      const order: (Repeat | null)[] = [null, 'daily', 'weekdays', 'weekly'];
      t.repeat = order[(order.indexOf(t.repeat ?? null) + 1) % order.length];
    }),

    /** Reverse everything `finish` did, so finishing again never counts anything twice. */
    undo: (id: string) => update(s => {
      const t = task(s, id);
      if (t?.done) reverse(s, t);
    }),

    /** Take back something logged by mistake: its time and count leave the day too. */
    removeLogged: (id: string) => update(s => {
      const t = task(s, id);
      if (!t?.done) return;
      const key = t.doneDate;
      reverse(s, t);
      addWork(s, t, -(t.actual - (t.uncounted ?? 0)), key);   // timer time it had, too
      s.tasks = s.tasks.filter(x => x.id !== id);
    }),

    celebrateWeek: (monday: string) => update(s => { s.revealSeen = true; s.celebratedMonday = monday; }),
    markGoalsSeen: () => update(s => { s.goalsSeen = true; }),
    seeOrcaTip: () => update(s => { s.orcaTipSeen = true; }),
    markOrcanized: (monday: string) => update(s => { s.orcanizedMonday = monday; }),
    markMonthOrcanized: (month: string) => update(s => { s.orcanizedMonth = month; }),

    addFeedback: (reaction: FeedbackNote['reaction'] | null, text: string) => update(s => {
      if (!reaction && !text.trim()) return;
      (s.feedback ??= []).push({ id: uid(), ts: Date.now(), ...(reaction ? { reaction } : {}), ...(text.trim() ? { text: text.trim() } : {}) });
    }),

    setWeekFeel: (monday: string, mood: number) => update(s => {
      const w = s.weeks[monday] ?? (s.weeks[monday] = {});
      w.mood = w.mood === mood ? null : mood;
    }),

    setDayFeel: (key: string, mood: number) => update(s => {
      const d = dayOf(s, key);
      d.mood = d.mood === mood ? null : mood;
    }),

    /** Put every task with this title into a group, or take it out (name null). */
    setGroup: (title: string, name: string | null) => update(s => {
      const key = groupKey(title), clean = name?.trim().slice(0, 40);
      s.groups = { ...s.groups };
      if (clean) s.groups[key] = clean; else delete s.groups[key];
    }),

    addGoal: (title: string, emoji: string) => update(s => {
      s.goals.push({ id: uid(), title, emoji, quarter: quarterOf(), milestones: [] });
    }),

    setGoalEmoji: (goalId: string, emoji: string) => update(s => {
      const g = goal(s, goalId);
      if (g) g.emoji = emoji;
    }),

    addMilestone: (goalId: string, title: string, minutes: number | null = null) => update(s => {
      goal(s, goalId)?.milestones.push({ id: uid(), title, done: false, ...(minutes ? { minutes } : {}) });
    }),

    toggleMilestone: (goalId: string, msId: string) => update(s => {
      const m = goal(s, goalId)?.milestones.find(x => x.id === msId);
      if (m) m.done = !m.done;
    }),

    milestoneToToday: (goalId: string, msId: string) => update(s => {
      const m = goal(s, goalId)?.milestones.find(x => x.id === msId);
      if (!m) return;
      s.tasks.push({ id: uid(), title: m.title, guess: m.minutes ?? null, ts: Date.now(), created: today(), done: false, actual: 0,
        startedAt: null, starDate: null, goalId, msId });
      dayOf(s).added++;
    }),

    removeGoal: (goalId: string) => update(s => {
      s.goals = s.goals.filter(g => g.id !== goalId);
      s.tasks.forEach(t => { if (t.goalId === goalId) { t.goalId = null; t.msId = null; } });
    }),
  };
}

export type Actions = ReturnType<typeof makeActions>;
