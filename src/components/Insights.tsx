import { copy, MOODS, PEAK_EMOJI } from '../copy/en';
import { dateKey, today } from '../lib/dates';
import type { DayStats } from '../store/types';
import type { MonthBudget } from '../insights/month';
import { PARTS, type PartOfDay } from '../insights/week';
import { Crown, Orca, Sparkle } from './Orca';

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

/** The month's focused time shown like a spending budget, presented by Royal Orca. */
export function TimeBudget({ b }: { b: MonthBudget }) {
  const m = copy.week.month;
  const total = Math.max(b.capacity, b.used + b.planned, 1);
  const pct = (x: number) => `${(Math.max(0, x) / total) * 100}%`;
  const over = b.free < 0;
  return (
    <div className="budgetcard">
      <div className="bc-head">
        <div>
          <div className="bc-title">{m.budgetTitle}</div>
          <div className={`bc-big ${over ? 'over' : ''}`}>{over ? m.over(-b.free) : m.free(b.free)}</div>
        </div>
        <div className="bc-fairy">
          <Orca size={96} look="royal" pose="rest" />
          <Sparkle className="tw tw1" size={11} /><Sparkle className="tw tw2" size={8} /><Sparkle className="tw tw3" size={10} />
          {[[-230, 96], [-180, 100], [-130, 94], [-80, 99], [-30, 95]].map(([tx, ty], i) => (
            <span key={i} className="cast" style={{ ['--tx' as string]: `${tx}px`, ['--ty' as string]: `${ty}px`, animationDelay: `${0.15 + i * 0.1}s` }}><Sparkle size={9} /></span>
          ))}
        </div>
      </div>
      <div className="bc-bar" role="img" aria-label={`${m.used} ${m.hours(b.used)}, ${m.planned} ${m.hours(b.planned)}, ${m.freeLabel} ${m.hours(Math.max(0, b.free))}`}>
        <i className="used" style={{ width: pct(b.used) }} />
        <i className="planned" style={{ width: pct(b.planned) }} />
      </div>
      <div className="bc-legend">
        <span><i className="used" />{m.used} {m.hours(b.used)}</span>
        <span><i className="planned" />{m.planned} {m.hours(b.planned)}</span>
        <span><i className="free" />{m.freeLabel} {m.hours(Math.max(0, b.free))}</span>
      </div>
      <div className="bc-note">{over ? m.overNote : m.fits}</div>
      <div className="bc-days">{m.daysLeft(b.daysLeft, b.label)}</div>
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
