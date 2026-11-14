/**
 * Little orca faces for how a day or a week felt, used instead of 😣 😕 😐 🙂 😄.
 * A round head with the white eye patches and a small fin, so it reads as an orca even when tiny.
 * mood: 1 rough · 2 meh · 3 okay · 4 good · 5 great
 */
export function OrcaFace({ mood, size = 24 }: { mood: number; size?: number }) {
  const mouth = [
    'M14.5 29.5 Q 20 25.5 25.5 29.5',          // 1 rough: frown
    'M15 29 Q 20 27 25 29',                    // 2 meh: slight frown
    'M15.5 28 L 24.5 28',                      // 3 okay: flat
    'M14.5 27 Q 20 31.5 25.5 27',              // 4 good: smile
    'M13.5 26 Q 20 34 26.5 26 Q 20 29 13.5 26 Z', // 5 great: big open smile
  ][mood - 1];
  // Eye patches tilt with the mood: drooping for rough days, lifted for great ones.
  const tilt = [-24, -12, 0, 10, 18][mood - 1];
  const happyEyes = mood === 5;
  return (
    <svg className="orca-face" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <path fill="var(--orca)" d="M17 5 C 18 2, 20 0, 22 -1 C 22 2, 22.5 4, 24 6 Z" />
      <circle cx="20" cy="21" r="17" fill="var(--orca)" />
      <path fill="var(--orca-belly)" d="M12.5 33 C 16 37.6, 24 37.6, 27.5 33 C 24 35.2, 16 35.2, 12.5 33 Z" opacity=".9" />
      <ellipse fill="var(--orca-belly)" cx="11" cy="15" rx="5.2" ry="3.1" transform={`rotate(${tilt} 11 15)`} />
      <ellipse fill="var(--orca-belly)" cx="29" cy="15" rx="5.2" ry="3.1" transform={`rotate(${-tilt} 29 15)`} />
      {happyEyes ? (
        <>
          <path d="M12 21.5 Q 14.5 18.5 17 21.5" stroke="var(--orca-belly)" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M23 21.5 Q 25.5 18.5 28 21.5" stroke="var(--orca-belly)" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="14.5" cy="21" r="2.4" fill="var(--orca-belly)" /><circle cx="14.8" cy="21.3" r="1.4" fill="var(--orca)" />
          <circle cx="25.5" cy="21" r="2.4" fill="var(--orca-belly)" /><circle cx="25.8" cy="21.3" r="1.4" fill="var(--orca)" />
        </>
      )}
      <path d={mouth} stroke="var(--orca-belly)" strokeWidth="1.8" fill={mood === 5 ? 'var(--accent)' : 'none'} strokeLinecap="round" strokeLinejoin="round" />
      {mood === 1 && <path d="M28 24 C 27 26, 27 27.5, 28.5 28 C 30 27.5, 30 26, 29 24 L 28.5 23 Z" fill="var(--sky)" />}
      {mood >= 4 && <><ellipse cx="9.5" cy="24" rx="2.2" ry="1.3" fill="#FF8A73" opacity=".7" /><ellipse cx="30.5" cy="24" rx="2.2" ry="1.3" fill="#FF8A73" opacity=".7" /></>}
    </svg>
  );
}
