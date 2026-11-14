import type { Milestone } from '../store/types';
import { Orca } from './Orca';

/**
 * A goal as a little journey: one stepping stone per step along a winding trail,
 * Traveller Orca standing at the next step, and a flag at the end (crowned Orca once it's reached).
 */
export function Journey({ steps }: { steps: Milestone[] }) {
  if (!steps.length) return null;
  const n = steps.length;
  const done = steps.filter(m => m.done).length;
  const complete = done === n;
  const x = (i: number) => 6 + (i / n) * 86;                    // % positions; the flag sits at i = n
  const y = (i: number) => 26 + Math.sin((i / n) * Math.PI * 2) * 7;
  const at = complete ? n : steps.findIndex(m => !m.done);
  const trail = Array.from({ length: n + 1 }, (_, i) => `${i ? 'L' : 'M'} ${x(i) * 3} ${y(i)}`).join(' ');

  return (
    <div className="journey" aria-label={`${done} of ${n} steps`}>
      <svg viewBox="0 0 300 44" preserveAspectRatio="none" className="j-trail" aria-hidden="true">
        <path d={trail} />
      </svg>
      {steps.map((m, i) => (
        <span key={m.id} className={`j-stone ${m.done ? 'done' : ''}`} style={{ left: `${x(i)}%`, top: y(i) }} title={m.title} />
      ))}
      <span className="j-flag" style={{ left: `${x(n)}%`, top: y(n) }}>🏁</span>
      <span className={`j-orca ${complete ? 'arrived' : ''}`} style={{ left: `${x(at)}%`, top: y(at) }}>
        <Orca size={44} look={complete ? 'crown' : 'traveller'} />
      </span>
    </div>
  );
}
