import { useRef, useState } from 'react';
import { copy } from '../copy/en';
import type { DayShape } from '../insights/life';
import { useDismiss } from '../lib/useDismiss';
import { DayBar, RoutineSetup, WeekdaySetup } from './LifePicker';

/** Change the shape of your days any time: work, study, regular things, with Orca's guess live underneath. */
export function DaySheet({ value, onSave, onClose }: { value: DayShape; onSave: (d: DayShape) => void; onClose: () => void }) {
  const [day, setDay] = useState(value);
  const c = copy.life;
  const panel = useRef<HTMLDivElement>(null);
  useDismiss(onClose, panel);   // Back, Esc or a swipe down: leave without saving, like tapping outside
  return (
    <div id="sheet" className="show">
      <div className="scrim" onClick={onClose} />
      <div ref={panel} className="panel daysheet" role="dialog" aria-label={c.sheetTitle}>
        <button className="sheet-x" aria-label={c.close} onClick={onClose}>✕</button>
        <h3>{c.title}</h3>
        <WeekdaySetup value={day} onChange={setDay} />
        <h3>{c.routinesTitle}</h3>
        <RoutineSetup value={day} onChange={setDay} />
        <DayBar shape={day} onChange={setDay} />
        <button className="cta" onClick={() => { onSave(day); onClose(); }}>{c.done}</button>
      </div>
    </div>
  );
}
