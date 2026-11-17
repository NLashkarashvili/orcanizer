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
export function WeekStrip({ days, end, picked, onPick }: {
  days: Record<string, DayStats>; end: number; picked: string | null; onPick: (key: string) => void;
}) {
  const list = weekDays(end);
  const max = Math.max(3, ...list.map(d => days[d.key]?.done ?? 0));
  const empty = list.every(d => !days[d.key]?.done);
  return (
    <div className={`strip ${empty ? 'blank' : ''}`}>
      {empty && <div className="fill">{copy.week.chartEmpty}</div>}
      {list.map((d, i) => {
        const v = days[d.key], n = v?.done ?? 0;
        return (
          <div key={d.key} className={`col ${d.key === today() ? 'now' : ''} ${d.key === picked ? 'picked' : ''}`}
            title={`${n} finished`} onClick={() => onPick(d.key)}>
            <div className="barwrap">
              <div className={`bar ${n ? '' : 'zero'}`} style={{ height: `${n ? Math.max(14, (n / max) * 100) : 4}%`, animationDelay: `${i * 0.05}s` }}>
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
