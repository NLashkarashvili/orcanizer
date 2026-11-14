/**
 * Orca seen from the front: round head, the two white eye patches, a white chin and belly,
 * flippers like little arms and the tail flukes like little feet. Optionally wearing a small
 * travelling cloak with a leaf clasp, for the "small steps" journey feeling.
 *
 * Flippers can wave or clap (CSS classes on the root: .wave / .clap), the whole body can hop (.hop).
 */
export function OrcaFront({ size = 48, cloak = false, className = '' }: { size?: number; cloak?: boolean; className?: string }) {
  return (
    <svg className={`orca-front ${className}`} width={size} height={size * 1.1} viewBox="0 0 100 110" aria-hidden="true">
      {cloak && (
        <g>
          {/* hood resting behind the head and a cloak over the shoulders */}
          <path fill="var(--cloak)" d="M20 52 C 16 30, 30 14, 50 14 C 70 14, 84 30, 80 52 C 76 40, 66 32, 50 32 C 34 32, 24 40, 20 52 Z" />
          <path fill="var(--cloak)" d="M22 56 C 14 74, 12 92, 16 102 L 84 102 C 88 92, 86 74, 78 56 Z" />
          <path fill="var(--cloak-edge)" d="M16 102 L 84 102 L 84 98 L 16 98 Z" opacity=".5" />
        </g>
      )}
      {/* dorsal fin peeking up behind the head */}
      {!cloak && <path fill="var(--orca)" d="M44 20 C 46 12, 50 5, 56 1 C 56 9, 57 15, 60 20 Z" />}
      {/* feet: the tail flukes */}
      <g className="of-feet">
        <path fill="var(--orca)" d="M50 98 C 44 98, 34 100, 28 106 C 36 108, 44 106, 50 102 Z" />
        <path fill="var(--orca)" d="M50 98 C 56 98, 66 100, 72 106 C 64 108, 56 106, 50 102 Z" />
      </g>
      {/* body and head */}
      <path fill="var(--orca)" d="M50 19 C 74 19, 85 33, 85 54 C 85 80, 71 100, 50 100 C 29 100, 15 80, 15 54 C 15 33, 26 19, 50 19 Z" />
      {/* white chin and belly */}
      <path fill="var(--orca-belly)" d="M33 63 C 40 69, 60 69, 67 63 C 66 72, 60 80, 56 86 C 54 91, 52 96, 50 97 C 48 96, 46 91, 44 86 C 40 80, 34 72, 33 63 Z" />
      {/* eye patches, eyes, smile, cheeks */}
      <ellipse fill="var(--orca-belly)" cx="29" cy="40" rx="9.5" ry="5.4" transform="rotate(-14 29 40)" />
      <ellipse fill="var(--orca-belly)" cx="71" cy="40" rx="9.5" ry="5.4" transform="rotate(14 71 40)" />
      <circle fill="var(--orca-belly)" cx="39" cy="50" r="3.4" /><circle fill="var(--orca)" cx="39.4" cy="50.4" r="2.2" /><circle fill="var(--orca-belly)" cx="40.2" cy="49.5" r=".7" />
      <circle fill="var(--orca-belly)" cx="61" cy="50" r="3.4" /><circle fill="var(--orca)" cx="61.4" cy="50.4" r="2.2" /><circle fill="var(--orca-belly)" cx="62.2" cy="49.5" r=".7" />
      <path d="M42 64.5 Q 50 69.5 58 64.5" stroke="var(--orca)" strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse fill="#FF8A73" opacity=".6" cx="31" cy="57" rx="3.4" ry="2" />
      <ellipse fill="#FF8A73" opacity=".6" cx="69" cy="57" rx="3.4" ry="2" />
      {cloak && <path fill="var(--leaf)" stroke="var(--cloak-edge)" strokeWidth=".8" d="M50 58 C 46 61, 46 66, 50 70 C 54 66, 54 61, 50 58 Z" />}
      {/* flippers as little arms */}
      <path className="of-arm left" fill="var(--orca)" d="M22 64 C 14 66, 8 74, 7 82 C 13 82, 20 76, 25 70 Z" />
      <path className="of-arm right" fill="var(--orca)" d="M78 64 C 86 66, 92 74, 93 82 C 87 82, 80 76, 75 70 Z" />
    </svg>
  );
}
