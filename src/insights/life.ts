import { sum } from '../lib/format';

/*
 * The shape of someone's days, from sign-up: work, study, and regular things like the gym.
 * Orca uses it for its first guess of how much room each day has for the list, before it has
 * learned the real pace. Everything has a sensible default and can be changed any time.
 */

export type WorkKind = 'fulltime' | 'parttime';
export type StudyKind = 'school' | 'uni';
/** Older profiles stored only these kinds. */
export type Life = WorkKind | StudyKind;

/**
 * `double` is Orca mode: doing two things at once (reading on the commute, a podcast at the gym),
 * so that time also counts as room for the list.
 */
export interface Work { kind: WorkKind; hours: number; commute: number; inList: boolean; double?: boolean }
export interface Study { kind: StudyKind; hours: number; travel: number; double?: boolean }
/** Something done regularly, e.g. the gym 3× a week for an hour. */
export interface Routine { id: string; name: string; emoji: string; minutes: number; perWeek: number; double?: boolean }
/** `restShare`: how much of your own time is kept for rest & fun (dragged by the user; default 40%). */
/** `chores`: minutes a day kept for chores & errands (default none: they don't happen every day, so you add them like anything else). */
/** `everyday`: minutes a day for meals & getting ready (default 2h30). */
export interface DayShape { work?: Work; study?: Study; routines: Routine[]; restShare?: number; chores?: number; everyday?: number }
/** The chores allowance a day keeps. */
export const choresOf = (shape: DayShape | undefined) => shape?.chores ?? 0;
/** The most it can keep. */
export const CHORES_MAX = 120;

/** Defaults for a new choice (all minutes). */
export const WORK_DEFAULTS: Record<WorkKind, Omit<Work, 'kind'>> = {
  fulltime: { hours: 8 * 60, commute: 60, inList: false },
  parttime: { hours: 4 * 60, commute: 30, inList: false },
};
export const STUDY_DEFAULTS: Record<StudyKind, Omit<Study, 'kind'>> = {
  school: { hours: 6.5 * 60, travel: 30 },
  uni: { hours: 4 * 60, travel: 60 },
};
export const ROUTINE_PRESETS: Omit<Routine, 'id'>[] = [
  { name: 'Gym', emoji: '🏋️', minutes: 60, perWeek: 3 },
  { name: 'Sport', emoji: '⚽', minutes: 90, perWeek: 1 },
  { name: 'Yoga', emoji: '🧘', minutes: 45, perWeek: 2 },
  { name: 'Music', emoji: '🎸', minutes: 45, perWeek: 2 },
  { name: 'Language', emoji: '🗣️', minutes: 60, perWeek: 1 },
  { name: 'Volunteer', emoji: '🤝', minutes: 120, perWeek: 1 },
  { name: 'Clubs', emoji: '🎲', minutes: 90, perWeek: 1 },
  { name: 'School run', emoji: '🚸', minutes: 30, perWeek: 5 },
];

const AWAKE = 16 * 60;
/** Meals, body care, getting ready: the usual time, and how far it can be changed. */
const EVERYDAY = 150;
export const EVERYDAY_RANGE = [30, 300] as const;
export const everydayOf = (shape: DayShape | undefined) => shape?.everyday ?? EVERYDAY;
/** The share of your own time kept for rest and fun, and never less than an hour. */
export const REST_SHARE = 0.4;
/** How far the rest & fun share can be dragged. */
export const REST_RANGE = [0.2, 0.7] as const;
const MIN_REST = 60;
/** There is always at least an hour for your list. */
const MIN_ROOM = 60;
/** For people who skipped the question (and everyone from before it existed). */
export const UNKNOWN_ROOM = 4 * 60;

export const isWeekend = (key: string) => [0, 6].includes(new Date(`${key}T12:00`).getDay());

/** Read the day shape from a profile, including older profiles that only stored the kinds. */
export function shapeOf(profile: { day?: DayShape; life?: Life[] } | null | undefined): DayShape | undefined {
  if (profile?.day) return profile.day;
  if (!profile?.life) return undefined;
  const work = profile.life.find((l): l is WorkKind => l === 'fulltime' || l === 'parttime');
  const study = profile.life.find((l): l is StudyKind => l === 'school' || l === 'uni');
  return {
    work: work ? { kind: work, ...WORK_DEFAULTS[work] } : undefined,
    study: study ? { kind: study, ...STUDY_DEFAULTS[study] } : undefined,
    routines: [],
  };
}

/**
 * How a 16-hour awake day splits up. Work, study and travel only on weekdays; regular things like the gym
 * are spread across the week. What's left is your own time: about 60% for your list, about 40% for rest & fun.
 * Work hours count as list time when work tasks live in the list, and Orca-mode time (reading on the commute,
 * a podcast at the gym) counts twice: as what it is, and as room for the list.
 */
export function lifeDay(shape: DayShape | undefined, weekend: boolean) {
  const work = !weekend && shape?.work ? shape.work : undefined;
  const study = !weekend && shape?.study ? shape.study : undefined;
  const workHours = work?.hours ?? 0, studyHours = study?.hours ?? 0;
  const travel = (work?.commute ?? 0) + (study?.travel ?? 0);
  // An average over the week, so to the nearest 15 minutes: nobody's day has 26 minutes of gym in it.
  const perDay = (rs: Routine[]) => Math.round(sum(rs, r => r.minutes * r.perWeek) / 7 / 15) * 15;
  const routines = perDay(shape?.routines ?? []);
  const chores = choresOf(shape);
  const own = Math.max(0, AWAKE - everydayOf(shape) - chores - workHours - studyHours - travel - routines);
  let list: number, rest: number;
  if (!shape) { list = UNKNOWN_ROOM; rest = Math.max(0, own - list); }
  else {
    rest = Math.min(own, Math.max(MIN_REST, own * (shape.restShare ?? REST_SHARE)));
    const most = own >= MIN_ROOM + MIN_REST ? own - MIN_REST : own;   // rounding never takes the hour of rest
    const awake = Math.max(0, AWAKE - chores - workHours - studyHours - travel - routines);   // and a very full day has no more than what's left of it
    list = Math.min(awake, Math.max(MIN_ROOM, Math.min(most, Math.round((own - rest) / 15) * 15)));
    rest = Math.max(0, own - list);
  }
  // On very full days the minimum hour for your list comes out of everyday life.
  const everyday = Math.max(0, Math.min(everydayOf(shape), AWAKE - workHours - studyHours - travel - routines - chores - list - rest));
  // Work lives in its own block on Today (its time set aside), so it never adds to the list's room.
  const workInList = false;
  return {
    work: workHours, study: studyHours, travel, routines, everyday, chores, list, rest, workInList,
    /** Room for the list: your own share, plus work hours when work tasks are planned here.
     *  (Orca mode is now set on a task, not here: old `double` switches no longer add time.) */
    room: list + (workInList ? workHours : 0),
  };
}

/** Room for your list on a given day. */
export function lifeRoom(shape: DayShape | undefined, dayKey: string): number {
  return lifeDay(shape, isWeekend(dayKey)).room;
}

/** Tasks that look like chores or errands, so they can use the chores allowance first. */
const CHORE = /\b(laundry|dishes|wash(ing)? up|clean(ing)?|tidy(ing)?|vacuum(ing)?|hoover(ing)?|mop(ping)?|dust(ing)?|groceries|grocery|food shop(ping)?|cook(ing)?|meal prep|iron(ing)?|bins?|trash|rubbish|recycling|chores?|errands?|water (the )?plants|change (the )?sheets)\b/i;
export const isChore = (title: string) => CHORE.test(title);

/** Looking after yourself day to day (a shower, a bath, getting ready, meals). Part of everyday life, not your list. */
const EVERYDAY_LIFE = /^\s*((take|have|eat) (an? )?)?(shower|bath|getting ready|get ready|skincare|brush(ing)? teeth|breakfast|brunch|lunch|dinner)\s*$/i;   // the whole title, so 'Book dinner with a client' stays a normal task
export const isEveryday = (title: string) => EVERYDAY_LIFE.test(title);
