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
}

/** The swimming wave: the tail beats up and down, the head nods a little, each bone a beat behind the last. */
export function swim(rig: Rig, time: number, strength = 1, speed = 1) {
  const w = time * Math.PI * 2 * 0.85 * speed;
  const amp = [0.025, 0.04, 0.055, 0.075, 0.1, 0.16];
  BACK.forEach((n, i) => { rig.bones[n].rotation.z += strength * amp[i] * Math.sin(w - i * 0.55); });
  FRONT.forEach((n, i) => { rig.bones[n].rotation.z += strength * 0.012 * Math.sin(w + 0.9 + i * 0.3); });
}

/**
 * Looking back over the shoulder: the body curls into a C towards the viewer, the head turning
 * round towards the tail, the tail curling to meet it. k = 0 (straight) … 1 (fully curled).
 */
export function curl(rig: Rig, k: number, side = -1) {
  const s = side * k;
  rig.bones.root.rotation.y += s * 0.22;
  [0.34, 0.38, 0.3].forEach((v, i) => { rig.bones[FRONT[i]].rotation.y += s * v; });
  [0.18, 0.22, 0.22, 0.2, 0.14, 0.08].forEach((v, i) => { rig.bones[BACK[i]].rotation.y += s * v; });
  // a small lift of the head, like raising the chin to look
  rig.bones.f2.rotation.z += k * 0.06; rig.bones.f3.rotation.z += k * 0.05;
}

/** Arch the whole body (positive = nose and tail up, like a banana; negative = hunched). */
export function arch(rig: Rig, k: number) {
  [0.08, 0.08, 0.06].forEach((v, i) => { rig.bones[FRONT[i]].rotation.z += k * v; });
  BACK.forEach((n, i) => { rig.bones[n].rotation.z += -k * (0.05 + i * 0.015); });
}

export const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 → 1 → 0 over [a, b], easing in and out. */
export const bump = (t: number, a: number, b: number) => {
  const x = clamp01((t - a) / (b - a));
  return Math.sin(x * Math.PI);
};
