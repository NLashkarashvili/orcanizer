/**
 * Orca, the assistant inside Orcanizer. Drawn as an SVG so it's ours (there is no orca emoji)
 * and adapts to light/dark mode through CSS variables (--orca, --orca-belly, --orca-saddle).
 *
 * The drawing keeps what makes an orca an orca: a long sleek body, a tall dorsal fin,
 * the white eye patch above and behind the eye, the white flank patch sweeping towards the tail,
 * big paddle flippers and horizontal flukes.
 *
 * Looks:
 * - plain:  everyday Orca
 * - crown:  the day's one thing, arrivals
 * - royal:  crown and golden trident, a sea-king presence for revealing the week and the month
 */
export type OrcaLook = 'plain' | 'crown' | 'royal';

export function Orca({ size = 48, look = 'plain', className = '' }: { size?: number; look?: OrcaLook; className?: string }) {
  return (
    <svg className={`orca-svg ${className}`} width={size} height={(size * 90) / 160} viewBox="0 0 160 90" aria-hidden="true">
      {look === 'royal' && (
        <g className="orca-trident" transform="translate(88 90) rotate(52)">
          <path d="M0 0 L0 -96" stroke="var(--gold-edge)" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M-9 -84 Q 0 -79 9 -84" stroke="var(--gold-edge)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M-9 -84 L-9 -96 M9 -84 L9 -96 M0 -84 L0 -102" stroke="var(--gold-edge)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M-11.5 -94 L-9 -99 L-6.5 -94 M6.5 -94 L9 -99 L11.5 -94 M-2.6 -100 L0 -106 L2.6 -100" stroke="var(--gold-edge)"
            strokeWidth="2" fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <path className="orca-trident-spark" d="M0 -118 C .7 -113.6, 1.6 -112.7, 6 -112 C 1.6 -111.3, .7 -110.4, 0 -106 C -.7 -110.4, -1.6 -111.3, -6 -112 C -1.6 -112.7, -.7 -113.6, 0 -118 Z" fill="var(--gold)" />
        </g>
      )}
      <path fill="var(--orca)" d="M26 47 C 18 46, 11 42, 4 36 C 2 41, 3 45, 9 48.5 C 3 52, 2 56, 4 61 C 11 55, 18 51, 26 50 Z" />
      <path fill="var(--orca)" d="M80 32 C 84 22, 84 12, 81 3 C 90 11, 99 21, 104 31 Z" />
      <path fill="var(--orca)" d="M151 47 C 151 39, 141 32, 125 30.5 C 105 29, 82 29, 63 33 C 47 37, 34 43, 24 46 L 24 50 C 36 54, 54 60, 82 62 C 106 64, 130 62, 143 56.5 C 149 54, 151 51, 151 47 Z" />
      <path fill="var(--orca-belly)" d="M150.5 49 C 147 52.5, 140 54.5, 128 55.5 C 112 57, 94 56.5, 78 55 C 90 61, 112 64, 132 61 C 143 59, 149.5 54.5, 150.5 49 Z" />
      <path fill="var(--orca-belly)" d="M80 59.5 C 67 58, 55 54, 46 47.5 C 55 48.5, 65 51, 74 54.5 C 77.5 56, 79.5 57.8, 80 59.5 Z" />
      <path fill="var(--orca-saddle)" d="M78 32.5 C 72 35.5, 62 36.5, 52 36 C 60 33, 70 31.5, 78 32.5 Z" />
      <ellipse fill="var(--orca-belly)" cx="121" cy="38.5" rx="10" ry="3.6" transform="rotate(-10 121 38.5)" />
      <circle fill="var(--orca-belly)" cx="132.5" cy="43" r="2.5" />
      <circle fill="var(--orca)" cx="133" cy="43.2" r="1.6" />
      <circle fill="var(--orca-belly)" cx="133.6" cy="42.6" r=".5" />
      <path d="M137 53.5 Q 143 56.5 149 51.5" stroke="var(--orca)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <ellipse fill="#FF8A73" opacity=".65" cx="136" cy="49.5" rx="3" ry="1.5" />
      {(look === 'crown' || look === 'royal') && (
        <g transform="rotate(8 126 31)">
          <path d="M116 31 L117.5 21 L122 26.5 L126 18 L130 26.5 L134.5 21 L136 31 Z" fill="var(--gold)" stroke="var(--gold-edge)" strokeWidth=".9" strokeLinejoin="round" />
          <circle cx="126" cy="18" r="1.6" fill="var(--accent)" />
        </g>
      )}
      <path fill="var(--orca)" d="M113 59 C 114.5 67, 110 76, 100.5 78.5 C 97 79, 96.5 75, 99 71 C 102 66, 104 62, 105 59 Z" />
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

/** A four-point sparkle. */
export function Sparkle({ size = 12, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 10 10" aria-hidden="true">
      <path d="M5 0 C 5.6 3.6, 6.4 4.4, 10 5 C 6.4 5.6, 5.6 6.4, 5 10 C 4.4 6.4, 3.6 5.6, 0 5 C 3.6 4.4, 4.4 3.6, 5 0 Z" fill="var(--gold)" />
    </svg>
  );
}
