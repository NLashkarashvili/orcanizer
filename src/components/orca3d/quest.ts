import type { Script } from './Orca3D';
import { arch, bump, clamp01, curl, ease, laugh, swim } from './motion';

/*
 * Orca's part in the quest scene, in 3D, on the same clock as the scene's CSS (seconds since it opened):
 *   0–1.2   swims up to the golden ring        1.2–2.1  the ring's eye pulls; Orca wriggles and fights it
 *   2.1–2.4 pulled into the ring, gone         3.15     pops back out of it, tail first at the ring
 *   3.55–4.4 looks back over its shoulder      4.15–5  a wave down its body flicks the ring away with its tail (it flies at 4.9)
 *   5.95    the volcano erupts; Orca leaps with a barrel roll and splashes down at 7.65
 *   8.4–10.6 laughs, facing us; then floats along happily
 */

/** Scene pixels (the 280×180 quest box, y down) → world units, for the canvas laid over it. */
export const QUEST_CANVAS = { width: 280, height: 300, top: -120, view: 10.4 };
const S = QUEST_CANVAS.width / QUEST_CANVAS.view;                       // pixels per world unit
const CX = QUEST_CANVAS.width / 2, CY = QUEST_CANVAS.top + QUEST_CANVAS.height / 2;
const wx = (px: number) => (px - CX) / S;
// (the camera looks down a little, so the scene is drawn slightly lower than a flat mapping says)
const wy = (py: number) => (CY - py - 20) / S;

const RING = { x: 30, y: 128 };          // the ring's centre, in scene pixels
const HALF = 2;                           // half Orca's length, in world units
const REST_Y = wy(130);
const HOME = wx(78);                      // where Orca floats once out of the ring (its middle)
const outBack = (x: number) => { const c = 1.6; x -= 1; return 1 + (c + 1) * x * x * x + c * x * x; };

export function questScript(start: number, clock: () => number = () => performance.now()): Script {
  return (rig, _t, body) => {
    const t = (clock() - start) / 1000;
    body.visible = true;
    const nose = wx(RING.x) - HALF;        // Orca's middle when its nose is at the ring
    const ringX = wx(RING.x), ringY = wy(RING.y);

    if (t < 2.1) {
      // swim up to the ring, then wriggle and fight its pull
      const k = ease(clamp01(t / 1.2));
      const fight = clamp01((t - 1.2) / 0.9);
      const wob = fight > 0 && fight < 1 ? Math.sin(fight * Math.PI * 5) * (1 - fight * 0.5) : 0;
      swim(rig, t, 1, 1 + fight * 1.6);
      curl(rig, 0.35 * Math.abs(wob), wob > 0 ? -1 : 1);
      body.position.set(nose - 7 * (1 - k) - 0.25 * Math.abs(wob), REST_Y, 0);
      body.rotation.z = -0.16 * wob;
      body.rotation.y = 0.25 * wob;
      return;
    }
    if (t < 2.4) {
      // pulled in, nose first, shrinking into the ring with a twist
      const k = ease((t - 2.1) / 0.3), sc = 1 - 0.96 * k;
      swim(rig, t, 1, 2.5);
      body.scale.setScalar(sc);
      body.position.set(ringX - HALF * sc, ringY + (REST_Y - ringY) * (1 - k), 0);
      body.rotation.x = -k * 1.2;
      return;
    }
    if (t < 3.15) { body.visible = false; return; }
    if (t < 3.55) {
      // pops back out of the ring, tail first at it
      const k = outBack(clamp01((t - 3.15) / 0.4)), sc = 0.04 + 0.96 * k;
      swim(rig, t, 1, 1.5);
      body.scale.setScalar(sc);
      body.position.set(ringX + HALF * sc + (HOME - ringX - HALF) * clamp01(k), ringY + (REST_Y - ringY) * clamp01(k), 0);
      body.rotation.x = (1 - clamp01(k)) * 1.4;
      return;
    }

    body.position.set(HOME, REST_Y, 0);
    // looks back at the ring over its shoulder, then turns back and flicks it away with its tail
    const look = ease((t - 3.6) / 0.45) * (1 - ease((t - 4.15) / 0.45));
    const flick = bump(t, 4.25, 5.25);
    // the leap: a crouch, up with a barrel roll, and down with a splash at 7.65
    const leap = (t - 6.1) / 1.55;
    // a laugh at us once it has landed
    const joy = ease((t - 8.4) / 0.4) * (1 - ease((t - 10.4) / 0.4));
    const calm = t > 10.8 ? 0.6 : 1;
    swim(rig, t, (1 - 0.7 * look - 0.6 * joy - 0.8 * flick) * calm, calm < 1 ? 0.7 : 1);
    curl(rig, look);
    // the tail flick: a wave that rolls down the body to the flukes, each part a beat after the last,
    // winding down first, sweeping up under the ring (it flies at 4.9), and settling, with no snap
    const wave = (x: number) => (x <= 0 || x >= 1 ? 0 : -Math.sin(x * Math.PI * 2) * Math.sin(x * Math.PI));
    (['b1', 'b2', 'b3', 'b4', 'b5', 'b6'] as const).forEach((n, i) => {
      rig.bones[n].rotation.z -= (0.05 + 0.045 * i) * wave((t - 4.3 - i * 0.045) / 0.75);
    });
    rig.bones.fluke.rotation.z -= 0.55 * wave((t - 4.3 - 6 * 0.045 - 0.05) / 0.75);
    // the body rocks gently against the swing
    rig.bones.root.rotation.z += 0.06 * wave((t - 4.25) / 0.75);
    laugh(rig, t, joy);
    body.rotation.y -= 0.45 * joy;
    // a crouch before the jump
    const crouch = bump(t, 5.95, 6.15);
    arch(rig, -0.4 * crouch);
    body.position.y -= 0.2 * crouch;
    if (leap > 0 && leap < 1) {
      const h = 4 * leap * (1 - leap);
      body.position.set(HOME + 0.6 * (leap - 0.5), REST_Y + h * 2.7, 0);
      body.rotation.z = Math.atan2(2.7 * 4 * (1 - 2 * leap), 1.2) * 0.7;
      body.rotation.x = ease((leap - 0.2) / 0.55) * Math.PI * 2;
      arch(rig, 0.6 * bump(leap, 0, 1));
    }
    // bobbing back up after the splash
    const bob = t > 7.65 && t < 8.6 ? Math.sin((t - 7.65) / 0.95 * Math.PI * 2) * (1 - (t - 7.65) / 0.95) : 0;
    body.position.y += 0.18 * bob;
  };
}
