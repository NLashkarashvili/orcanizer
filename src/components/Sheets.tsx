import { useEffect, useRef, useState } from 'react';
import { useDismiss } from '../lib/useDismiss';
import { Orca, Sparkle } from './Orca';
import { Orca3D } from './orca3d/Orca3D';
import { REVEAL_CANVAS, revealScript } from './orca3d/reveal';
import { copy, PEAK_EMOJI } from '../copy/en';
import { PARTS, type PartOfDay } from '../insights/week';
import { estimate } from '../insights/estimate';
import { fmt, parseTime } from '../lib/format';
import type { Sample, Task } from '../store/types';

/** Asked when a timer has run a long time in one go: count all of it, or say how long it really was. Never drops time silently. */
export function LongRun({ task, minutes, onAnswer, onCancel }: {
  task: Task; minutes: number; onAnswer: (minutes?: number) => void; onCancel: () => void;
}) {
  const [draft, setDraft] = useState('');
  const raw = parseTime(draft, true);
  const typed = raw == null ? null : Math.min(raw, Math.round(minutes));
  const c = copy.longRun;
  const panel = useRef<HTMLDivElement>(null);
  useDismiss(onCancel, panel);
  return (
    <div id="sheet" className="show">
      <div className="scrim" onClick={onCancel} />
      <div ref={panel} className="panel timecheck" role="dialog" aria-label={c.title(fmt(minutes))}>
        <h3>{c.title(fmt(minutes))}</h3>
        <p>{task.title}</p>
        <button className="same" onClick={() => onAnswer()}>{c.all(fmt(minutes))}</button>
        <div className="tc-or">{c.or}</div>
        <input className="lr-in" value={draft} placeholder={c.placeholder} aria-label={c.or} inputMode="text"
          onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && typed != null) onAnswer(typed); }} />
        <button className="cta" disabled={typed == null} onClick={() => typed != null && onAnswer(typed)}>{typed != null ? c.save(fmt(typed)) : c.saveEmpty}</button>
        <button className="skip" onClick={onCancel}>{c.cancel}</button>
      </div>
    </div>
  );
}

/** Asked when a task is ticked off without the timer, so time estimates still improve. */
/** Slider stops: 5-minute steps up to an hour, 15 minutes up to 3 hours, then half hours up to 12 hours (the longest work day). */
export const TIME_STOPS = [
  ...Array.from({ length: 12 }, (_, i) => (i + 1) * 5),
  ...Array.from({ length: 8 }, (_, i) => 75 + i * 15),
  ...Array.from({ length: 18 }, (_, i) => 210 + i * 30),
];
const nearestStop = (m: number) => TIME_STOPS.reduce((best, x, i) => (Math.abs(x - m) < Math.abs(TIME_STOPS[best] - m) ? i : best), 0);

/** A typical hour for each time block, used when someone says roughly when they did something. */
export const BLOCK_HOUR: Record<PartOfDay, number> = { morning: 9, afternoon: 14, evening: 19, night: 23 };

export function TimeCheck({ task, samples, onAnswer }: { task: Task; samples: Sample[]; onAnswer: (minutes: number | null, hour?: number) => void }) {
  const [block, setBlock] = useState<PartOfDay | null>(null);   // optional: when it was done, since ticking often happens later
  const answer = (m: number | null) => onAnswer(m, block ? BLOCK_HOUR[block] : undefined);
  // It starts from what the timer counted, or else from the plan (Orca's estimate), so saving straight away keeps the plan in balance.
  const timed = task.actual >= 2 ? Math.round(task.actual) : null;
  const planned = timed ?? estimate(samples, task).min;
  const [i, setI] = useState(() => nearestStop(planned));
  // The slider moves in steps; typing gives the exact time ("1h 5m", "1:05", "65"). It starts exact, not rounded to a step.
  const [typed, setTyped] = useState<string | null>(() => fmt(planned));
  const exact = typed == null ? null : parseTime(typed, false);
  const value = exact && exact > 0 ? exact : TIME_STOPS[i];
  const frac = (m: number) => nearestStop(m) / (TIME_STOPS.length - 1);
  // The thumb's centre travels between 17px and (width − 17px), so marks follow the same path.
  const at = (m: number) => `calc(17px + ${frac(m)} * (100% - 34px))`;
  const c = copy.timeCheck;
  const panel = useRef<HTMLDivElement>(null);
  useDismiss(() => answer(null), panel);   // leaving it skips the question, like tapping outside
  return (
    <div id="sheet" className="show">
      <div className="scrim" onClick={() => answer(null)} />
      <div ref={panel} className="panel timecheck">
        <h3>{c.title}</h3>
        <p>{task.title}</p>
        {/* One time, one button: type it in the box or slide, then save. */}
        <label className="tc-box">
          <input className="tc-value" value={typed ?? fmt(value)} aria-label={c.typeIt} inputMode="text"
            onFocus={e => e.target.select()} onChange={e => setTyped(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && exact) answer(exact); }} />
          <span aria-hidden="true">✎</span>
        </label>
        <div className="tc-or">{timed ? c.hintTimed : c.hint}</div>
        <div className="tc-slider">
          <input type="range" min={0} max={TIME_STOPS.length - 1} step={1} value={i} aria-label={c.sliderLabel} aria-valuetext={fmt(value)}
            style={{ ['--p' as string]: `${(i / (TIME_STOPS.length - 1)) * 100}%` }}
            onChange={e => { setI(Number(e.target.value)); setTyped(null); }} />
        </div>
        <div className="tc-scale" aria-hidden="true">{[5, 60, 180, 480, 720].map(m => <span key={m} style={{ left: at(m) }}>{fmt(m)}</span>)}</div>
        <button className="cta" onClick={() => answer(value)}>{c.save(fmt(value))}</button>
        <div className="tc-when" role="group" aria-label={c.when}>
          <span>{c.when}</span>
          {PARTS.map(p => (
            <button key={p} type="button" aria-pressed={block === p} className={block === p ? 'on' : ''} data-tip={copy.week.parts.hours[p]}
              onClick={() => setBlock(block === p ? null : p)}><i aria-hidden="true">{PEAK_EMOJI[p]}</i>{copy.week.parts.names[p]}</button>
          ))}
        </div>
        <button className="skip" onClick={() => answer(null)}>{c.skip}</button>
      </div>
    </div>
  );
}

const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Dev only: ?revealAt=1.2 freezes the 3D Orca at that moment (for checking frame by frame). */
const makeReveal = () => {
  const now = performance.now();
  const at = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('revealAt') ?? NaN) : NaN;
  return revealScript(now, Number.isNaN(at) ? undefined : () => now + at * 1000);
};

/** Orca spyhops: it rises straight up out of the water with a silver star balanced on its nose,
 * wiggles happily and laughs, and the star sends a stream of light onto the week's numbers.
 * In 3D; the drawn Orca (with its star) stays for reduced motion, or if 3D can't run here. */
function StarReveal() {
  const box = useRef<HTMLDivElement>(null);
  const [beam, setBeam] = useState<string | null>(null);
  const [flat, setFlat] = useState(reduceMotion);
  const [script] = useState(makeReveal);
  const starAt = useRef<[number, number] | null>(null);

  // Once Orca has risen, find where the star and the tiles really are, then send the light between them.
  useEffect(() => {
    if (reduceMotion()) return;
    const t = setTimeout(() => {
      const el = box.current, b = el?.getBoundingClientRect();
      const tiles = el?.parentElement?.querySelector('.popstats')?.getBoundingClientRect();
      const drawn = el?.querySelector('.orca-star')?.getBoundingClientRect();
      const from = !flat && starAt.current ? [starAt.current[0], starAt.current[1] + REVEAL_CANVAS.top]
        : drawn && b ? [drawn.left + drawn.width / 2 - b.left, drawn.top + drawn.height / 2 - b.top] : null;
      if (!b || !tiles || !from) return;
      const [x0, y0] = from;
      const x1 = tiles.left + tiles.width / 2 - b.left, y1 = tiles.top + tiles.height * 0.4 - b.top;
      setBeam(`M${x0} ${y0} C ${x0 + 70} ${y0 + 30}, ${x1 + 110} ${y1 - 70}, ${x1} ${y1}`);
    }, 1150);
    return () => clearTimeout(t);
  }, [flat]);

  const sparkles: [number, number, number, number][] = [   // left %, top px, size, delay s
    [14, 30, 12, 1.0], [82, 24, 10, 1.1], [74, 70, 14, 1.2], [24, 80, 9, 1.3], [90, 54, 8, 1.4], [6, 58, 10, 1.5],
  ];
  return (
    <div className="reveal" ref={box} aria-hidden="true">
      {beam && <>
        <svg className="beam"><defs>
          <linearGradient id="beam-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--silver)" /><stop offset="1" stopColor="var(--silver)" stopOpacity=".15" />
          </linearGradient></defs><path d={beam} /></svg>
        {[0, 1, 2, 3].map(i => <span key={i} className="rider silver" style={{ offsetPath: `path('${beam}')`, animationDelay: `${0.05 + i * 0.12}s` }}><Sparkle size={10 - i} /></span>)}
      </>}
      {flat ? (
        <span className="royal"><Orca size={120} look="star" pose="stand" /></span>
      ) : (
        <Orca3D className="reveal-3d" width={REVEAL_CANVAS.width} height={REVEAL_CANVAS.height} view={REVEAL_CANVAS.view}
          style={{ top: REVEAL_CANVAS.top }} script={script} star onStar={(x, y) => { starAt.current = [x, y]; }} onFail={() => setFlat(true)} />
      )}
      <svg className="wave" viewBox="0 0 160 16" preserveAspectRatio="none"><path d="M0 9 Q10 3 20 9 T40 9 T60 9 T80 9 T100 9 T120 9 T140 9 T160 9 V16 H0 Z" /></svg>
      {[-14, -6, 8, 15].map((dx, i) => <i key={i} className="drop" style={{ left: `${36 + i * 9}%`, ['--dx' as string]: `${dx}px` }} />)}
      {sparkles.map(([left, top, size, delay], i) => (
        <span key={i} className="burst silver" style={{ left: `${left}%`, top, animationDelay: `${delay}s` }}><Sparkle size={size} /></span>
      ))}
    </div>
  );
}

/** Orca's celebration at the end of every week, with a quick summary. */
export function WeekPopup({ name, first, onShow }: { name: string; first: boolean; onShow: () => void }) {
  return (
    <div id="sheet" className="show">
      <div className="scrim" />
      <div className="panel center">
        <StarReveal />
        <h3>{copy.popup.title(name, first)}</h3>
        <p>{copy.popup.body}</p>
        <button className="cta" onClick={onShow}>{copy.popup.cta}</button>
      </div>
    </div>
  );
}
