import { copy } from '../copy/en';
import { KIND, lifeDay, LIVES, type Life } from '../insights/life';
import { fmt } from '../lib/format';

/**
 * What fills the weekdays: one choice for work and one for study (tap again to clear),
 * with Orca's guess of the day shown live underneath as a 16-hour bar.
 */
export function LifePicker({ value, onChange }: { value: Life[]; onChange: (life: Life[]) => void }) {
  const toggle = (l: Life) => onChange(value.includes(l) ? value.filter(x => x !== l) : [...value.filter(x => KIND[x] !== KIND[l]), l]);
  const row = (kind: 'work' | 'study') => (
    <div className="lp-row">
      <span className="lp-kind">{copy.life.kinds[kind]}</span>
      {LIVES.filter(l => KIND[l] === kind).map(l => {
        const [emoji, label] = copy.life.options[l];
        return (
          <button key={l} type="button" className={value.includes(l) ? 'on' : ''} aria-pressed={value.includes(l)} onClick={() => toggle(l)}>
            <span className="e" aria-hidden="true">{emoji}</span>{label}
          </button>
        );
      })}
    </div>
  );
  return (
    <div className="lifepick" role="group" aria-label={copy.life.title}>
      {row('work')}
      {row('study')}
      <DayBar life={value} />
    </div>
  );
}

/** Orca's guess: how a weekday splits up, and the room left for your list. */
export function DayBar({ life }: { life: Life[] }) {
  const d = lifeDay(life, false), weekend = lifeDay(life, true).list;
  const parts = [['fixed', d.fixed], ['everyday', d.everyday], ['chores', d.chores], ['list', d.list], ['free', d.free]] as const;
  const c = copy.life;
  return (
    <div className="daybar">
      <div className="db-guess" aria-live="polite">{c.guess(fmt(d.list), fmt(weekend))}</div>
      <div className="db-track" aria-hidden="true">
        {parts.map(([k, m]) => m > 0 && <i key={k} className={`db-${k}`} style={{ flexGrow: m }} />)}
      </div>
      <div className="db-legend">
        {parts.map(([k, m]) => m > 0 && <span key={k}><i className={`db-${k}`} />{c.parts[k]} {fmt(m)}</span>)}
      </div>
    </div>
  );
}
