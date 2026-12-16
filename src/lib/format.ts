export const uid = () => Math.random().toString(36).slice(2, 10);
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const sum = <T>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
export const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
/** Round minutes to the nearest 5, never below 5. */
export const r5 = (m: number) => Math.max(5, Math.round(m / 5) * 5);

/** 45 → "45m", 95 → "1h 35m" */
export function fmt(minutes: number) {
  const m = Math.round(minutes);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`;
}

/** Short enough to sit above a bar on a phone: 45 → "45m", 260 → "4h20", 360 → "6h" */
export function fmtShort(minutes: number) {
  const m = Math.round(minutes);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
}

/** Whole hours for budgets: 45 → "45m", 130 → "2h", 2280 → "38h" */
export const fmtHours = (minutes: number) => (Math.abs(minutes) < 60 ? `${Math.round(Math.abs(minutes))}m` : `${Math.round(Math.abs(minutes) / 60)}h`);

/** Seconds → "4:05" or "1:02:09" */
export function clock(seconds: number) {
  const sec = Math.floor(seconds);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + ':' + String(s).padStart(2, '0');
}

/**
 * Read a typed time: "1h 30m", "1:30", "1.5h", "45m". A plain number means hours when the
 * stepper moves in half hours or more, and minutes otherwise. Null if it isn't a time.
 */
export function parseTime(text: string, hoursFirst: boolean): number | null {
  const t = text.trim().toLowerCase().replace(',', '.');
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^(\d+):(\d{1,2})$/))) return +m[1] * 60 + +m[2];
  if ((m = t.match(/^(?:(\d+(?:\.\d+)?)\s*h\w*)?\s*(?:(\d+)\s*m\w*)?$/)) && (m[1] || m[2])) return Math.round((+(m[1] ?? 0)) * 60 + +(m[2] ?? 0));
  if ((m = t.match(/^\d+(?:\.\d+)?$/))) return Math.round(+t * (hoursFirst ? 60 : 1));
  return null;
}
