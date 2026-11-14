/**
 * Little orca faces for how a day or a week felt, used instead of 😣 😕 😐 🙂 😄.
 * Emoji-simple: a soft, wide head, and the orca's white eye patches used as big cute eyes
 * with shiny pupils. One simple mouth per mood.
 * mood: 1 rough · 2 meh · 3 okay · 4 good · 5 great
 */
export function OrcaFace({ mood, size = 24 }: { mood: number; size?: number }) {
  // Their own bright colour (like yellow smileys), so they stand out in light and dark mode.
  const ink = 'var(--face)', pupil = 'var(--face-ink)', white = '#FFFFFF';
  const mouth = [
    'M16.5 29.5 Q 20 27 23.5 29.5',     // rough: frown
    'M17 29 Q 20 28 23 29',             // meh: tiny frown
    'M17 28.6 L 23 28.6',               // okay: flat
    'M16.5 27.8 Q 20 30.8 23.5 27.8',   // good: smile
  ][mood - 1];
  const look = mood === 1 ? 1.4 : mood === 2 ? 0.6 : 0;   // sad pupils look down a little
  return (
    <svg className="orca-face" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      {/* one small dorsal fin on top: says 'orca' at a glance */}
      <path fill={ink} d="M18 7 C 19.5 3.6, 22 1, 25.5 -0.6 C 24.8 2.6, 24.8 5, 26.4 7.6 Z" />
      {/* soft, wide head */}
      <path fill={ink} d="M20 5 C 32 5, 38 12, 38 21 C 38 31, 30 37, 20 37 C 10 37, 2 31, 2 21 C 2 12, 8 5, 20 5 Z" />
      {/* the eye patches, as big eyes */}
      <ellipse fill={white} cx="12.6" cy="18" rx="6.4" ry="5.6" />
      <ellipse fill={white} cx="27.4" cy="18" rx="6.4" ry="5.6" />
      {mood === 5 ? (
        <>
          <path d="M9.2 19.6 Q 12.6 15 16 19.6" stroke={pupil} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M24 19.6 Q 27.4 15 30.8 19.6" stroke={pupil} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle fill={pupil} cx="13.4" cy={18.6 + look} r="3.4" /><circle fill={white} cx="14.6" cy={17.3 + look} r="1.15" />
          <circle fill={pupil} cx="26.6" cy={18.6 + look} r="3.4" /><circle fill={white} cx="27.8" cy={17.3 + look} r="1.15" />
        </>
      )}
      {/* meh: half-closed, sleepy-bored lids */}
      {mood === 2 && <><rect x="5.6" y="11.5" width="14" height="6" fill={ink} /><rect x="20.4" y="11.5" width="14" height="6" fill={ink} /><path d="M6.4 17.5 L 18.8 17.5 M21.2 17.5 L 33.6 17.5" stroke={white} strokeWidth="1" opacity=".5" /></>}
      {mood === 5
        ? <path d="M15.5 26.4 Q 20 33 24.5 26.4 Z" fill="var(--accent)" stroke={white} strokeWidth="1.6" strokeLinejoin="round" />
        : <path d={mouth} stroke={white} strokeWidth="1.8" fill="none" strokeLinecap="round" />}
      {mood === 1 && <path d="M30.5 23 C 29.4 25.2, 29.4 26.8, 31 27.4 C 32.6 26.8, 32.6 25.2, 31.5 23 L 31 22 Z" fill="#D4EEFF" stroke="#FFFFFF" strokeWidth=".8" />}
      {mood >= 4 && <><ellipse cx="8.6" cy="25.6" rx="2.6" ry="1.5" fill="#FF8A9A" opacity=".75" /><ellipse cx="31.4" cy="25.6" rx="2.6" ry="1.5" fill="#FF8A9A" opacity=".75" /></>}
    </svg>
  );
}
