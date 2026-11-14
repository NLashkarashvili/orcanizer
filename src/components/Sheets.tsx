import type { ReactNode } from 'react';
import { copy } from '../copy/en';
import { engine } from '../insights/engine';
import { fmt } from '../lib/format';
import type { Sample, Task } from '../store/types';

/** Asked when a task is ticked off without the timer, so time estimates still improve. */
export function TimeCheck({ task, samples, onAnswer }: { task: Task; samples: Sample[]; onAnswer: (minutes: number | null) => void }) {
  const same = task.guess || engine.predict(samples, task.title, task.guess).min;
  return (
    <div id="sheet" className="show">
      <div className="scrim" onClick={() => onAnswer(null)} />
      <div className="panel">
        <h3>{copy.timeCheck.title}</h3>
        <p>{task.title}</p>
        <button className="same" onClick={() => onAnswer(same)}>
          {task.guess ? copy.timeCheck.asGuessed(same) : copy.timeCheck.asOrca(same)}
        </button>
        <div className="times">
          {[15, 30, 45, 60, 90, 120].map(m => <button key={m} onClick={() => onAnswer(m)}>{fmt(m)}</button>)}
        </div>
        <button className="skip" onClick={() => onAnswer(null)}>{copy.timeCheck.skip}</button>
      </div>
    </div>
  );
}

/** Orca's congratulations when discovery week ends, with a quick summary. */
export function DiscoveryPopup({ name, stats, onShow }: { name: string; stats: [ReactNode, string][]; onShow: () => void }) {
  return (
    <div id="sheet" className="show">
      <div className="scrim" />
      <div className="panel center">
        <div className="mascot">🐋</div>
        <h3>{copy.popup.title(name)}</h3>
        <p>{copy.popup.body}</p>
        <div className="popstats">
          {stats.map(([value, label]) => <div key={label}><b>{value}</b><span>{label}</span></div>)}
        </div>
        <button className="cta" onClick={onShow}>{copy.popup.cta}</button>
      </div>
    </div>
  );
}
