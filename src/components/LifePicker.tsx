import { copy } from '../copy/en';
import { LIVES, type Life } from '../insights/life';

/** Tap any mix of what fills the weekdays (uni + a part-time job is fine). Chips, no dropdowns. */
export function LifePicker({ value, onChange }: { value: Life[]; onChange: (life: Life[]) => void }) {
  const toggle = (l: Life) => onChange(value.includes(l) ? value.filter(x => x !== l) : [...value, l]);
  return (
    <div className="lifepick" role="group" aria-label={copy.life.title}>
      {LIVES.map(l => {
        const [emoji, label] = copy.life.options[l];
        return (
          <button key={l} type="button" className={value.includes(l) ? 'on' : ''} aria-pressed={value.includes(l)} onClick={() => toggle(l)}>
            <span className="e" aria-hidden="true">{emoji}</span>{label}
          </button>
        );
      })}
    </div>
  );
}
