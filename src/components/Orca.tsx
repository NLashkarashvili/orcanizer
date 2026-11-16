import { useId } from 'react';

/**
 * Orca, the assistant inside Orcanizer. Drawn as an SVG so it's ours (there is no orca emoji)
 * and adapts to light/dark mode through CSS variables (--orca, --orca-belly, --orca-saddle).
 *
 * The drawing keeps what makes an orca an orca: a long sleek body, a tall dorsal fin,
 * the white eye patch above and behind the eye, the white flank patch sweeping towards the tail,
 * big paddle flippers and horizontal flukes.
 *
 * It has a simple "skeleton": the body is split into three segments that bend at two joints,
 * so the tail can curl and beat up and down like a real orca instead of the whole drawing tilting.
 *
 * Looks:  plain · crown (the day's one thing) · royal (crown + golden trident) · hobbit (cloak, leaf brooch and a little bottle of light: goals)
 * Poses:  rest (gently curled, slow beat) · swim (faster beat) · stand (upright on its tail, curled)
 */
export type OrcaLook = 'plain' | 'crown' | 'royal' | 'hobbit';
export type OrcaPose = 'still' | 'rest' | 'swim' | 'stand';

// Joints in drawing coordinates: where the rear body meets the torso, and where the flukes meet the tail stock.
const HIP: [number, number] = [80, 47];
const ANKLE: [number, number] = [32, 48];

// Base curl (degrees, positive = tail curls down/forward), beat amplitude, and beat duration (s) for each pose.
const POSES: Record<OrcaPose, { hip: number; ankle: number; amp: number; dur: number }> = {
  still: { hip: -4, ankle: -8, amp: 0, dur: 0 },
  rest: { hip: -5, ankle: -10, amp: 4, dur: 3.2 },
  swim: { hip: 0, ankle: 0, amp: 10, dur: 1.15 },
  stand: { hip: 16, ankle: 26, amp: 7, dur: 1.6 },
};

const BODY = 'M151 47 C 151 39, 141 32, 125 30.5 C 105 29, 82 29, 63 33 C 47 37, 34 43, 24 46 L 24 50 C 36 54, 54 60, 82 62 C 106 64, 130 62, 143 56.5 C 149 54, 151 51, 151 47 Z';
const FLUKES = 'M26 47 C 18 46, 11 42, 4 36 C 2 41, 3 45, 9 48.5 C 3 52, 2 56, 4 61 C 11 55, 18 51, 26 50 Z';
const FLANK = 'M80 59.5 C 67 58, 55 54, 46 47.5 C 55 48.5, 65 51, 74 54.5 C 77.5 56, 79.5 57.8, 80 59.5 Z';
const SADDLE = 'M78 32.5 C 72 35.5, 62 36.5, 52 36 C 60 33, 70 31.5, 78 32.5 Z';

const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A smooth back-and-forth rotation around a joint, optionally started part-way through (phase lag). */
function Beat({ base, amp, dur, at, lag = 0 }: { base: number; amp: number; dur: number; at: [number, number]; lag?: number }) {
  if (!amp || reduceMotion()) return null;
  const v = (a: number) => `${a} ${at[0]} ${at[1]}`;
  return (
    <animateTransform attributeName="transform" type="rotate" dur={`${dur}s`} begin={`${-lag * dur}s`} repeatCount="indefinite"
      values={`${v(base - amp)}; ${v(base + amp)}; ${v(base - amp)}`} keyTimes="0; 0.5; 1"
      calcMode="spline" keySplines="0.45 0 0.55 1; 0.45 0 0.55 1" />
  );
}

export function Orca({ size = 48, look = 'plain', pose = 'still', sleepy = false, className = '' }: {
  size?: number; look?: OrcaLook; pose?: OrcaPose; sleepy?: boolean; className?: string;
}) {
  const id = useId().replace(/:/g, '');
  const p = POSES[pose];
  const crowned = look === 'crown' || look === 'royal';
  return (
    <svg className={`orca-svg pose-${pose} ${className}`} width={size} height={(size * 90) / 160} viewBox="0 0 160 90" overflow="visible" aria-hidden="true">
      <defs>
        <clipPath id={`${id}-front`}><rect x="70" y="-60" width="120" height="200" /></clipPath>
        <clipPath id={`${id}-mid`}><rect x="22" y="-60" width="62" height="200" /></clipPath>
        <clipPath id={`${id}-tail`}><rect x="-20" y="-60" width="56" height="200" /></clipPath>
        <radialGradient id={`${id}-light`}><stop offset="0" stopColor="var(--phial-light)" stopOpacity=".95" /><stop offset="1" stopColor="var(--phial-light)" stopOpacity="0" /></radialGradient>
      </defs>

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

      {/* rear body, bending at the hip */}
      <g transform={`rotate(${p.hip} ${HIP[0]} ${HIP[1]})`}>
        <Beat base={p.hip} amp={p.amp} dur={p.dur} at={HIP} />
        {/* flukes, bending at the ankle and trailing the body slightly */}
        <g transform={`rotate(${p.ankle} ${ANKLE[0]} ${ANKLE[1]})`}>
          <Beat base={p.ankle} amp={p.amp * 1.8} dur={p.dur} at={ANKLE} lag={0.18} />
          <path fill="var(--orca)" d={FLUKES} />
          <path fill="var(--orca)" d={BODY} clipPath={`url(#${id}-tail)`} />
        </g>
        <path fill="var(--orca)" d={BODY} clipPath={`url(#${id}-mid)`} />
        {/* rounded joint so the tail stock bends smoothly */}
        <ellipse fill="var(--orca)" cx={ANKLE[0]} cy={ANKLE[1]} rx="4.6" ry="4.4" />
        <path fill="var(--orca-belly)" d={FLANK} />
        <path fill="var(--orca-saddle)" d={SADDLE} />
      </g>

      {/* rounded hip joint: fills the bend between rear body and torso, like muscle under the skin */}
      <ellipse fill="var(--orca)" cx={HIP[0]} cy="46" rx="15.5" ry="15.6" />

      {/* head and torso */}
      <g clipPath={`url(#${id}-front)`}>
        <path fill="var(--orca)" d={BODY} />
        <path fill="var(--orca-belly)" d="M150.5 49 C 147 52.5, 140 54.5, 128 55.5 C 112 57, 94 56.5, 78 55 C 90 61, 112 64, 132 61 C 143 59, 149.5 54.5, 150.5 49 Z" />
      </g>
      <path fill="var(--orca)" d="M80 32 C 84 22, 84 12, 81 3 C 90 11, 99 21, 104 31 Z" />
      {look === 'hobbit' && <>
        {/* a little travelling cloak over the shoulders, pinned with a leaf */}
        <path fill="var(--cloak)" d="M117 31 C 110 28.5, 100 28, 92 30 C 88 32.5, 84.5 35, 81 37 C 84 43, 84.5 49, 82.5 55 C 87 52, 91 54.5, 95.5 51.5 C 99.5 54, 104 51.5, 108.5 52.5 C 111 45, 114 38, 117 31 Z" />
        <path fill="var(--cloak-shade)" d="M92 30 C 88 32.5, 84.5 35, 81 37 C 84 43, 84.5 49, 82.5 55 C 85 53.4, 87.5 53.2, 90 53.4 C 91.5 45, 92.5 37, 92 30 Z" />
      </>}
      <ellipse fill="var(--orca-belly)" cx="121" cy="38.5" rx="10" ry="3.6" transform="rotate(-10 121 38.5)" />
      {look === 'hobbit' && <>
        <path d="M110 42 C 113 38, 117.5 38, 118 41 C 115.5 43.5, 112.5 44, 110 42 Z" fill="var(--leaf)" stroke="var(--gold-edge)" strokeWidth=".7" />
      </>}
      {sleepy
        ? <path d="M129.8 43 Q 132.8 46.2 135.8 43" stroke="var(--orca-belly)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        : <>
          <circle fill="var(--orca-belly)" cx="132.5" cy="43" r="2.5" />
          <circle fill="var(--orca)" cx="133" cy="43.2" r="1.6" />
          <circle fill="var(--orca-belly)" cx="133.6" cy="42.6" r=".5" />
        </>}
      <path d="M137 53.5 Q 143 56.5 149 51.5" stroke="var(--orca)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <ellipse fill="#FF8A73" opacity=".65" cx="136" cy="49.5" rx="3" ry="1.5" />
      {crowned && (
        <g transform="rotate(8 126 31)">
          <path d="M116 31 L117.5 21 L122 26.5 L126 18 L130 26.5 L134.5 21 L136 31 Z" fill="var(--gold)" stroke="var(--gold-edge)" strokeWidth=".9" strokeLinejoin="round" />
          <circle cx="126" cy="18" r="1.6" fill="var(--accent)" />
        </g>
      )}
      {look === 'hobbit' && (
        /* a little bottle of light, held out in front */
        <g className="orca-phial">
          <circle className="orca-phial-glow" cx="153" cy="67" r="15" fill={`url(#${id}-light)`} />
          <path d="M150.6 60.2 h4.8 v2.6 c 2.6 1.2, 3.8 3.4, 3.8 5.8 c 0 3.4, -2.8 5.8, -6.2 5.8 s -6.2 -2.4, -6.2 -5.8 c 0 -2.4, 1.2 -4.6, 3.8 -5.8 Z"
            fill="var(--phial)" stroke="var(--phial-edge)" strokeWidth=".8" strokeLinejoin="round" />
          <rect x="150.2" y="58.4" width="5.6" height="2.4" rx=".8" fill="var(--cork)" />
          <circle cx="151" cy="67" r="1.2" fill="#fff" opacity=".9" />
        </g>
      )}
      {/* flipper, with a small paddle in rhythm with the tail */}
      <g>
        {p.amp > 0 && !reduceMotion() && (
          <animateTransform attributeName="transform" type="rotate" dur={`${p.dur}s`} repeatCount="indefinite"
            values="-6 106 60; 8 106 60; -6 106 60" keyTimes="0; 0.5; 1" calcMode="spline" keySplines="0.45 0 0.55 1; 0.45 0 0.55 1" />
        )}
        <path fill="var(--orca)" d="M113 59 C 114.5 67, 110 76, 100.5 78.5 C 97 79, 96.5 75, 99 71 C 102 66, 104 62, 105 59 Z" />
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

/** A four-point sparkle. */
export function Sparkle({ size = 12, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 10 10" aria-hidden="true">
      <path d="M5 0 C 5.6 3.6, 6.4 4.4, 10 5 C 6.4 5.6, 5.6 6.4, 5 10 C 4.4 6.4, 3.6 5.6, 0 5 C 3.6 4.4, 4.4 3.6, 5 0 Z" fill="var(--gold)" />
    </svg>
  );
}
