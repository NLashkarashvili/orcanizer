/**
 * Orca, the assistant inside Orcanizer. Drawn as an SVG so it's ours (there is no orca emoji)
 * and adapts to light/dark mode through CSS variables (--orca, --orca-belly).
 *
 * Looks:
 * - plain:     everyday Orca
 * - crown:     the day's one thing / celebrations
 * - fairy:     wings and a wand, for revealing the week's numbers
 * - traveller: a small backpack and walking stick, for the small-steps journey in Goals
 */
export type OrcaLook = 'plain' | 'crown' | 'fairy' | 'traveller';

export function Orca({ size = 48, look = 'plain', className = '' }: { size?: number; look?: OrcaLook; className?: string }) {
  return (
    <svg className={`orca-svg ${className}`} width={size} height={(size * 80) / 120} viewBox="0 0 120 80" aria-hidden="true">
      <g transform="translate(2,6)">
        {look === 'fairy' && (
          <g className="orca-wings">
            <path d="M58 28 C 46 6, 28 0, 22 10 C 18 20, 34 28, 58 31 Z" fill="var(--wing)" stroke="var(--wing-edge)" strokeWidth=".8" />
            <path d="M63 28 C 60 10, 70 -2, 79 4 C 86 10, 78 23, 66 30 Z" fill="var(--wing)" stroke="var(--wing-edge)" strokeWidth=".8" />
            <path d="M30 12 C 38 14, 46 20, 54 28" stroke="var(--wing-edge)" strokeWidth=".6" fill="none" opacity=".7" />
          </g>
        )}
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
        {look === 'traveller' && (
          <g>
            {/* backpack resting on the back, with a strap */}
            <path d="M40 46 C 42 40, 44 36, 46 32" stroke="var(--pack-edge)" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <g transform="rotate(-12 38 26)">
              <rect x="29" y="17" width="19" height="15" rx="4.5" fill="var(--pack)" />
              <path d="M29 22 Q 38.5 26 48 22" stroke="var(--pack-edge)" strokeWidth="1.6" fill="none" />
              <circle cx="38.5" cy="24.6" r="1.3" fill="var(--pack-edge)" />
            </g>
            {/* walking stick, held by the flipper */}
            <path d="M76 44 L 63 86" stroke="var(--stick)" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        )}
        <path fill="var(--orca)" d="M72 56 C 70 63, 66 68, 60 70 C 62 64, 64 60, 66 57 Z" />
        {look === 'fairy' && (
          <g className="orca-wand">
            <path d="M68 62 L 92 74" stroke="var(--gold-edge)" strokeWidth="2" strokeLinecap="round" />
            <path d="M96 70 L97.8 74 L102 74.4 L98.8 77.2 L99.8 81.4 L96 79.2 L92.2 81.4 L93.2 77.2 L90 74.4 L94.2 74 Z"
              fill="var(--gold)" stroke="var(--gold-edge)" strokeWidth=".6" strokeLinejoin="round" />
          </g>
        )}
        {look === 'crown' && (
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

/** A four-point sparkle, used around Fairy Orca. */
export function Sparkle({ size = 12, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 10 10" aria-hidden="true">
      <path d="M5 0 C 5.6 3.6, 6.4 4.4, 10 5 C 6.4 5.6, 5.6 6.4, 5 10 C 4.4 6.4, 3.6 5.6, 0 5 C 3.6 4.4, 4.4 3.6, 5 0 Z" fill="var(--gold)" />
    </svg>
  );
}
