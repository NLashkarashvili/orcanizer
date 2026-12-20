import { useEffect } from 'react';
import { copy } from '../copy/en';
import { estimate } from '../insights/estimate';
import { clock } from '../lib/format';
import { elapsed } from '../store/state';
import type { Sample, Task } from '../store/types';

const C = 2 * Math.PI * 52;

/** Full-screen, calm timer for the running task. Tap outside it (or press Esc) to hide it; the timer keeps running. */
export function FocusOverlay({ task, samples, now, onPause, onDone, onHide }: {
  task: Task; samples: Sample[]; now: number; onPause: () => void; onDone: () => void; onHide: () => void;
}) {
  const e = elapsed(task, now), p = estimate(samples, task).min, over = e > p;
  useEffect(() => {
    const key = (ev: KeyboardEvent) => { if (ev.key === 'Escape') onHide(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [onHide]);
  return (
    <div id="overlay" className="show" onClick={onHide}>
      <div className="focus" onClick={ev => ev.stopPropagation()}>
        <div className="flabel">{copy.focus.label}</div>
        <div className="fname">{task.title}</div>
        <div className={`ringwrap ${over ? 'over' : ''}`}>
          <svg viewBox="0 0 120 120">
            <circle className="track" cx="60" cy="60" r="52" fill="none" strokeWidth="6" />
            <circle className="prog" cx="60" cy="60" r="52" fill="none" strokeWidth="6" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, e / p))} />
          </svg>
          <div className="ftime"><b>{clock(e * 60)}</b><span>{over ? copy.focus.guessWas(p) : copy.focus.of(p)}</span></div>
        </div>
        <div className="fbtns">
          <button onClick={onPause}>{copy.focus.pause}</button>
          <button className="go" onClick={onDone}>{copy.focus.done}</button>
        </div>
      </div>
    </div>
  );
}
