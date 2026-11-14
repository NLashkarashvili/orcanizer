import type { ReactNode } from 'react';
import { Orca } from './Orca';

/**
 * Orca thinking: gently floating with a thought cloud (three little bubbles leading up to it).
 * The cloud shows `children`, or softly pulsing dots when there is nothing to say yet.
 */
export function OrcaThinking({ size = 80, children, className = '' }: { size?: number; children?: ReactNode; className?: string }) {
  return (
    <span className={`thinking ${className}`} style={{ ['--s' as string]: `${size}px` }}>
      <span className="th-orca"><Orca size={size} pose="rest" /></span>
      <span className="th-trail" aria-hidden="true"><i /><i /><i /></span>
      <span className="th-cloud">{children ?? <span className="th-dots" aria-hidden="true"><i /><i /><i /></span>}</span>
    </span>
  );
}
