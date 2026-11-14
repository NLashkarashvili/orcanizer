import type { ReactNode } from 'react';
import { Orca } from './Orca';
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

/** Orca leaping out of the water, with a little splash. */
function LeapingOrca() {
  return (
    <div className="leap" aria-hidden="true">
      <svg className="wave" viewBox="0 0 160 16" preserveAspectRatio="none"><path d="M0 9 Q10 3 20 9 T40 9 T60 9 T80 9 T100 9 T120 9 T140 9 T160 9 V16 H0 Z" /></svg>
      {[-14, -6, 8, 15].map((dx, i) => <i key={i} className={`drop ${i < 2 ? 'in' : ''}`} style={{ left: `${i < 2 ? 22 : 74}%`, ['--dx' as string]: `${dx}px` }} />)}
      <span className="orca-jump"><Orca size={78} crown /></span>
    </div>
  );
}

/** Orca's celebration at the end of every week, with a quick summary. */
export function WeekPopup({ name, first, stats, onShow }: { name: string; first: boolean; stats: [ReactNode, string][]; onShow: () => void }) {
  return (
    <div id="sheet" className="show">
      <div className="scrim" />
      <div className="panel center">
        <LeapingOrca />
        <h3>{copy.popup.title(name, first)}</h3>
        <p>{copy.popup.body(first)}</p>
        <div className="popstats">
          {stats.map(([value, label]) => <div key={label}><b>{value}</b><span>{label}</span></div>)}
        </div>
        <button className="cta" onClick={onShow}>{copy.popup.cta}</button>
      </div>
    </div>
  );
}
