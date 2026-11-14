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

/** Whole hours for budgets: 45 → "45m", 130 → "2h", 2280 → "38h" */
export const fmtHours = (minutes: number) => (Math.abs(minutes) < 60 ? `${Math.round(Math.abs(minutes))}m` : `${Math.round(Math.abs(minutes) / 60)}h`);

/** Seconds → "4:05" or "1:02:09" */
export function clock(seconds: number) {
  const sec = Math.floor(seconds);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + ':' + String(s).padStart(2, '0');
}
