import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Orca, Sparkle } from './Orca';
import { copy } from '../copy/en';
import { engine } from '../insights/engine';
import { fmt } from '../lib/format';
import type { Sample, Task } from '../store/types';

/** Asked when a task is ticked off without the timer, so time estimates still improve. */
export function TimeCheck({ task, samples, onAnswer }: { task: Task; samples: Sample[]; onAnswer: (minutes: number | null) => void }) {
  // The quick answer is what was planned for this task (Orca's estimate), so answering it leaves the plan in balance.
  const planned = engine.predict(samples, task.title, task.guess).min;
  const quick = [...new Set([...(task.guess && task.guess !== planned ? [task.guess] : []), 15, 30, 45, 60, 90, 120])].filter(m => m !== planned);
  return (
    <div id="sheet" className="show">
      <div className="scrim" onClick={() => onAnswer(null)} />
      <div className="panel">
        <h3>{copy.timeCheck.title}</h3>
        <p>{task.title}</p>
        <button className="same" onClick={() => onAnswer(planned)}>{copy.timeCheck.asPlanned(planned)}</button>
        <div className="times">
          {quick.slice(0, 6).map(m => (
            <button key={m} onClick={() => onAnswer(m)}>{fmt(m)}{m === task.guess && <small>{copy.timeCheck.yourGuess}</small>}</button>
          ))}
        </div>
        <button className="skip" onClick={() => onAnswer(null)}>{copy.timeCheck.skip}</button>
      </div>
    </div>
  );
}

/** Royal Orca rises out of the water and stands on its tail, does a little dance,
 * then casts a stream of light from the trident onto the week's numbers. */
function RoyalReveal() {
  const box = useRef<HTMLDivElement>(null);
  const [beam, setBeam] = useState<string | null>(null);

  // Once Orca has risen, measure where the trident tip and the tiles really are, then cast the light between them.
  useEffect(() => {
    if (typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => {
      const el = box.current, b = el?.getBoundingClientRect();
      const tip = el?.querySelector('.orca-trident-spark')?.getBoundingClientRect();
      const tiles = el?.parentElement?.querySelector('.popstats')?.getBoundingClientRect();
      if (!b || !tip || !tiles) return;
      const x0 = tip.left + tip.width / 2 - b.left, y0 = tip.top + tip.height / 2 - b.top;
      const x1 = tiles.left + tiles.width / 2 - b.left, y1 = tiles.top + tiles.height * 0.4 - b.top;
      setBeam(`M${x0} ${y0} C ${x0 + 70} ${y0 + 30}, ${x1 + 110} ${y1 - 70}, ${x1} ${y1}`);
    }, 1150);
    return () => clearTimeout(t);
  }, []);

  const sparkles: [number, number, number, number][] = [   // left %, top px, size, delay s
    [14, 30, 12, 1.0], [82, 24, 10, 1.1], [74, 70, 14, 1.2], [24, 80, 9, 1.3], [90, 54, 8, 1.4], [6, 58, 10, 1.5],
  ];
  return (
    <div className="reveal" ref={box} aria-hidden="true">
      {beam && <>
        <svg className="beam"><defs>
          <linearGradient id="beam-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--gold)" /><stop offset="1" stopColor="var(--gold)" stopOpacity=".15" />
          </linearGradient></defs><path d={beam} /></svg>
        {[0, 1, 2, 3].map(i => <span key={i} className="rider" style={{ offsetPath: `path('${beam}')`, animationDelay: `${0.05 + i * 0.12}s` }}><Sparkle size={10 - i} /></span>)}
      </>}
      <span className="royal"><Orca size={120} look="royal" pose="stand" /></span>
      <svg className="wave" viewBox="0 0 160 16" preserveAspectRatio="none"><path d="M0 9 Q10 3 20 9 T40 9 T60 9 T80 9 T100 9 T120 9 T140 9 T160 9 V16 H0 Z" /></svg>
      {[-14, -6, 8, 15].map((dx, i) => <i key={i} className="drop" style={{ left: `${36 + i * 9}%`, ['--dx' as string]: `${dx}px` }} />)}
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
