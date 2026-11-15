/**
 * Little orca faces for how a day or a week felt, used instead of 😣 😕 😐 🙂 😄.
 * Emoji-simple: a soft, wide head in one calm colour family, the orca's white eye patches as big eyes,
 * one small fin, and dark, bold expressions (like real emoji) so each mood reads at a glance, even when tiny.
 * mood: 1 rough · 2 meh · 3 okay · 4 good · 5 great
 */
export function OrcaFace({ mood, size = 24 }: { mood: number; size?: number }) {
  // Each mood has its own bright colour, from cool (rough) to warm (great), so they're easy to tell apart.
  const ink = `var(--face-${mood})`, pupil = 'var(--face-ink)', white = '#FFFFFF';
  const line = { stroke: pupil, strokeWidth: 3, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const brow = { stroke: pupil, strokeWidth: 2.6, fill: 'none', strokeLinecap: 'round' as const };
  return (
    <svg className="orca-face" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <path fill={ink} d="M18 7 C 19.5 3.6, 22 1, 25.5 -0.6 C 24.8 2.6, 24.8 5, 26.4 7.6 Z" />
      <path fill={ink} d="M20 5 C 32 5, 38 12, 38 21 C 38 31, 30 37, 20 37 C 10 37, 2 31, 2 21 C 2 12, 8 5, 20 5 Z" />
      <ellipse fill={white} cx="12.6" cy="18.5" rx="6.4" ry="5.6" />
      <ellipse fill={white} cx="27.4" cy="18.5" rx="6.4" ry="5.6" />

      {mood === 1 && <>
        {/* rough: worried brows, eyes looking down, big frown, a tear */}
        <path {...brow} d="M6.5 11.2 Q 11 12.2 16 9.4" /><path {...brow} d="M33.5 11.2 Q 29 12.2 24 9.4" />
        <circle fill={pupil} cx="12.8" cy="20.6" r="3.3" /><circle fill={white} cx="13.9" cy="19.4" r="1.1" />
        <circle fill={pupil} cx="27.2" cy="20.6" r="3.3" /><circle fill={white} cx="28.3" cy="19.4" r="1.1" />
        <path {...line} d="M13.5 31.5 Q 20 25.5 26.5 31.5" />
        <path d="M32.6 23.4 C 31 26.3, 31 28.4, 33.2 29.2 C 35.4 28.4, 35.4 26.3, 33.8 23.4 L 33.2 22.2 Z" fill="#D4EEFF" stroke={white} strokeWidth=".8" />
      </>}

      {mood === 2 && <>
        {/* meh: heavy half-closed lids, wobbly mouth */}
        <circle fill={pupil} cx="13.2" cy="20" r="3.3" /><circle fill={pupil} cx="26.8" cy="20" r="3.3" />
        <path fill={ink} d="M5.4 12 H 19.8 V 18.6 H 5.4 Z M20.2 12 H 34.6 V 18.6 H 20.2 Z" />
        <path stroke={pupil} strokeWidth="2" strokeLinecap="round" d="M6.6 18.6 H 18.6 M21.4 18.6 H 33.4" />
        <path {...line} d="M14.5 29.5 Q 17.2 27.5 20 29.5 T 25.5 29.5" />
      </>}

      {mood === 3 && <>
        {/* okay: calm eyes, straight mouth */}
        <circle fill={pupil} cx="13.2" cy="19" r="3.4" /><circle fill={white} cx="14.4" cy="17.7" r="1.15" />
        <circle fill={pupil} cx="26.8" cy="19" r="3.4" /><circle fill={white} cx="28" cy="17.7" r="1.15" />
        <path {...line} d="M14.5 29 H 25.5" />
      </>}

      {mood === 4 && <>
        {/* good: bright eyes, wide smile, blush */}
        <circle fill={pupil} cx="13.2" cy="18.6" r="3.5" /><circle fill={white} cx="14.5" cy="17.2" r="1.25" />
        <circle fill={pupil} cx="26.8" cy="18.6" r="3.5" /><circle fill={white} cx="28.1" cy="17.2" r="1.25" />
        <path {...line} d="M12.5 26.8 Q 20 34 27.5 26.8" />
      </>}

      {mood === 5 && <>
        {/* great: happy closed eyes, big open laugh, blush */}
        <path {...line} stroke={pupil} strokeWidth="2.6" d="M8.6 20.2 Q 12.6 14.4 16.6 20.2" />
        <path {...line} stroke={pupil} strokeWidth="2.6" d="M23.4 20.2 Q 27.4 14.4 31.4 20.2" />
        <path d="M11.5 25.2 Q 20 25.6 28.5 25.2 Q 27.5 35 20 35 Q 12.5 35 11.5 25.2 Z" fill="#7A1F2B" stroke={pupil} strokeWidth="2" strokeLinejoin="round" />
        <path d="M15 32.2 Q 20 29.2 25 32.2 Q 23.5 34.6 20 34.6 Q 16.5 34.6 15 32.2 Z" fill="#FF7A8A" />
      </>}

      {mood >= 4 && <><ellipse cx="7.6" cy="26.2" rx="2.8" ry="1.7" fill="#FF8AA0" opacity=".85" /><ellipse cx="32.4" cy="26.2" rx="2.8" ry="1.7" fill="#FF8AA0" opacity=".85" /></>}
    </svg>
  );
}
