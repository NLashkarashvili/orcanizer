import { useId } from 'react';
import { Orca } from './Orca';

/** The Orcanizer mark: a round sea badge with crowned Orca leaping over a wave. */
export function Logo({ size = 56 }: { size?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--logo-sky)" /><stop offset="1" stopColor="var(--logo-sea)" />
        </linearGradient>
        <clipPath id={`${id}-clip`}><circle cx="50" cy="50" r="48" /></clipPath>
      </defs>
      <circle cx="50" cy="50" r="48" fill={`url(#${id}-sea)`} />
      <g clipPath={`url(#${id}-clip)`}>
        <path fill="var(--logo-wave-back)" d="M0 70 Q 12.5 63 25 70 T 50 70 T 75 70 T 100 70 V 100 H 0 Z" />
        <g transform="translate(9 26) rotate(-22 41 23)"><Orca size={84} look="crown" /></g>
        <path fill="var(--logo-wave)" d="M0 76 Q 12.5 70 25 76 T 50 76 T 75 76 T 100 76 V 100 H 0 Z" />
      </g>
      <circle cx="50" cy="50" r="47" fill="none" stroke="var(--logo-ring)" strokeWidth="2" />
    </svg>
  );
}
