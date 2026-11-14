import { copy, MOODS, PEAK_EMOJI } from '../copy/en';
import { dateKey, today } from '../lib/dates';
import type { DayStats } from '../store/types';
import type { MonthBudget } from '../insights/month';
import { PARTS, type PartOfDay } from '../insights/week';
import { Crown, Orca } from './Orca';

/** Four soft columns: how many things got finished in each part of the day. */
export function DayParts({ parts, peak }: { parts: Record<PartOfDay, number>; peak: PartOfDay | null }) {
  const max = Math.max(1, ...PARTS.map(p => parts[p]));
  const total = PARTS.reduce((a, p) => a + parts[p], 0);
  return (
    <div className="dayparts">
      <div className="dp-title">{copy.week.parts.title}</div>
      <div className="dp-row">
        {PARTS.map(p => (
          <div key={p} className={`dp ${p === peak ? 'peak' : ''}`}>
            <span className="dp-e">{PEAK_EMOJI[p]}</span>
            <div className="dp-track"><i style={{ width: `${(parts[p] / max) * 100}%` }} /></div>
            <span className="dp-n">{parts[p]}</span>
          </div>
        ))}
      </div>
      <div className="dp-note">{total ? (peak ? copy.week.parts.peak(peak) : '') : copy.week.parts.empty}</div>
    </div>
  );
}

/** Below this share of the month's time free, the water is in the 'running low' zone. */
const LOW_SHARE = 0.3;
/** Where the dashed 'running low' line sits: the water level at exactly LOW_SHARE. */
const LOW_LINE = 16 + LOW_SHARE * 74;

/**
 * The month's free time as water in a glass tank, with Orca swimming in it.
 * Plenty of free time: a full, clear tank. Tight month: low water. More planned than fits: a shallow puddle.
 */
export function TimeBudget({ b }: { b: MonthBudget }) {
  const m = copy.week.month;
  const over = b.free < 0;
  const share = b.capacity > 0 ? Math.max(0, b.free) / b.capacity : 0;
  const mood = over ? 'puddle' : share < LOW_SHARE ? 'low' : 'calm';
  const level = over ? 10 : 16 + share * 74;   // % of the tank's height; never fully empty
  return (
    <div className="budgetcard">
      <div className="bc-title">{m.budgetTitle}</div>
      <div className={`bc-big ${over ? 'over' : ''}`}>{over ? m.over(-b.free) : m.free(b.free)}</div>
      <div className={`tank ${mood}`} role="img"
        aria-label={`${m.freeLabel} ${m.hours(Math.max(0, b.free))}, ${m.used} ${m.hours(b.used)}, ${m.planned} ${m.hours(b.planned)}`}>
        <div className="tank-water" style={{ height: `${level}%` }}>
          <svg className="tank-surface" viewBox="0 0 600 12" preserveAspectRatio="none" aria-hidden="true">
            <path d={`M0 6 ${Array.from({ length: 40 }, (_, i) => `Q ${i * 15 + 7.5} ${i % 2 ? 11 : 1} ${(i + 1) * 15} 6`).join(' ')} V 12 H 0 Z`} />
          </svg>
          <span className="tank-bubble t1" /><span className="tank-bubble t2" /><span className="tank-bubble t3" />
          <span className="tank-orca"><span className="tank-flip"><Orca size={over ? 40 : 52} pose="swim" /></span></span>
        </div>
        <div className="tank-marks" aria-hidden="true">
          <span style={{ bottom: '90%' }}>{m.marks.plenty}</span>
          <span style={{ bottom: '53%' }}>{m.marks.half}</span>
          <span className="lowline" style={{ bottom: `${LOW_LINE}%` }}>{m.marks.low}</span>
        </div>
      </div>
      <div className="bc-legend">
        <span><i className="free" />{m.freeLabel} {m.hours(Math.max(0, b.free))}</span>
        <span><i className="used" />{m.used} {m.hours(b.used)}</span>
        <span><i className="planned" />{m.planned} {m.hours(b.planned)}</span>
      </div>
      <div className="bc-note">{over ? m.overNote : mood === 'low' ? m.lowNote : m.fits}</div>
      <div className="bc-days">{m.daysLeft(b.daysLeft, b.label)} · {m.tankCap}</div>
    </div>
  );
}

/** The month at a glance: one soft dot per day, bigger when more got finished, a crown on crowned days. */
export function MonthDots({ days, now = new Date() }: { days: Record<string, DayStats>; now?: Date }) {
  const y = now.getFullYear(), m = now.getMonth();
  const count = new Date(y, m + 1, 0).getDate();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;   // Monday-first grid
  const keys = Array.from({ length: count }, (_, i) => dateKey(new Date(y, m, i + 1, 12)));
  const max = Math.max(3, ...keys.map(k => days[k]?.done ?? 0));
  const t = today();
  const letters = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(undefined, { weekday: 'narrow' }));
  return (
    <div className="monthdots">
      <div className="dp-title">{copy.week.monthDots.title}</div>
      <div className="md-grid">
        {letters.map((l, i) => <span key={`l${i}`} className="md-l">{l}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} />)}
        {keys.map(k => {
          const v = days[k], n = v?.done ?? 0;
          const size = n ? 10 + (n / max) * 16 : 6;
          return (
            <span key={k} className={`md-day ${k === t ? 'today' : ''} ${k > t ? 'future' : ''}`}
              title={`${k}: ${n} finished${v?.mood ? `, felt ${MOODS[v.mood - 1][1]}` : ''}`}>
              <i style={{ width: size, height: size, opacity: n ? 1 : 0.35 }} />
              {v?.star && <b className="md-crown"><Crown on size={11} /></b>}
            </span>
          );
        })}
      </div>
    </div>
  );
}
