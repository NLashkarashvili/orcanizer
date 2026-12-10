import { Star } from './Orca';
import { OrcaFace } from './OrcaFace';
import { copy, MOODS } from '../copy/en';
import { today, weekDays } from '../lib/dates';
import type { DayStats } from '../store/types';

/** Five faces; tapping the selected one again clears it. */
export function Faces({ value, onPick }: { value?: number | null; onPick: (mood: number) => void }) {
  return (
    <div className="faces">
      {MOODS.map(([, label], i) => (
        <button key={label} className={value === i + 1 ? 'on' : ''} title={label} aria-label={label} onClick={() => onPick(i + 1)}><OrcaFace mood={i + 1} size={40} /></button>
      ))}
    </div>
  );
}

/** Seven soft bars: things finished per day, a star on days the starred task got done, the day's feeling underneath. */
export function WeekStrip({ days, end, picked, onPick, values, show, quiet, overs }: {
  days: Record<string, DayStats>; end: number; picked: string | null; onPick: (key: string) => void;
  /** Bar heights per day (e.g. minutes on one activity) instead of things finished, with `show` for the label above each bar. */
  values?: Record<string, number>; show?: (v: number) => string;
  /** No value above each bar (it shows on tap instead). */
  quiet?: boolean;
  /** Minutes over the estimate each day, drawn in coral on top of the bar (like the +time on activity rows). */
  overs?: Record<string, number>;
}) {
  const list = weekDays(end);
  const val = (k: string) => (values ? values[k] ?? 0 : days[k]?.done ?? 0);
  const max = Math.max(values ? 1 : 3, ...list.map(d => val(d.key)));
  const empty = list.every(d => !val(d.key));
  return (
    <div className={`strip ${empty ? 'blank' : ''}`}>
      {empty && <div className="fill">{copy.week.chartEmpty}</div>}
      {list.map((d, i) => {
        const v = days[d.key], n = val(d.key);
        return (
          <div key={d.key} className={`col ${d.key === today() ? 'now' : ''} ${d.key === picked ? 'picked' : ''}`}
            title={show ? show(n) : `${n} finished`} onClick={() => onPick(d.key)}>
            {show && !quiet && <div className="bv">{n ? show(n) : ''}</div>}
            <div className="barwrap">
              <div className={`bar ${n ? '' : 'zero'}`} style={{ height: `${n ? Math.max(14, (n / max) * 100) : 4}%`, animationDelay: `${i * 0.05}s` }}>
                {!!n && (overs?.[d.key] ?? 0) > 5 && <i className="bover" style={{ height: `${Math.min(100, (overs![d.key] / n) * 100)}%` }} />}
                {v?.star && <span className="bstar"><Star on size={16} /></span>}
              </div>
            </div>
            <div className="dl">{d.letter}</div>
            <div className="dm">{v?.mood ? <OrcaFace mood={v.mood} size={28} /> : '·'}</div>
          </div>
        );
      })}
    </div>
  );
}
