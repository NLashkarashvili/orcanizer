import type { ReactNode } from 'react';
import { Orca, Sparkle } from './Orca';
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

/** From the trident tip (in this 220px-wide box) curving down onto the stat tiles below. */
const BEAM = 'M178 56 C 236 96, 214 210, 110 262';

/** Royal Orca rises out of the water, does a little dance, and casts a stream of light that unlocks the week's numbers. */
function RoyalReveal() {
  const sparkles: [number, number, number, number][] = [   // left %, top px, size, delay s
    [18, 18, 12, 1.0], [80, 10, 10, 1.1], [70, 52, 14, 1.2], [28, 60, 9, 1.3], [88, 40, 8, 1.4], [8, 44, 10, 1.5],
  ];
  return (
    <div className="reveal" aria-hidden="true">
      <svg className="wave" viewBox="0 0 160 16" preserveAspectRatio="none"><path d="M0 9 Q10 3 20 9 T40 9 T60 9 T80 9 T100 9 T120 9 T140 9 T160 9 V16 H0 Z" /></svg>
      {[-14, -6, 8, 15].map((dx, i) => <i key={i} className="drop" style={{ left: `${36 + i * 9}%`, ['--dx' as string]: `${dx}px` }} />)}
      {/* the stream of light Orca casts from the trident down onto the week's numbers */}
      <svg className="beam" viewBox="0 0 220 300" aria-hidden="true">
        <defs>
          <linearGradient id="beam-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--gold)" /><stop offset="1" stopColor="var(--gold)" stopOpacity=".15" />
          </linearGradient>
        </defs>
        <path d={BEAM} />
      </svg>
      {[0, 1, 2, 3].map(i => <span key={`r${i}`} className="rider" style={{ offsetPath: `path('${BEAM}')`, animationDelay: `${1.25 + i * 0.12}s` }}><Sparkle size={10 - i} /></span>)}
      <span className="royal"><Orca size={120} look="royal" /></span>
      {sparkles.map(([left, top, size, delay], i) => (
        <span key={i} className="burst" style={{ left: `${left}%`, top, animationDelay: `${delay}s` }}><Sparkle size={size} /></span>
      ))}
    </div>
  );
}

/** Orca's celebration at the end of every week, with a quick summary. */
export function WeekPopup({ name, first, stats, onShow }: { name: string; first: boolean; stats: [ReactNode, string][]; onShow: () => void }) {
  return (
    <div id="sheet" className="show">
      <div className="scrim" />
      <div className="panel center">
        <RoyalReveal />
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
