import { CatIcon } from './CatIcon';
import { categoryByName } from '../insights/categories';
import { useEffect, useRef, useState } from 'react';
import { copy } from '../copy/en';
import { estimate } from '../insights/estimate';
import { fmt, parseTime } from '../lib/format';
import { elapsed } from '../store/state';
import type { Goal, Sample, Task } from '../store/types';

interface Props {
  task: Task;
  later: boolean;
  samples: Sample[];
  goal?: Goal;
  now: number;
  expanded: boolean;
  onToggleExpanded: () => void;
  onDone: (rect?: DOMRect) => void;
  onPlay: () => void;
  onPause: () => void;
  onOpenFocus: () => void;
  onRemove: () => void;
  onCycleRepeat: () => void;
  /** Correct the total time on a paused task. */
  onSetTime: (minutes: number) => void;
  /** Sits inside a block (shown smaller, indented). */
  inBlock?: boolean;
  /** Move into a block or out of it, from the task's menu. */
  move?: { label: string; onMove: () => void };
  /** Orca mode on or off. */
  onOrca?: () => void;
  /** Orca mode: pick the other thing's activity (null: nothing to log). */
  onAlso?: (cat: string | null) => void;
}

/** The other things people tend to do in Orca mode: a podcast (Growing), a call (Love & people)… */
const ALSO = ['growing', 'love', 'hobbies', 'selfcare', 'body', 'admin', 'work', 'other'];

export function TaskCard({ task, later, samples, goal, now, expanded, onToggleExpanded, onDone, onPlay, onPause, onOpenFocus, onRemove, onCycleRepeat, onSetTime, inBlock, move, onOrca, onAlso }: Props) {
  const [askAlso, setAskAlso] = useState(false);   // the small 'what else?' row is open
  const [fixing, setFixing] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const delRef = useRef<HTMLButtonElement>(null);
  // "Remove?" goes away with a click anywhere else, Esc, or after a few seconds.
  useEffect(() => {
    if (!confirmDel) return;
    const away = (e: Event) => { if (!delRef.current?.contains(e.target as Node)) setConfirmDel(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setConfirmDel(false); };
    const id = setTimeout(() => setConfirmDel(false), 5000);
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc);
    return () => { clearTimeout(id); document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [confirmDel]);
  const ref = useRef<HTMLDivElement>(null);
  const p = estimate(samples, task);
  const run = !!task.startedAt, e = elapsed(task, now);
  const paused = !run && task.actual >= 1;   // started earlier, carries on with ▶ until ticked off

  return (
    <div ref={ref} className={`task ${later ? 'later' : ''} ${inBlock ? 'inblock' : ''} ${task.block ? 'isblock' : ''} ${task.orca ? 'orca-on' : ''}`}>
      {onOrca && !task.block && (
        <button type="button" className={`orcatog ${task.orca ? 'on' : ''}`} aria-pressed={!!task.orca} aria-label={copy.today.orcaLabel} disabled={run}
          data-tip={task.orca ? copy.today.orcaOn : copy.today.orcaTip} onClick={onOrca}>🐋</button>
      )}
      {/* Delete: a small × in the top-left corner opens a clear question on the card */}
      <button ref={delRef} type="button" className={`deltog ${confirmDel ? 'ask' : ''}`} aria-label={confirmDel ? copy.today.removeSure : copy.today.remove}
        title={confirmDel ? copy.today.removeSure : copy.today.remove} onClick={() => (confirmDel ? onRemove() : setConfirmDel(true))}>{confirmDel ? copy.today.removeSure : '×'}</button>
      <button className="check" aria-label="Mark done" onClick={() => onDone(ref.current?.getBoundingClientRect())} />
      <div className="body">
        <div className="name" onClick={onToggleExpanded}>{task.title}</div>
        <div className="chips">
          {run
            ? <span className="chip run" onClick={onOpenFocus}>● {fmt(e)} / ~{fmt(p.min)}</span>
            : paused
              ? fixing != null
                ? <input className="chip-in" autoFocus aria-label={copy.today.timeSpent} value={fixing}
                    onChange={ev => setFixing(ev.target.value)}
                    onBlur={() => { const m = parseTime(fixing, true); if (m != null) onSetTime(m); setFixing(null); }}
                    onKeyDown={ev => { if (ev.key === 'Enter') ev.currentTarget.blur(); if (ev.key === 'Escape') setFixing(null); }} />
                : <button type="button" className="chip paused" title={copy.today.fixTime} onClick={() => setFixing(fmt(e))}>⏱ <u>{fmt(e)}</u> / ~{fmt(p.min)}</button>
              : <span className="chip">⏱ {e >= 1 ? `${fmt(e)} / ` : ''}~{fmt(p.min)}</span>}
          {/* Optional, never asked: a quiet '+ what else?' on Orca-mode tasks; once picked, Orca remembers it */}
          {task.orca && onAlso && !askAlso && (
            <button type="button" className="chip alsochip" title={task.alsoCat ? copy.today.alsoChange : copy.today.alsoAsk} onClick={() => setAskAlso(true)}>
              {task.alsoCat ? <>+ <CatIcon id={categoryByName(task.alsoCat).id} size={13} /> {categoryByName(task.alsoCat).name}</> : copy.today.alsoAdd}
            </button>
          )}
          {goal && <span className="chip goalchip">✧ {goal.title}</span>}
          {task.repeat && <span className="chip">{copy.today.repeatChip(task.repeat)}</span>}
        </div>
        {/* One row of activity icons (names on hover); × means nothing to log */}
        {askAlso && task.orca && onAlso && (
          <div className="alsopick" role="group" aria-label={copy.today.alsoAsk}>
            {ALSO.map(id => { const c = categoryByName(id); return (
              <button key={id} type="button" className={task.alsoCat === id ? 'on' : ''} aria-label={c.name} data-tip={c.name}
                onClick={() => { onAlso(id); setAskAlso(false); }}><CatIcon id={id} size={16} /></button>
            ); })}
            <button type="button" className="ap-x" aria-label={copy.today.alsoNone} title={copy.today.alsoNone} onClick={() => { onAlso(null); setAskAlso(false); }}>×</button>
          </div>
        )}
        {expanded && (
          <div className="more">~{fmt(p.min)}, {copy.why(p.why)}<button onClick={onCycleRepeat}>{copy.today.repeat(task.repeat)}</button>{move && <button onClick={move.onMove}>{move.label}</button>}<button onClick={onRemove}>{copy.today.remove}</button></div>
        )}
      </div>
      <button className={`icon play ${run ? 'on' : ''}`} aria-label={run ? copy.today.stop : paused ? copy.today.resume : copy.today.start} title={run ? copy.today.stop : paused ? copy.today.resume : copy.today.start} onClick={run ? onPause : onPlay}>
        <i className={run ? 'ic-stop' : 'ic-play'} aria-hidden="true" />
      </button>
    </div>
  );
}
