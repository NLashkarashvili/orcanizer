import { useRef } from 'react';
import { Star } from './Orca';
import { copy } from '../copy/en';
import { engine } from '../insights/engine';
import { fmt } from '../lib/format';
import { elapsed, isStar } from '../store/state';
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
  onStar: () => void;
  onPlay: () => void;
  onPause: () => void;
  onOpenFocus: () => void;
  onRemove: () => void;
  onCycleRepeat: () => void;
}

export function TaskCard({ task, later, samples, goal, now, expanded, onToggleExpanded, onDone, onStar, onPlay, onPause, onOpenFocus, onRemove, onCycleRepeat }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const p = engine.predict(samples, task.title, task.guess);
  const run = !!task.startedAt, e = elapsed(task, now), star = isStar(task);
  const paused = !run && task.actual >= 1;   // started earlier, carries on with ▶ until ticked off

  return (
    <div ref={ref} className={`task ${later ? 'later' : ''} ${star ? 'starred' : ''}`}>
      <button className="check" aria-label="Mark done" onClick={() => onDone(ref.current?.getBoundingClientRect())} />
      <div className="body">
        <div className="name" onClick={onToggleExpanded}>{task.title}</div>
        <div className="chips">
          {run
            ? <span className="chip run" onClick={onOpenFocus}>● {fmt(e)} / ~{fmt(p.min)}</span>
            : paused
              ? <span className="chip paused">❚❚ {copy.today.paused} · {fmt(e)} / ~{fmt(p.min)}</span>
              : <span className="chip">⏱ {e >= 1 ? `${fmt(e)} / ` : ''}~{fmt(p.min)}</span>}
          {goal && <span className="chip goalchip">{goal.emoji} {goal.title}</span>}
          {task.repeat && <span className="chip">{copy.today.repeatChip(task.repeat)}</span>}
        </div>
        {expanded && (
          <div className="more">~{fmt(p.min)}, {copy.why(p.why)}<button onClick={onCycleRepeat}>{copy.today.repeat(task.repeat)}</button><button onClick={onRemove}>{copy.today.remove}</button></div>
        )}
      </div>
      <button className={`icon star ${star ? 'on' : ''}`} title={copy.today.starTitle} onClick={onStar}><Star on={star} /></button>
      <button className={`icon play ${run ? 'on' : ''}`} aria-label={run ? 'Pause' : paused ? copy.today.resume : 'Start'} title={paused ? copy.today.resume : undefined} onClick={run ? onPause : onPlay}>
        {run ? '❚❚' : '▶'}
      </button>
    </div>
  );
}
