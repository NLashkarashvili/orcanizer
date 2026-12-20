import { useId } from 'react';
import { Orca } from './Orca';

/** The Orcanizer mark: Orca leaping in a round sea badge. Kept simple on purpose. */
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
        <g transform="translate(9 30) rotate(-18 41 23)"><Orca size={84} /></g>
      </g>
      <circle cx="50" cy="50" r="47" fill="none" stroke="var(--logo-ring)" strokeWidth="2" />
    </svg>
  );
}
