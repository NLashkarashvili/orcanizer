/** Dates are stored as local "YYYY-MM-DD" keys, which sort chronologically as strings. */
export const dateKey = (d: Date) => d.toLocaleDateString('en-CA');
export const today = () => dateKey(new Date());
/** Calendar arithmetic (not i × 24h), so daylight-saving changes never skip or repeat a day. */
export const daysAgo = (i: number, from = new Date()) =>
  dateKey(new Date(from.getFullYear(), from.getMonth(), from.getDate() - i, 12));
/** The next day a repeating task should appear, after `fromKey`. */
export function nextOccurrence(repeat: 'daily' | 'weekdays' | 'weekly', fromKey: string): string {
  const d = new Date(`${fromKey}T12:00`);
  d.setDate(d.getDate() + (repeat === 'weekly' ? 7 : 1));
  if (repeat === 'weekdays') while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return dateKey(d);
}
/** The user's IANA time zone, e.g. "Europe/London". */
export const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const dayName = (key: string) => new Date(`${key}T12:00`).toLocaleDateString(undefined, { weekday: 'long' });
export const dayShort = (key: string) => new Date(`${key}T12:00`).toLocaleDateString(undefined, { weekday: 'short' });
const dayLetter =(key: string) => new Date(`${key}T12:00`).toLocaleDateString(undefined, { weekday: 'narrow' });

/** The 7 days ending `end` days before today (end = 0 includes today). */
export function weekDays(end = 0) {
  return Array.from({ length: 7 }, (_, i) => {
    const key = daysAgo(6 - i + end);
    return { key, letter: dayLetter(key) };
  });
}

/** Quarters ("seasons") are keyed like "2026-Q4". */
export const quarterOf = (d = new Date()) => `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`;

export function quarterLabel(q: string) {
  const [y, n] = q.split('-Q').map(Number);
  const month = (m: number) => new Date(y, m, 1).toLocaleDateString(undefined, { month: 'short' });
  return `${month((n - 1) * 3)} – ${month((n - 1) * 3 + 2)}`;
}

export function weeksToGo(d = new Date()) {
  const end = new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3 + 3, 1);
  return Math.max(1, Math.ceil((end.getTime() - d.getTime()) / (7 * 864e5)));
}
