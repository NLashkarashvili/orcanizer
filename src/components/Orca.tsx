/**
 * Orca, the assistant inside Orcanizer. Drawn as an SVG so it's ours (there is no orca emoji)
 * and adapts to light/dark mode through CSS variables (--orca, --orca-belly).
 */
export function Orca({ size = 48, crown = false, className = '' }: { size?: number; crown?: boolean; className?: string }) {
  return (
    <svg className={`orca-svg ${className}`} width={size} height={(size * 80) / 120} viewBox="0 0 120 80" aria-hidden="true">
      <g transform="translate(2,6)">
        <path fill="var(--orca)" d="M32 38 C 24 35, 17 30, 14 24 C 10 19, 4 17, -1 19 C 3 21, 7 24, 9 27 C 5 29, 2 32, 1 37 C 6 34, 10 33, 14 33 C 18 41, 25 48, 34 52 Z" />
        <path fill="var(--orca)" d="M52 26 C 53 16, 55 8, 58 3 C 60 12, 64 20, 70 26 Z" />
        <path fill="var(--orca)" d="M22 46 C 26 30, 52 22, 80 23 C 100 24, 112 33, 113 43 C 114 52, 104 58, 88 60 C 66 62, 40 60, 28 54 C 23 52, 21 49, 22 46 Z" />
        <path fill="var(--orca-belly)" d="M42 57 C 60 61, 88 60, 102 54 C 108 51, 112 47, 112.5 44 C 104 50, 88 53, 72 52 C 60 51, 50 53, 42 57 Z" />
        <path fill="var(--orca-saddle)" d="M44 31 C 52 28, 62 28, 70 30 C 62 32, 52 33, 44 31 Z" />
        <ellipse fill="var(--orca-belly)" cx="90" cy="36" rx="8" ry="3.6" transform="rotate(-10 90 36)" />
        <circle fill="var(--orca)" cx="87.5" cy="36.6" r="1.9" />
        <circle fill="var(--orca-belly)" cx="88.1" cy="36" r=".6" />
        <ellipse fill="#FF8A73" opacity=".7" cx="100" cy="47" rx="3" ry="1.6" />
        <path d="M103 49.5 Q 107.5 52 111.5 48.5" stroke="var(--orca-belly)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <path fill="var(--orca)" d="M72 56 C 70 63, 66 68, 60 70 C 62 64, 64 60, 66 57 Z" />
        {crown && (
          <g transform="rotate(12 94 22)">
            <path d="M84 27 L85.5 17 L90 22.5 L94 14 L98 22.5 L102.5 17 L104 27 Z" fill="var(--gold)" stroke="var(--gold-edge)" strokeWidth=".8" strokeLinejoin="round" />
            <circle cx="94" cy="14" r="1.5" fill="var(--accent)" />
          </g>
        )}
      </g>
    </svg>
  );
}

/** The crown that marks today's one thing. Outline when off, gold when on. */
export function Crown({ on, size = 20 }: { on: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 18 L4.5 7 L9 12 L12 4.5 L15 12 L19.5 7 L21 18 Z" strokeLinejoin="round" strokeWidth="1.8"
        fill={on ? 'var(--gold)' : 'none'} stroke={on ? 'var(--gold-edge)' : 'currentColor'} />
      {on && <circle cx="12" cy="4.5" r="1.6" fill="var(--accent)" />}
    </svg>
  );
}
