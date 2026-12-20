import { Orca } from './Orca';

/** Sherlock Orca: Orca with a magnifying glass that sweeps back and forth, looking for patterns in your week. */
export function OrcaSleuth({ size = 34 }: { size?: number }) {
  return (
    <span className="sleuth" style={{ ['--s' as string]: `${size}px` }} aria-hidden="true">
      <Orca size={size} pose="rest" />
      <svg className="loupe" viewBox="0 0 24 24" width={size * 0.55} height={size * 0.55}>
        <circle cx="10" cy="10" r="6.5" fill="color-mix(in srgb, var(--sky) 25%, transparent)" stroke="var(--ink)" strokeWidth="2.2" />
        <path d="M15 15 L21 21" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
        <path d="M7 8 Q8.5 6 10.5 6.2" stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </svg>
    </span>
  );
}
