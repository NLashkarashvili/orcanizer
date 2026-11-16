import type { Rig } from './model';

/*
 * Motions bend the spine, bone by bone, a little later towards the tail (like a wave travelling
 * down the body). Orcas swim by beating the tail up and down, so the swim wave bends in the
 * vertical plane (rotation about Z); turning and looking back bends sideways (rotation about Y).
 */

const BACK = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'] as const;
const FRONT = ['f1', 'f2', 'f3'] as const;

export function rest(rig: Rig) {
  for (const b of Object.values(rig.bones)) b.rotation.set(0, 0, 0);
  rig.mouth = 0;
}

/** The swimming wave: the tail beats up and down, the head nods a little, each bone a beat behind the last. */
export function swim(rig: Rig, time: number, strength = 1, speed = 1) {
  const w = time * Math.PI * 2 * 0.85 * speed;
  const amp = [0.025, 0.04, 0.055, 0.075, 0.1, 0.16];
  BACK.forEach((n, i) => { rig.bones[n].rotation.z += strength * amp[i] * Math.sin(w - i * 0.55); });
  FRONT.forEach((n, i) => { rig.bones[n].rotation.z += strength * 0.012 * Math.sin(w + 0.9 + i * 0.3); });
  // the fins are soft and follow a beat late: the flukes flex past the tail stock, the flippers
  // paddle gently, and the tall dorsal fin sways a little
  const b = rig.bones;
  b.fluke.rotation.z += strength * 0.32 * Math.sin(w - 6 * 0.55 - 0.9);
  b.flipNear.rotation.z += strength * 0.16 * Math.sin(w + 0.6);
  b.flipFar.rotation.z += strength * 0.16 * Math.sin(w + 0.9);
  b.flipNear.rotation.x -= strength * 0.06 * (1 + Math.sin(w + 1.4));
  b.flipFar.rotation.x += strength * 0.06 * (1 + Math.sin(w + 1.7));
  b.dorsal.rotation.x += strength * 0.035 * Math.sin(w * 0.5 + 0.8);
}

/**
 * Looking back: the body curls into a visible C. The head lifts and arches back over the body
 * towards the tail, the tail curls up to meet it, and the face turns a little towards the viewer.
 * k = 0 (straight) … 1 (fully curled).
 */
export function curl(rig: Rig, k: number, side = -1) {
  rig.bones.root.rotation.z += k * 0.07;
  [0.12, 0.16, 0.13].forEach((v, i) => { rig.bones[FRONT[i]].rotation.z += k * v; });
  [-0.12, -0.15, -0.15, -0.13, -0.09, -0.05].forEach((v, i) => { rig.bones[BACK[i]].rotation.z += k * v; });
  // turn the head round over the shoulder, towards the viewer and the tail, so both eyes show
  [0.3, 0.42, 0.36].forEach((v, i) => { rig.bones[FRONT[i]].rotation.y += side * k * v; });
  rig.bones.root.rotation.x += side * k * 0.15;
  // the flukes curl with the tail, the near flipper lifts a little, the dorsal fin leans into the turn
  rig.bones.fluke.rotation.z -= k * 0.22;
  rig.bones.flipNear.rotation.x -= k * 0.25;
  rig.bones.dorsal.rotation.x -= side * k * 0.08;
}

/**
 * A happy laugh, face turned to us: the mouth opens in little "ha-ha-ha" pulses, the head tips up and bobs with
 * each one, the eyes squint, and the tail gives a happy wiggle. k = 0 (not laughing) … 1.
 */
export function laugh(rig: Rig, time: number, k: number) {
  if (k <= 0) return;
  const b = rig.bones;
  const ha = Math.sin(time * Math.PI * 3) ** 2;        // smooth "ha-ha-ha", three a second
  rig.mouth = k * (0.6 + 0.4 * ha);
  // the head tips back with laughter and bobs with each "ha"; the body gives a little shake
  [0.06, 0.1, 0.09].forEach((v, i) => { b[FRONT[i]].rotation.z += k * (v + 0.06 * ha); });
  b.root.rotation.z += k * 0.03 * ha;
  // the head turns round to laugh at us
  [-0.18, -0.26, -0.22].forEach((v, i) => { b[FRONT[i]].rotation.y += k * v; });
  // the flippers flap happily (a beat apart), and the flukes flick
  b.flipNear.rotation.x -= k * (0.25 + 0.45 * Math.sin(time * Math.PI * 6) ** 2);
  b.flipFar.rotation.x += k * (0.25 + 0.45 * Math.sin(time * Math.PI * 6 + 0.6) ** 2);
  b.flipNear.rotation.z += k * 0.2; b.flipFar.rotation.z += k * 0.2;
  b.fluke.rotation.z += k * 0.25 * Math.sin(time * Math.PI * 3 - 1);
  BACK.forEach((n, i) => { b[n].rotation.z += k * 0.03 * (i + 1) / 6 * Math.sin(time * Math.PI * 3 - i * 0.5); });
}

/** Arch the whole body (positive = nose and tail up, like a banana; negative = hunched). */
export function arch(rig: Rig, k: number) {
  [0.08, 0.08, 0.06].forEach((v, i) => { rig.bones[FRONT[i]].rotation.z += k * v; });
  BACK.forEach((n, i) => { rig.bones[n].rotation.z += -k * (0.05 + i * 0.015); });
  // flukes follow the curve, flippers tuck in to the body
  rig.bones.fluke.rotation.z -= k * 0.25;
  rig.bones.flipNear.rotation.x += k * 0.2; rig.bones.flipFar.rotation.x -= k * 0.2;
  rig.bones.flipNear.rotation.z -= k * 0.3; rig.bones.flipFar.rotation.z -= k * 0.3;
}

export const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 → 1 → 0 over [a, b], easing in and out. */
export const bump = (t: number, a: number, b: number) => {
  const x = clamp01((t - a) / (b - a));
  return Math.sin(x * Math.PI);
};
