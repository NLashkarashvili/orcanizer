import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
 * Orca as a small 3D creature: one smooth skin around a bendable spine, so every motion
 * (swimming, looking back, leaping) bends the whole body like muscle. Fins are part of the
 * same skin, and the face (eyes, shine, cheeks, smile) is painted onto it, so nothing slides
 * out of place when the body bends. Everything is built in code (no model files to download).
 *
 * The body lies along +X (nose at +X), up is +Y, and the camera looks from +Z at Orca's left side.
 */

export const LENGTH = 4;

/** Body radius from tail (t = 0) to nose (t = 1). */
const PROFILE: [number, number][] = [
  [0, 0.07], [0.08, 0.12], [0.2, 0.24], [0.35, 0.42], [0.5, 0.57], [0.62, 0.62], [0.74, 0.61],
  [0.84, 0.55], [0.91, 0.45], [0.955, 0.33], [1, 0],
];
/** A smooth curve through the profile (no flat spots between points), with a round dome at the nose. */
export function radius(t: number) {
  const P = PROFILE, n = P.length;
  if (t >= P[n - 2][0]) {
    // a round dome, plus a gentle term that matches the slope where it joins, so there is no crease
    const [t0, r0] = P[n - 2], h = 1 - t0, s = (t - t0) / h;
    const m = (P[n - 2][1] - P[n - 3][1]) / (P[n - 2][0] - P[n - 3][0]);
    return r0 * Math.sqrt(Math.max(0, 1 - s * s)) + m * h * s * (1 - s) ** 2;
  }
  let i = 1;
  while (t > P[i][0]) i++;
  const [t0, r0] = P[i - 1], [t1, r1] = P[i];
  const slope = (k: number) => (k <= 0 ? (P[1][1] - P[0][1]) / (P[1][0] - P[0][0])
    : (P[k + 1][1] - P[k - 1][1]) / (P[k + 1][0] - P[k - 1][0]));
  const h = t1 - t0, s = (t - t0) / h;
  const m0 = slope(i - 1) * h, m1 = slope(i) * h;
  return (2 * s ** 3 - 3 * s ** 2 + 1) * r0 + (s ** 3 - 2 * s ** 2 + s) * m0 + (-2 * s ** 3 + 3 * s ** 2) * r1 + (s ** 3 - s ** 2) * m1;
}
const xAt = (t: number) => t * LENGTH - LENGTH / 2;
const tAt = (x: number) => Math.min(1, Math.max(0, (x + LENGTH / 2) / LENGTH));
/** Cross-section: a slightly flattened belly, a little narrower than tall. */
const ringPoint = (t: number, a: number) => {
  const r = radius(t), up = Math.sin(a);
  return [r * up * (up < 0 ? 0.86 : 1), r * 0.82 * Math.cos(a)] as const;
};

/** The spine: where each bone sits along the body, from the middle out to the nose, and out to the flukes. */
export const SPINE = {
  root: 0.6, f1: 0.71, f2: 0.82, f3: 0.92,
  b1: 0.5, b2: 0.4, b3: 0.3, b4: 0.2, b5: 0.11, b6: 0.04,
} as const;
export type BoneName = keyof typeof SPINE;
export const FRONT: BoneName[] = ['root', 'f1', 'f2', 'f3'];
export const BACK: BoneName[] = ['root', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'];

export interface Palette { dark: string; light: string; saddle: string; blush: string }

export interface Rig {
  group: THREE.Group;
  bones: Record<BoneName, THREE.Bone>;
  /** How far Orca's mouth is open, 0 (its usual closed smile) … 1 (laughing). Applied by `update`. */
  mouth: number;
  /** Bring the face up to date with `mouth` (call once per frame, after the motion). */
  update(): void;
  dispose(): void;
}

/**
 * Smooth skinning: each point follows the bones near it, weighted by distance (a soft bell curve),
 * so the body curves evenly instead of creasing at the joints. A bone moves the stretch of body
 * between it and the next bone outward, so that is where it "lives".
 */
function skinFor(t: number, index: Record<BoneName, number>) {
  const homes: [number, number][] = [];   // [bone index, centre of the stretch it moves]
  for (const chain of [FRONT, BACK]) chain.forEach((n, i) => {
    if (n === 'root' && chain === BACK) return;   // the root is counted once, around the middle
    const here = SPINE[n], out = i < chain.length - 1 ? SPINE[chain[i + 1]] : (chain === FRONT ? 1 : 0);
    homes.push([index[n], n === 'root' ? SPINE.root : (here + out) / 2]);
  });
  const SIGMA = 0.055;
  const w = homes.map(([b, c]) => [b, Math.exp(-(((t - c) / SIGMA) ** 2))] as [number, number]).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const total = w.reduce((s, [, v]) => s + v, 0) || 1;
  return { i: w.map(([b]) => b), w: w.map(([, v]) => v / total) };
}

const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Where the face sits: t along the body, and the angle around it (0 = side, π/2 = back). */
const EYE = { t: 0.912, a: 0.2 }, CHEEK = { t: 0.905, a: -0.12 };
type Colours = Record<'dark' | 'light' | 'saddle' | 'blush', THREE.Color>;
const MOUTH = new THREE.Color('#C98892'), TONGUE = new THREE.Color('#F4AEB6'), TOOTH = new THREE.Color('#FFFDF7');

/**
 * The skin: markings and face as soft-edged shapes, by position on the body (t along, a around).
 * Face distances are measured in body units, so round things stay round.
 */
function skinColour(t: number, a: number, c: Colours, out: THREE.Color, mouth = 0) {
  const up = Math.sin(a), side = Math.cos(a), r = radius(t) || 0.001;
  const inT = (t0: number, t1: number, w = 0.02) => smooth(t0 - w, t0 + w, t) * (1 - smooth(t1 - w, t1 + w, t));
  const belly = inT(0.5, 0.99) * smooth(-0.05, 0.05, -0.36 - up + (t > 0.88 ? (t - 0.88) * 1.2 : 0));
  const flank = inT(0.23, 0.53) * smooth(-0.05, 0.05, Math.min(0.2 - 2.4 * Math.abs(t - 0.4) - up, -0.02 + (0.53 - t) * 1.3 - up));
  // the white eye patch sits above and just behind the eye
  const patch = smooth(0.3, 0.45, Math.abs(side)) * smooth(-0.15, 0.15, 1 - ((t - 0.832) / 0.058) ** 2 - ((up - 0.44) / 0.2) ** 2);
  const saddle = inT(0.4, 0.53, 0.03) * smooth(0.72, 0.85, up);
  out.copy(c.dark).lerp(c.saddle, saddle * 0.8).lerp(c.light, Math.max(belly, flank, patch));

  // the face, the same on both sides (the right side is mirrored onto the left)
  const fa = side >= 0 ? a : Math.PI - a;
  const d = (p: { t: number; a: number }) => [(t - p.t) * LENGTH, (fa - p.a) * r * 0.9] as const;
  const [cx, cy] = d(CHEEK);
  out.lerp(c.blush, 0.5 * (1 - smooth(0.55, 1, Math.hypot(cx / 0.075, cy / 0.042))));
  // The mouth. Its upper lip is always Orca's smile line: it runs back from the snout and curls up
  // at the corner, with a little dimple. When Orca laughs (mouth > 0), the jaw opens like a real
  // orca's, hinged at the corner and widest at the snout: soft pink inside, a tongue, and rows of
  // small white teeth. Closing simply brings the jaw back onto the smile line.
  // It is measured by height on the head, so near the nose it can't climb over the snout, and the
  // two sides join up into one grin seen from the front.
  const st = (t - 0.912) / 0.078;   // 0 = the corner (the hinge), 1 = near the tip of the snout
  if (st > 0 && (st < 1 || mouth > 0)) {
    const sc = Math.min(st, 1), rr = radius(0.912 + 0.078 * sc) * 0.9;
    const lift = 0.085 * (1 - sc) ** 3 - 0.03 * Math.sin(Math.PI * sc);
    const smile = rr / 0.9 * Math.sin(-0.66 + lift / rr);                // the smile line's height
    const h = up * r, front = 1 - Math.abs(side);                         // height here; 1 = facing forward
    const gape = mouth * 0.26 * Math.min(st, 1.12) ** 0.7 * (1 - 0.35 * smooth(0.9, 1.12, st));   // how wide open
    // the snout lifts a little (but never over the nose) and the jaw drops, deepest at the front
    const upper = Math.min(smile + 0.5 * gape, -0.05), lower = smile - (0.5 + 0.35 * front) * gape;
    const below = upper - h, above = h - lower;                           // depth into the mouth from each lip
    if (gape > 0.003 && below > 0 && above > 0) {
      out.copy(MOUTH).lerp(TONGUE, smooth(-0.004, 0.004, (upper - lower) * 0.4 - above) * smooth(0.3, 0.6, st));
      // interlocking cone teeth along both jaws (only where the mouth is open enough to show them)
      const along = (t - 0.912) * LENGTH / 0.042, tooth = Math.min(0.026, gape * 0.25);
      const cone = (phase: number) => 1 - Math.abs((phase - Math.floor(phase)) - 0.5) * 2;   // 0 … 1 … 0
      const top = smooth(-0.003, 0.003, tooth * cone(along) - below);
      const bottom = smooth(-0.003, 0.003, tooth * cone(along + 0.5) - above);
      out.lerp(TOOTH, Math.max(top, bottom) * smooth(0.12, 0.25, st) * (1 - smooth(0.95, 1.05, st)));
    }
    // the lips: a fine dark line, slightly thicker in the middle (once open, a line on each jaw)
    const thick = (0.008 + 0.01 * Math.sin(Math.PI * Math.min(1, st * 1.5))) * 0.8;
    const fade = st < 1 ? 1 : 1 - smooth(1, 1.12, st);
    out.lerp(c.dark, fade * (1 - smooth(thick * 0.55, thick, Math.min(Math.abs(below), Math.abs(above)))));
  }
  const [dx, dy] = d({ t: 0.912, a: -0.66 + 0.085 / (radius(0.912) * 0.9) });
  out.lerp(c.dark, 1 - smooth(0.4, 1, Math.hypot(dx / 0.014, dy / 0.014)));
  // the eye sits on the dark skin just in front of and below the white patch (as on a real orca):
  // a small white eye, a dark pupil looking forward, and a tiny shine (like Orca's 2D drawing)
  // (when laughing, the cheeks push up from below and the eye squints into a happy crescent)
  const [ex, ey] = d(EYE);
  const cheekLine = -0.068 + mouth * (0.1 - 0.05 * (ex / 0.062) ** 2);   // rises highest in the middle: ^
  const lid = mouth ? smooth(-0.004, 0.004, cheekLine - ey) : 0;
  out.lerp(c.light, (1 - smooth(0.85, 1, Math.hypot(ex / 0.062, ey / 0.068))) * (1 - lid));
  out.lerp(c.dark, (1 - smooth(0.8, 1, Math.hypot((ex - 0.012) / 0.042, (ey - 0.003) / 0.048))) * (1 - lid));
  out.lerp(c.light, (1 - smooth(0.45, 1, Math.hypot((ex - 0.024) / 0.014, (ey - 0.02) / 0.014))) * (1 - lid));
  return out;
}

const W = 1536, H = 768;
/** The face strip: the columns from here to the nose are the only ones that change with the mouth. */
const FACE_X = Math.floor(0.88 * (W - 1));

/** Paint columns x0…W of the skin with the mouth open this far. */
function paint(img: ImageData, x0: number, colors: Colours, mouth: number) {
  const c = new THREE.Color(), w = img.width;
  for (let y = 0; y < H; y++) {
    const a = -Math.PI / 2 + (y / H) * Math.PI * 2;   // the seam runs along the belly, out of sight
    for (let x = x0; x < W; x++) {
      skinColour(x / (W - 1), a, colors, c, mouth);
      const i = (y * w + x - (W - w)) * 4;
      img.data[i] = c.r * 255; img.data[i + 1] = c.g * 255; img.data[i + 2] = c.b * 255; img.data[i + 3] = 255;
    }
  }
}

/**
 * The skin, painted into a texture that wraps round the body, so every edge is a smooth curve.
 * `setMouth` repaints just the face (from a few pre-painted steps, kept once made) when Orca laughs.
 */
function skinTexture(colors: Colours) {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  paint(img, 0, colors, 0);
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const STEPS = 10, faces: (ImageData | undefined)[] = [];
  const face = (k: number) => {
    if (!faces[k]) { const f = new ImageData(W - FACE_X, H); paint(f, FACE_X, colors, k / STEPS); faces[k] = f; }
    return faces[k]!;
  };
  let shown = 0, timer = 0;
  // paint the laughing faces ahead of time, one per idle moment, so the first laugh doesn't stutter
  const warm = (k: number) => { if (k <= STEPS) timer = window.setTimeout(() => { face(k); warm(k + 1); }, 60); };
  warm(1);
  return {
    tex,
    setMouth(open: number) {
      const k = Math.round(Math.min(1, Math.max(0, open)) * STEPS);
      if (k === shown) return;
      shown = k;
      ctx.putImageData(face(k), FACE_X, 0);
      tex.needsUpdate = true;
    },
    dispose() { clearTimeout(timer); tex.dispose(); },
  };
}

/** A plain dark spot on the skin, for the fins (on the back, behind the head). */
const DARK_UV = [0.7, 0.5] as const;

/** Give a fin the same skinning as the body around it, so it moves with the skin. */
function skinned(geo: THREE.BufferGeometry, index: Record<BoneName, number>) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count, si: number[] = [], sw: number[] = [], uv: number[] = [];
  for (let k = 0; k < n; k++) {
    const { i, w } = skinFor(tAt(g.attributes.position.getX(k)), index);
    while (i.length < 4) { i.push(0); w.push(0); }
    si.push(...i); sw.push(...w); uv.push(...DARK_UV);
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export function buildOrca(palette: Palette): Rig {
  // painted in sRGB (what the CSS colours are); the texture is marked sRGB so it shows true
  const srgb = (s: string) => new THREE.Color(s).convertLinearToSRGB();
  const skin = skinTexture({ dark: srgb(palette.dark), light: srgb(palette.light), saddle: srgb(palette.saddle), blush: srgb(palette.blush) });
  const material = new THREE.MeshStandardMaterial({ map: skin.tex, roughness: 0.62, metalness: 0 });

  // --- bones: a chain from the middle to the nose, and from the middle to the flukes ---
  const bones = {} as Record<BoneName, THREE.Bone>;
  const names = Object.keys(SPINE) as BoneName[];
  names.forEach(n => { bones[n] = new THREE.Bone(); bones[n].name = n; });
  const link = (chain: BoneName[]) => chain.forEach((n, i) => {
    if (i === 0) { bones[n].position.set(xAt(SPINE[n]), 0, 0); return; }
    bones[n].position.set(xAt(SPINE[n]) - xAt(SPINE[chain[i - 1]]), 0, 0);
    bones[chain[i - 1]].add(bones[n]);
  });
  link(FRONT); link(BACK);
  const index = Object.fromEntries(names.map((n, i) => [n, i])) as Record<BoneName, number>;

  // --- body: rings of points around the spine ---
  const RINGS = 160, AROUND = 64;
  const pos: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  for (let i = 0; i <= RINGS; i++) {
    const t = i / RINGS, x = xAt(t);
    const s = skinFor(t, index);
    while (s.i.length < 4) { s.i.push(0); s.w.push(0); }
    for (let j = 0; j <= AROUND; j++) {
      const a = -Math.PI / 2 + (j / AROUND) * Math.PI * 2;
      const [y, z] = ringPoint(t, a);
      pos.push(x, y, z); uv.push(t, j / AROUND);
      si.push(...s.i); sw.push(...s.w);
    }
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < AROUND; j++) {
    const a = i * (AROUND + 1) + j, b = a + AROUND + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const bodyIndexed = new THREE.BufferGeometry();
  bodyIndexed.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bodyIndexed.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  bodyIndexed.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  bodyIndexed.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  bodyIndexed.setIndex(idx);
  bodyIndexed.computeVertexNormals();
  const body = bodyIndexed.toNonIndexed();

  const extrude = (shape: THREE.Shape, depth: number) =>
    new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.45, bevelSize: 0.03, bevelSegments: 3, curveSegments: 16 });

  // --- dorsal fin: tall, swept back, sunk a little into the back so it grows out of it ---
  const fin = new THREE.Shape();
  fin.moveTo(0.42, -0.12); fin.bezierCurveTo(0.3, 0.3, 0.12, 0.62, -0.02, 0.8);
  fin.bezierCurveTo(0.06, 0.82, -0.02, 0.3, -0.32, -0.12); fin.lineTo(0.42, -0.12);
  const finGeo = extrude(fin, 0.07);
  finGeo.translate(xAt(0.52), radius(0.52) * 0.92, -0.035);

  // --- flippers: big paddles under the chest, rooted in the body ---
  const flip = new THREE.Shape();
  flip.moveTo(0.06, 0.06); flip.bezierCurveTo(0.14, -0.05, 0.1, -0.42, -0.08, -0.56);
  flip.bezierCurveTo(-0.22, -0.62, -0.26, -0.4, -0.16, -0.18); flip.lineTo(0.06, 0.06);
  const flippers = [1, -1].map(side => {
    const g = extrude(flip, 0.045);
    g.rotateX(side * 0.55);
    g.translate(xAt(0.71), -radius(0.71) * 0.5, side * radius(0.71) * 0.62);
    return g;
  });

  // --- flukes: wide and horizontal, with a notch in the middle, joined to the tail stock ---
  const fl = new THREE.Shape();
  fl.moveTo(0.14, 0); fl.bezierCurveTo(-0.05, 0.25, -0.3, 0.5, -0.5, 0.62);
  fl.bezierCurveTo(-0.38, 0.4, -0.32, 0.15, -0.26, 0); fl.bezierCurveTo(-0.32, -0.15, -0.38, -0.4, -0.5, -0.62);
  fl.bezierCurveTo(-0.3, -0.5, -0.05, -0.25, 0.14, 0);
  const flukes = extrude(fl, 0.05);
  flukes.rotateX(Math.PI / 2); flukes.scale(1.25, 1, 1.25);
  flukes.translate(xAt(0.035), 0.025, 0);

  // body and fins as one skin, one material
  const keep = ['position', 'uv', 'skinIndex', 'skinWeight', 'normal'];
  const parts = [body, ...[finGeo, ...flippers, flukes].map(g => skinned(g, index))];
  parts.forEach(p => { for (const name of Object.keys(p.attributes)) if (!keep.includes(name)) p.deleteAttribute(name); });
  const merged = mergeGeometries(parts)!;

  const mesh = new THREE.SkinnedMesh(merged, material);
  mesh.add(bones.root);
  mesh.bind(new THREE.Skeleton(names.map(n => bones[n])));
  mesh.frustumCulled = false;

  const group = new THREE.Group();
  group.add(mesh);
  const rig: Rig = {
    group, bones, mouth: 0,
    update() { skin.setMouth(rig.mouth); },
    dispose() { merged.dispose(); bodyIndexed.dispose(); parts.forEach(g => g.dispose()); material.dispose(); skin.dispose(); },
  };
  return rig;
}
