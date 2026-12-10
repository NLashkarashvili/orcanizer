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
}

export function TaskCard({ task, later, samples, goal, now, expanded, onToggleExpanded, onDone, onPlay, onPause, onOpenFocus, onRemove, onCycleRepeat, onSetTime, inBlock, move, onOrca }: Props) {
  const [fixing, setFixing] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  // The question goes away by itself if nothing is chosen.
  useEffect(() => { if (!confirmDel) return; const id = setTimeout(() => setConfirmDel(false), 4000); return () => clearTimeout(id); }, [confirmDel]);
  const ref = useRef<HTMLDivElement>(null);
  const p = estimate(samples, task);
  const run = !!task.startedAt, e = elapsed(task, now);
  const paused = !run && task.actual >= 1;   // started earlier, carries on with ▶ until ticked off

  return (
    <div ref={ref} className={`task ${later ? 'later' : ''} ${inBlock ? 'inblock' : ''} ${task.block ? 'isblock' : ''} ${task.orca ? 'orca-on' : ''}`}>
      {confirmDel && (
        <div className="delask" role="alertdialog" aria-label={copy.today.removeAsk(task.title)} onKeyDown={e => { if (e.key === 'Escape') setConfirmDel(false); }}>
          <span>{copy.today.removeAsk(task.title)}</span>
          <button type="button" className="keep" autoFocus onClick={() => setConfirmDel(false)}>{copy.today.keep}</button>
          <button type="button" className="del" onClick={onRemove}>{copy.today.remove}</button>
        </div>
      )}
      {onOrca && !task.block && (
        <button type="button" className={`orcatog ${task.orca ? 'on' : ''}`} aria-pressed={!!task.orca} aria-label={copy.today.orcaLabel}
          data-tip={task.orca ? copy.today.orcaOn : copy.today.orcaTip} onClick={onOrca}>🐋</button>
      )}
      {/* Delete: a small × in the top-left corner opens a clear question on the card */}
      {!confirmDel && <button type="button" className="deltog" aria-label={copy.today.remove} title={copy.today.remove} onClick={() => setConfirmDel(true)}>×</button>}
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
          {goal && <span className="chip goalchip">✧ {goal.title}</span>}
          {task.repeat && <span className="chip">{copy.today.repeatChip(task.repeat)}</span>}
        </div>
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
