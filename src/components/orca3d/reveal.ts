import type { Script } from './Orca3D';
import { bump, clamp01, ease, laugh, swim } from './motion';

/*
 * The end-of-week reveal: Orca spyhops (rises straight up out of the water, as real orcas do to look
 * around), with a silver star balanced on its nose. It wiggles happily, laughs, and the star sends a
 * stream of light onto the week's numbers (drawn by the page, from where the star is). Then it floats,
 * bobbing, the star turning slowly.
 *   0–0.9 rise (with a little overshoot)   0.9–2.1 a happy wiggle and a laugh   then a gentle bob
 */

/** The canvas over the reveal box (220×150): taller, with its bottom edge at the waterline. */
export const REVEAL_CANVAS = { width: 220, height: 220, top: -84, view: 5 };

/** Like `ease`, but it also starts and stops without a jolt. */
const soft = (x: number) => { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); };

/** Happy without opening its mouth: the flippers flap and the face turns a little to us. (Nose up, an open mouth
 *  curves down and looks like a frown; the closed smile always reads as a smile.) */
function flap(rig: Parameters<Script>[0], t: number, k: number) {
  const b = rig.bones, beat = (lag: number) => 0.15 + 0.5 * Math.sin(t * Math.PI * 1.6 + lag) ** 2;
  b.flipNear.rotation.x -= k * beat(0); b.flipFar.rotation.x += k * beat(0.3);
  (['f1', 'f2', 'f3'] as const).forEach(n => { b[n].rotation.y -= k * 0.08; });
}

const outBack = (x: number) => { const c = 1.4; x -= 1; return 1 + (c + 1) * x * x * x + c * x * x; };

/** `again`: instead of the celebration's one quick laugh, a slow happy wiggle every so many seconds, smile closed.
 *  `lean`: tip Orca forward (radians), so its face shows more than its chin. */
export function revealScript(start: number, clock: () => number = () => performance.now(), again = Infinity, lean = 0): Script {
  return (rig, _t, body) => {
    const t = (clock() - start) / 1000;
    const calm = again !== Infinity;
    const s = t < 0.9 ? t : 0.9 + ((t - 0.9) % again);   // where we are in the happy part
    const rise = outBack(clamp01(t / 0.9));
    // calm: a second to drift into the wiggle, a moment of it, and over a second to settle again
    const joy = calm ? soft((s - 1.3) / 1) * (1 - soft((s - 3) / 1.3)) : ease((s - 0.95) / 0.3) * (1 - ease((s - 1.9) / 0.3));
    const dance = calm ? joy : bump(s, 0.9, 2.1);
    const wave = Math.sin((s - 0.9) * Math.PI * (calm ? 1.5 : 2.5));
    // upright, nose to the sky, leaning a little towards us so the face shows
    body.rotation.z = Math.PI / 2 - 0.22 - lean + (calm ? 0.08 : 0.16) * wave * dance + 0.04 * Math.sin(t * 1.7);
    body.rotation.y = -0.55;
    // rises from under the water; then bobs
    body.position.set(0.15, -5 + 2.95 * rise + 0.12 * Math.sin(t * 2.2) * clamp01(t - 1.5) + 0.18 * dance * (calm ? wave * wave : Math.abs(wave)), 0);
    // treading water: the tail sculls below, the flippers paddle
    swim(rig, t, 0.6 + 0.4 * dance, 1.2);
    if (calm) flap(rig, t, joy); else laugh(rig, t, joy);
    // the star sways a touch the other way to the head, and turns slowly (and twirls once at the start)
    if (rig.star) {
      rig.star.rotation.z = -body.rotation.z + Math.PI / 2 + 0.2 + 0.07 * Math.sin(t * 1.3);
      rig.star.rotation.y = ease(clamp01((t - 0.5) / 0.7)) * Math.PI * 2 + 0.3 * Math.sin(t * 0.8);
      // it floats just above the nose, and its light twinkles (brightest as it sends the light, at 1.15 s)
      rig.star.position.y = 0.05 + 0.04 * Math.sin(t * 2.6);
      const halo = rig.star.userData.halo as { scale: { setScalar(s: number): void } } | undefined;
      halo?.scale.setScalar(0.85 + 0.12 * Math.sin(t * 5.3) * Math.sin(t * 2.1) + 0.6 * bump(s, 1.0, 1.6));
    }
  };
}
