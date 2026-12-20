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
    return r0 * Math.max(0, 1 - s * s) ** 0.62 + m * h * s * (1 - s) ** 2;
  }
  let i = 1;
  while (t > P[i][0]) i++;
  const [t0, r0] = P[i - 1], [t1, r1] = P[i];
  // where the curve meets the nose dome, it takes the dome's own slope, so the two join without a crease
  const slope = (k: number) => (k <= 0 ? (P[1][1] - P[0][1]) / (P[1][0] - P[0][0])
    : k >= n - 2 ? (P[k][1] - P[k - 1][1]) / (P[k][0] - P[k - 1][0])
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
/** Small joints of their own in the fins, so they bend and trail behind the body (not rigid). */
export type FinBone = 'flipNear' | 'flipFar' | 'fluke' | 'dorsal';
export const FRONT: BoneName[] = ['root', 'f1', 'f2', 'f3'];
export const BACK: BoneName[] = ['root', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'];

export interface Palette { dark: string; light: string; saddle: string; blush: string }

export interface Rig {
  group: THREE.Group;
  bones: Record<BoneName | FinBone, THREE.Bone>;
  /** How far Orca's mouth is open, 0 (its usual closed smile) … 1 (laughing). Applied by `update`. */
  mouth: number;
  /** Bring the face up to date with `mouth` (call once per frame, after the motion). */
  update(): void;
  /** The silver star floating just above Orca's nose, if it has one (a motion may turn or twinkle it). */
  star?: THREE.Object3D;
  dispose(): void;
}

/** The silver star: a fine starburst like a jewel of starlight (four long rays, four shorter ones, and tiny
 * ones between), a glowing white gem at its heart, and a soft halo that twinkles (`userData.halo`). */
function silverStar() {
  const shape = new THREE.Shape();
  const N = 32, R = 0.36, valley = 0.058;
  for (let i = 0; i <= N; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / N;
    const ray = i % 2 === 0 ? [1, 0.36, 0.6, 0.36][(i / 2) % 4] : 0;
    const r = ray ? R * ray : valley;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.01, bevelSegments: 2 });
  geo.center();
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F2F6FC').convertLinearToSRGB(), metalness: 0.7, roughness: 0.2,
    emissive: new THREE.Color('#DCE8FF').convertLinearToSRGB(), emissiveIntensity: 0.7,
  });
  const star = new THREE.Mesh(geo, material);
  // the gem at its heart
  const gemGeo = new THREE.IcosahedronGeometry(0.055, 1);
  const gemMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f8ff, emissiveIntensity: 1.4, roughness: 0.1 });
  const gem = new THREE.Mesh(gemGeo, gemMat);
  gem.position.z = 0.03;
  star.add(gem);
  // a soft halo of light round it, always facing us
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)'); grad.addColorStop(0.18, 'rgba(225,236,255,0.6)');
  grad.addColorStop(0.5, 'rgba(190,214,255,0.18)'); grad.addColorStop(1, 'rgba(190,214,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const haloTex = new THREE.CanvasTexture(c);
  const haloMat = new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.setScalar(0.95);
  star.add(halo);
  star.userData.halo = halo;
  star.add(new THREE.PointLight(0xdfeaff, 1.2, 2.2));
  return { star, dispose() { geo.dispose(); material.dispose(); gemGeo.dispose(); gemMat.dispose(); haloTex.dispose(); haloMat.dispose(); } };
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

/**
 * The skin: markings and face as soft-edged shapes, by position on the body (t along, a around).
 * Face distances are measured in body units, so round things stay round.
 */
function skinColour(t: number, a: number, c: Colours, out: THREE.Color, mouth = 0) {
  const up = Math.sin(a), side = Math.cos(a), r = radius(t) || 0.001;
  const inT = (t0: number, t1: number, w = 0.02) => smooth(t0 - w, t0 + w, t) * (1 - smooth(t1 - w, t1 + w, t));
  // the white belly; on the head it becomes the white lower jaw, its edge running along the mouth line
  // (the upper jaw stays dark, as on a real orca)
  const bellyBody = smooth(-0.05, 0.05, -0.36 - up);
  // (a thin white lip shows above the closed smile; when Orca laughs, the dark upper jaw comes down to the mouth)
  const jawEdge = -0.12 + 0.06 * (1 - smooth(0.875, 0.92, t)) - 0.065 * Math.min(1, mouth * 3);
  const jaw = smooth(-0.012, 0.012, jawEdge - up * r * (up < 0 ? 0.86 : 1));
  const belly = inT(0.5, 1.2) * (bellyBody + (jaw - bellyBody) * smooth(0.84, 0.9, t));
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
  // (the mouth has its own little piece of skin: see `mouthPatch`)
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
const FACE_X = Math.floor(0.83 * (W - 1));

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

  const STEPS = 12, faces: (ImageData | undefined)[] = [];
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

/**
 * Give a fin the same skinning as the body around it, so it moves with the skin; and, further out
 * from where it grows, more and more to its own joint, so it can bend and trail on its own.
 */
function skinned(geo: THREE.BufferGeometry, index: Record<BoneName, number>, own: number, reach: (p: THREE.Vector3) => number) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count, si: number[] = [], sw: number[] = [], uv: number[] = [];
  const p = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    p.fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, k);
    const body = skinFor(tAt(p.x), index), f = reach(p);
    const i = [...body.i.slice(0, 3), own], w = [...body.w.slice(0, 3)];
    const sum = w.reduce((a, b) => a + b, 0) || 1;
    for (let j = 0; j < w.length; j++) w[j] = w[j] / sum * (1 - f);
    w.push(f);
    while (i.length < 4) { i.push(0); w.push(0); }
    si.push(...i); sw.push(...w); uv.push(...DARK_UV);
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}


/*
 * The mouth has its own small piece of skin, laid exactly over the front of the snout and bending
 * with it. The body's skin pinches to a point at the nose tip, so a mouth painted there would be
 * squeezed and jagged; this patch is mapped round the snout instead (by angle round a vertical axis
 * inside the head, and height), so the smile is drawn crisply all the way round the front.
 */
const MC = xAt(0.84);                 // the vertical axis the patch wraps round
const PHI = 1.25, Y0 = -0.47, Y1 = -0.04;   // how far round (radians either side of the front) and the heights it covers
const MW = 384, MH = 160;             // its picture, in pixels

/** Is this point inside Orca's body (at rest)? */
function insideBody(x: number, y: number, z: number) {
  const t = (x + LENGTH / 2) / LENGTH;
  if (t <= 0 || t >= 1) return false;
  const r = radius(t);
  return r > 0 && (y / (r * (y < 0 ? 0.86 : 1))) ** 2 + (z / (r * 0.82)) ** 2 <= 1;
}

/** Where the skin is, looking out from the axis at this angle and height (just above it, so it shows). */
function snoutPoint(phi: number, y: number) {
  const dx = Math.cos(phi), dz = Math.sin(phi);
  let lo = 0, hi = 1.4;
  for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (insideBody(MC + m * dx, y, m * dz)) lo = m; else hi = m; }
  return new THREE.Vector3(MC + (lo + 0.006) * dx, y, (lo + 0.006) * dz);
}

/** The upper lip's height (an = 0 at the front … 1 at the corners): it runs just under the dark of the
 * snout, as on a real orca, dips gently under the nose and curls up at the corners into a smile. */
const lipHeight = (an: number) => -0.15 - 0.03 * (1 - an * an) + 0.085 * Math.max(0, (an - 0.6) / 0.4) ** 2;

/**
 * The mouth picture for an opening of `open` (0 = Orca's usual closed smile … 1 = laughing).
 * Drawn in X (round the snout, 0 = the front, ±1 = the corners) and height.
 */
function paintMouth(img: ImageData, open: number, c: { dark: THREE.Color; light: THREE.Color; shade: THREE.Color; mouth: THREE.Color; deep: THREE.Color; tongue: THREE.Color; gum: THREE.Color; tooth: THREE.Color }) {
  const col = new THREE.Color();
  const CORNER = 0.92;                                       // the corners of the mouth, as a share of PHI
  for (let py = 0; py < MH; py++) {
    const y = Y1 - (py / (MH - 1)) * (Y1 - Y0);              // row 0 is the top
    for (let px = 0; px < MW; px++) {
      const n = ((px / (MW - 1)) * 2 - 1) / CORNER;           // −1 … 1 between the corners
      const an = Math.min(1, Math.abs(n));
      // the upper lip: a gentle smile, lowest under the snout, curling up at the corners; when laughing
      // the upper jaw bows down in the middle into a U (concave up), like a big grin
      const upper = lipHeight(an) - 0.035 * open * (1 - an * an);
      // the jaw opens from the corners like a hinge, widest at the front
      const gape = open * 0.19 * Math.max(0, 1 - an ** 1.15) * (1 - 0.25 * an * an * (1 - an));
      const lower = upper - gape;
      let alpha = 0;
      col.copy(c.mouth);
      const e = 0.004;
      if (gape > 0.002 && an < 1) {
        const inside = smooth(-e, e, upper - y) * smooth(-e, e, y - lower);
        if (inside > 0) {
          // like a real orca's: a pale, creamy roof of the mouth with a row of teeth along the upper jaw,
          // a little dark throat deep inside, and a broad soft tongue lying in the lower jaw, whose white
          // rim carries a row of bigger teeth pointing up
          const d = (upper - y) / gape;
          const throat = 0.85 * (1 - smooth(0.7, 1, Math.hypot(n / 0.4, (d - 0.5) / 0.22)));
          col.lerp(c.deep, throat);
          const tg = Math.hypot(n / 0.62, (y - (lower + 0.1 * gape)) / (0.5 * gape + 0.001));
          const tongue = 1 - smooth(0.95, 1, tg);
          col.lerp(c.tongue, tongue);
          // the gum along the lower jaw, in front of the tongue
          const gum = 1 - smooth(0.13, 0.17, (y - lower) / gape);
          col.lerp(c.gum, gum * (1 - tongue * 0.6));
          // separate round-tipped pegs with a little pink gum between them and the lip, not a saw edge
          const peg = (ph: number) => { const f = ph - Math.floor(ph) - 0.5; return Math.max(0, 1 - (f / 0.3) ** 2) ** 0.5; };
          const gumU = 0.007, gumL = 0.006;
          const toothU = Math.min(0.026, gape * 0.17), toothL = Math.min(0.03, gape * 0.22);
          const teeth = Math.max(
            smooth(-e / 2, e / 2, toothU * peg(n * 7) - (upper - gumU - y)) * smooth(-e / 2, e / 2, upper - gumU * 0.5 - y),
            smooth(-e / 2, e / 2, toothL * peg(n * 6 + 0.5) - (y - lower - gumL)) * smooth(-e / 2, e / 2, y - lower - gumL * 0.5));
          col.lerp(c.tooth, teeth * smooth(0.95, 0.75, an));
          alpha = inside;
        }
      }
      // outside the mouth, the soft edges of the lines and the jaw fade out in dark, never in pink
      if (alpha === 0) col.copy(c.dark);
      // while laughing, the dark upper jaw comes all the way down to the teeth (no white strip above them)
      if (open > 0 && an < 1) {
        const cover = smooth(-e, e, y - upper) * smooth(-e, e, lipHeight(an) + 0.075 * Math.min(1, open * 3) * (1 - an * an) - y) * (1 - smooth(0.8, 1, an));
        col.lerp(c.dark, cover);
        alpha = Math.max(alpha, cover);
      }
      // the lips: a fine dark line, thinner towards the corners (the lower one only once open)
      const thick = 0.009 + 0.005 * (1 - an);
      const lipU = an < 1 ? 1 - smooth(thick * 0.5, thick, Math.abs(y - upper)) : 0;
      const lipL = an < 1 && gape > 0.004 ? 1 - smooth(thick * 0.5, thick, Math.abs(y - lower)) : 0;
      // a little dimple at each corner
      const dim = 1 - smooth(0.006, 0.012, Math.hypot((Math.abs(n) - 1) * PHI * CORNER * 0.42, y - lipHeight(1)));
      // the upper lip is dark like the upper jaw; the lower jaw has a white rim, like the rest of it,
      // with a soft shadow under it so it reads as a jaw and not a hole in the face
      const line = Math.max(lipU, dim);
      const shade = an < 1 && gape > 0.004 ? (1 - smooth(0.004, 0.012, Math.abs(y - (lower - thick * 1.4)))) * 0.45 * Math.min(1, gape / 0.04) : 0;
      if (alpha === 0 && shade > 0) col.copy(c.shade);
      col.lerp(c.shade, shade * (1 - lipL));
      col.lerp(c.light, lipL * (1 - line));
      col.lerp(c.dark, line);
      alpha = Math.max(alpha, line, lipL, shade);
      const i = (py * MW + px) * 4;
      img.data[i] = col.r * 255; img.data[i + 1] = col.g * 255; img.data[i + 2] = col.b * 255; img.data[i + 3] = alpha * 255;
    }
  }
}

function mouthPatch(index: Record<string, number>, dark: THREE.Color, light: THREE.Color) {
  const NX = 80, NY = 30;
  const pos: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const u = i / NX, v = j / NY;
    const p = snoutPoint((u * 2 - 1) * PHI, Y0 + v * (Y1 - Y0));
    pos.push(p.x, p.y, p.z); uv.push(u, v);
    const s = skinFor(tAt(p.x), index as Record<BoneName, number>);
    while (s.i.length < 4) { s.i.push(0); s.w.push(0); }
    si.push(...s.i); sw.push(...s.w);
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + NX + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const canvas = document.createElement('canvas'); canvas.width = MW; canvas.height = MH;
  const ctx = canvas.getContext('2d')!;
  const srgb = (h: string) => new THREE.Color(h).convertLinearToSRGB();   // painted as written (sRGB)
  const colours = { dark, light, shade: srgb('#9AA7B6'), mouth: srgb('#E9B6BC'), deep: srgb('#B88294'), tongue: srgb('#DC98B3'), gum: srgb('#F7E6E4'), tooth: srgb('#FFF6E2') };
  const STEPS = 16, frames: (ImageData | undefined)[] = [];
  const frame = (k: number) => {
    if (!frames[k]) { const f = ctx.createImageData(MW, MH); paintMouth(f, k / STEPS, colours); frames[k] = f; }
    return frames[k]!;
  };
  ctx.putImageData(frame(0), 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, depthWrite: false, roughness: 0.62, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  let shown = 0, timer = 0;
  const warm = (k: number) => { if (k <= STEPS) timer = window.setTimeout(() => { frame(k); warm(k + 1); }, 40); };
  warm(1);
  return {
    geo, material,
    setOpen(open: number) {
      const k = Math.round(Math.min(1, Math.max(0, open)) * STEPS);
      if (k === shown) return;
      shown = k;
      ctx.putImageData(frame(k), 0, 0);
      tex.needsUpdate = true;
    },
    dispose() { clearTimeout(timer); geo.dispose(); material.dispose(); tex.dispose(); },
  };
}

export function buildOrca(palette: Palette, opts: { star?: boolean } = {}): Rig {
  // painted in sRGB (what the CSS colours are); the texture is marked sRGB so it shows true
  const srgb = (s: string) => new THREE.Color(s).convertLinearToSRGB();
  const skin = skinTexture({ dark: srgb(palette.dark), light: srgb(palette.light), saddle: srgb(palette.saddle), blush: srgb(palette.blush) });
  const material = new THREE.MeshStandardMaterial({ map: skin.tex, roughness: 0.74, metalness: 0 });

  // --- bones: a chain from the middle to the nose, and from the middle to the flukes ---
  const bones = {} as Record<BoneName | FinBone, THREE.Bone>;
  const names = [...Object.keys(SPINE), 'flipNear', 'flipFar', 'fluke', 'dorsal'] as (BoneName | FinBone)[];
  names.forEach(n => { bones[n] = new THREE.Bone(); bones[n].name = n; });
  const link = (chain: BoneName[]) => chain.forEach((n, i) => {
    if (i === 0) { bones[n].position.set(xAt(SPINE[n]), 0, 0); return; }
    bones[n].position.set(xAt(SPINE[n]) - xAt(SPINE[chain[i - 1]]), 0, 0);
    bones[chain[i - 1]].add(bones[n]);
  });
  link(FRONT); link(BACK);
  const index = Object.fromEntries(names.map((n, i) => [n, i])) as Record<BoneName | FinBone, number>;
  // the fins' own joints, where each fin grows out of the body (placed relative to the spine bone it hangs from)
  const FLIP_ROOT = (side: number) => new THREE.Vector3(xAt(0.71) + 0.03, -radius(0.71) * 0.5, side * radius(0.71) * 0.62);
  const FLUKE_ROOT = new THREE.Vector3(xAt(0.06), 0, 0), DORSAL_ROOT = new THREE.Vector3(xAt(0.52), radius(0.52) * 0.92, 0);
  const attach = (fin: FinBone, parent: BoneName, at: THREE.Vector3) => {
    bones[fin].position.copy(at).sub(new THREE.Vector3(xAt(SPINE[parent]), 0, 0));
    bones[parent].add(bones[fin]);
  };
  attach('flipNear', 'f1', FLIP_ROOT(1)); attach('flipFar', 'f1', FLIP_ROOT(-1));
  attach('fluke', 'b6', FLUKE_ROOT); attach('dorsal', 'b1', DORSAL_ROOT);

  // --- body: rings of points around the spine ---
  const RINGS = 160, AROUND = 64;
  const pos: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  for (let i = 0; i <= RINGS; i++) {
    const t = 1 - (1 - i / RINGS) ** 1.3, x = xAt(t);   // rings closer together towards the nose, for a crisp face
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
  const parts = [
    body,
    skinned(finGeo, index, index.dorsal, p => smooth(0.05, 0.7, p.y - DORSAL_ROOT.y)),
    skinned(flippers[0], index, index.flipNear, p => smooth(0.03, 0.3, p.distanceTo(FLIP_ROOT(1)))),
    skinned(flippers[1], index, index.flipFar, p => smooth(0.03, 0.3, p.distanceTo(FLIP_ROOT(-1)))),
    skinned(flukes, index, index.fluke, p => smooth(0.02, 0.45, Math.max(FLUKE_ROOT.x - p.x, Math.abs(p.z) * 0.8))),
  ];
  parts.forEach(p => { for (const name of Object.keys(p.attributes)) if (!keep.includes(name)) p.deleteAttribute(name); });
  const merged = mergeGeometries(parts)!;

  const mesh = new THREE.SkinnedMesh(merged, material);
  mesh.add(bones.root);
  const skeleton = new THREE.Skeleton(names.map(n => bones[n]));
  mesh.bind(skeleton);
  mesh.frustumCulled = false;

  const group = new THREE.Group();
  group.add(mesh);
  // the mouth's own skin, bending with the same bones
  const lips = mouthPatch(index, srgb(palette.dark), srgb(palette.light));
  const mouthMesh = new THREE.SkinnedMesh(lips.geo, lips.material);
  mouthMesh.bind(skeleton, mesh.bindMatrix);
  mouthMesh.frustumCulled = false;
  mouthMesh.renderOrder = 1;
  group.add(mouthMesh);
  // the silver star, floating just above the tip of the nose (it rides on the head bone)
  const star = opts.star ? silverStar() : null;
  if (star) {
    star.star.position.set(xAt(1) + 0.42 - xAt(SPINE.f3), 0.05, 0);
    bones.f3.add(star.star);
  }
  const rig: Rig = {
    group, bones, mouth: 0, star: star?.star,
    update() { skin.setMouth(rig.mouth); lips.setOpen(rig.mouth); },
    dispose() { merged.dispose(); bodyIndexed.dispose(); parts.forEach(g => g.dispose()); material.dispose(); skin.dispose(); lips.dispose(); star?.dispose(); },
  };
  return rig;
}
