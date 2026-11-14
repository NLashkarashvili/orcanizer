import { copy } from '../copy/en';
import { engine } from '../insights/engine';
import { clock } from '../lib/format';
import { elapsed } from '../store/state';
import type { Sample, Task } from '../store/types';

const C = 2 * Math.PI * 52;

/** Full-screen, calm timer for the running task. */
export function FocusOverlay({ task, samples, now, onPause, onDone, onHide }: {
  task: Task; samples: Sample[]; now: number; onPause: () => void; onDone: () => void; onHide: () => void;
}) {
  const e = elapsed(task, now), p = engine.predict(samples, task.title, task.guess).min, over = e > p;
  return (
    <div id="overlay" className="show">
      <div className="focus">
        <div className="flabel">{copy.focus.label}</div>
        <div className="fname">{task.title}</div>
        <div className={`ringwrap ${over ? 'over' : ''}`}>
          <svg viewBox="0 0 120 120">
            <circle className="track" cx="60" cy="60" r="52" fill="none" strokeWidth="6" />
            <circle className="prog" cx="60" cy="60" r="52" fill="none" strokeWidth="6" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, e / p))} />
          </svg>
          <div className="ftime"><b>{clock(e * 60)}</b><span>{over ? copy.focus.past : copy.focus.of(p)}</span></div>
        </div>
        <div className="fbtns">
          <button onClick={onPause}>{copy.focus.pause}</button>
          <button className="go" onClick={onDone}>{copy.focus.done}</button>
        </div>
        <button className="fhide" onClick={onHide}>{copy.focus.hide}</button>
      </div>
    </div>
  );
}
