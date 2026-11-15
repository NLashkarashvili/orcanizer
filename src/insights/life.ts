import { sum } from '../lib/format';

/** What fills someone's weekdays. Any mix is allowed (e.g. uni + a part-time job). */
export type Life = 'fulltime' | 'parttime' | 'school' | 'uni';
export const LIVES: Life[] = ['fulltime', 'parttime', 'school', 'uni'];

/*
 * Orca's starting guess for how much room a day has for your list, before it has learned your real pace.
 * Round numbers on purpose (not a study): a 16-hour awake day, minus everyday life (meals, body care),
 * minus a chores allowance, minus fixed hours on weekdays. What's left is your own time; about 60% of it
 * goes to your list and about 40% stays for rest and fun (the 60/40 rule). No ceiling: open days get more room.
 */
const AWAKE = 16 * 60;
/** Meals, body care, getting ready. */
export const EVERYDAY = 150;
/** Chores and errands. Chore tasks you add use this first, so they don't eat into your list. */
export const CHORES = 90;
/** Fixed weekday hours, including getting there. Self-study and homework belong on the list. */
const FIXED: Record<Life, number> = { fulltime: 9 * 60, parttime: 4.5 * 60, school: 7 * 60, uni: 4 * 60 };
/** The share of your own time kept for rest and fun. */
export const REST_SHARE = 0.4;
/** There is always at least an hour for your list. */
const MIN_ROOM = 60;
/** For people who skipped the question (and everyone from before it existed). */
export const UNKNOWN_ROOM = 4 * 60;

export const isWeekend = (key: string) => [0, 6].includes(new Date(`${key}T12:00`).getDay());

/** Work and study are one choice each (a job, and maybe studying too). */
export const KIND: Record<Life, 'work' | 'study'> = { fulltime: 'work', parttime: 'work', school: 'study', uni: 'study' };

/** How a 16-hour awake day splits up: fixed hours, everyday life, chores, room for your list, and rest & fun. */
export function lifeDay(life: Life[] | undefined, weekend: boolean) {
  const fixed = weekend || !life ? 0 : sum(life, l => FIXED[l]);
  const own = Math.max(0, AWAKE - EVERYDAY - CHORES - fixed);
  const list = life ? Math.max(MIN_ROOM, Math.round((own * (1 - REST_SHARE)) / 15) * 15) : UNKNOWN_ROOM;
  // On very full days the minimum hour for your list comes out of everyday life.
  const everyday = Math.max(0, Math.min(EVERYDAY, AWAKE - fixed - CHORES - list));
  return { fixed, everyday, chores: CHORES, list, rest: Math.max(0, AWAKE - fixed - everyday - CHORES - list) };
}

/** Room for your own list on a given day, from what fills your weekdays. */
export function lifeRoom(life: Life[] | undefined, dayKey: string): number {
  return lifeDay(life, isWeekend(dayKey)).list;
}

/** Tasks that look like chores or errands, so they can use the chores allowance first. */
const CHORE = /\b(laundry|dishes|wash(ing)? up|clean(ing)?|tidy(ing)?|vacuum(ing)?|hoover(ing)?|mop(ping)?|dust(ing)?|groceries|grocery|food shop(ping)?|cook(ing)?|meal prep|iron(ing)?|bins?|trash|rubbish|recycling|chores?|errands?|pay bills?|water (the )?plants|change (the )?sheets)\b/i;
export const isChore = (title: string) => CHORE.test(title);
