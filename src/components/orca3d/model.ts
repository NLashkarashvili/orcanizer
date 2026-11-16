import * as THREE from 'three';

/*
 * Orca as a small 3D creature: a body shaped around a bendable spine, so every motion
 * (swimming, looking back, leaping) bends the whole body smoothly, like muscle, instead of
 * turning stiff flat pieces. Everything is built in code (no model files to download).
 *
 * The body lies along +X (nose at +X), up is +Y, and the camera looks from +Z at Orca's left side.
 */

export const LENGTH = 4;

/** Body radius from tail (t = 0) to nose (t = 1). */
const PROFILE: [number, number][] = [
  [0, 0.07], [0.08, 0.12], [0.2, 0.24], [0.35, 0.42], [0.5, 0.57], [0.62, 0.62], [0.74, 0.61],
  [0.84, 0.55], [0.91, 0.45], [0.96, 0.32], [0.99, 0.16], [1, 0],
];
export function radius(t: number) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [t1, r1] = PROFILE[i], [t0, r0] = PROFILE[i - 1];
    if (t <= t1) {
      const s = (t - t0) / (t1 - t0);
      const smooth = s * s * (3 - 2 * s);
      // the nose rounds off like a dome rather than a cone
      return i === PROFILE.length - 1 ? r0 * Math.sqrt(Math.max(0, 1 - s * s)) : r0 + (r1 - r0) * smooth;
    }
  }
  return 0;
}
const xAt = (t: number) => t * LENGTH - LENGTH / 2;

/** The spine: where each bone sits (t), from the middle out to the nose and out to the flukes. */
export const SPINE = { root: 0.6, f1: 0.78, f2: 0.92, b1: 0.48, b2: 0.36, b3: 0.25, b4: 0.14, b5: 0.04 } as const;
export type BoneName = keyof typeof SPINE;
const FRONT: BoneName[] = ['root', 'f1', 'f2'];
const BACK: BoneName[] = ['root', 'b1', 'b2', 'b3', 'b4', 'b5'];

export interface Palette { dark: string; light: string; saddle: string; blush: string }

export interface Rig {
  group: THREE.Group;
  bones: Record<BoneName, THREE.Bone>;
  materials: THREE.Material[];
  dispose(): void;
}

function toonGradient() {
  const data = new Uint8Array([120, 190, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Which bone owns a point along the body, and the next one out, for smooth blending at the joints. */
function skinFor(t: number, index: Record<BoneName, number>): [number[], number[]] {
  const chain = t >= SPINE.root ? FRONT : BACK;
  const ts = chain.map(b => SPINE[b]);
  const forward = chain === FRONT;
  // find the segment [ts[i], ts[i+1]) that contains t (outward from the root)
  let i = 0;
  while (i < ts.length - 1 && (forward ? t >= ts[i + 1] : t <= ts[i + 1])) i++;
  const own = index[chain[i]];
  const next = i < chain.length - 1 ? index[chain[i + 1]] : own;
  const parent = i > 0 ? index[chain[i - 1]] : own;
  const span = i < ts.length - 1 ? ts[i + 1] - ts[i] : (forward ? 1 - ts[i] : -ts[i]);
  const s = Math.min(1, Math.max(0, (t - ts[i]) / span));
  const sm = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const wParent = i > 0 ? 0.5 * (1 - sm(0, 0.5, s)) : 0;
  const wNext = i < chain.length - 1 ? 0.5 * sm(0.5, 1, s) : 0;
  return [[own, parent, next, 0], [1 - wParent - wNext, wParent, wNext, 0]];
}

const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/**
 * Black, white and grey markings, by position on the body (t along, a around: a = π/2 is the back).
 * Each patch is a soft-edged mask, so the edges are smooth curves rather than steps.
 */
function markingAt(t: number, a: number, p: { dark: THREE.Color; light: THREE.Color; saddle: THREE.Color }) {
  const up = Math.sin(a), side = Math.abs(Math.cos(a));
  const inT = (t0: number, t1: number, w = 0.02) => smooth(t0 - w, t0 + w, t) * (1 - smooth(t1 - w, t1 + w, t));
  // white chin and belly (rising a little towards the chin)
  const belly = inT(0.5, 0.99) * smooth(-0.05, 0.05, -0.36 - up + (t > 0.88 ? (t - 0.88) * 1.2 : 0));
  // white flank patch sweeping up towards the tail
  const flank = inT(0.23, 0.53) * smooth(-0.05, 0.05, Math.min(0.2 - 2.4 * Math.abs(t - 0.4) - up, -0.02 + (0.53 - t) * 1.3 - up));
  // eye patch, above and behind the eye
  const eye = smooth(0.3, 0.45, side) * smooth(-0.15, 0.15, 1 - ((t - 0.83) / 0.06) ** 2 - ((up - 0.42) / 0.22) ** 2);
  // grey saddle behind the dorsal fin
  const saddle = inT(0.4, 0.53, 0.03) * smooth(0.72, 0.85, up);
  const white = Math.max(belly, flank, eye);
  return p.dark.clone().lerp(p.saddle, saddle * 0.8).lerp(p.light, white);
}

/** Paint the markings once into a texture that wraps round the body, so every edge is a smooth curve. */
function markingTexture(colors: { dark: THREE.Color; light: THREE.Color; saddle: THREE.Color }) {
  const W = 1024, H = 512;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const a = -Math.PI / 2 + (y / H) * Math.PI * 2;   // seam along the belly, out of sight
    for (let x = 0; x < W; x++) {
      const c = markingAt(x / (W - 1), a, colors);
      const i = (y * W + x) * 4;
      img.data[i] = c.r * 255; img.data[i + 1] = c.g * 255; img.data[i + 2] = c.b * 255; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildOrca(palette: Palette): Rig {
  const toLinear = (c: string) => new THREE.Color(c);
  const colors = { dark: toLinear(palette.dark), light: toLinear(palette.light), saddle: toLinear(palette.saddle) };
  // painted in sRGB (what the CSS colours are), shown through the material in linear space
  const srgb = { dark: colors.dark.clone().convertLinearToSRGB(), light: colors.light.clone().convertLinearToSRGB(), saddle: colors.saddle.clone().convertLinearToSRGB() };
  const skin = markingTexture(srgb);
  const gradientMap = toonGradient();
  const bodyMat = new THREE.MeshToonMaterial({ map: skin, gradientMap });
  const darkMat = new THREE.MeshToonMaterial({ color: colors.dark, gradientMap });
  const lightMat = new THREE.MeshToonMaterial({ color: colors.light, gradientMap });
  const eyeMat = new THREE.MeshBasicMaterial({ color: colors.dark });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.blush), transparent: true, opacity: 0.55 });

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

  // --- body: rings of vertices around the spine ---
  const RINGS = 140, AROUND = 56;
  const pos: number[] = [], uv: number[] = [], skinI: number[] = [], skinW: number[] = [], idx: number[] = [];
  for (let i = 0; i <= RINGS; i++) {
    const t = i / RINGS, r = radius(t), x = xAt(t);
    const [si, sw] = skinFor(t, index);
    for (let j = 0; j <= AROUND; j++) {
      const a = -Math.PI / 2 + (j / AROUND) * Math.PI * 2;
      const up = Math.sin(a);
      pos.push(x, r * up * (up < 0 ? 0.86 : 1), r * 0.82 * Math.cos(a));
      uv.push(t, j / AROUND);
      skinI.push(...si); skinW.push(...sw);
    }
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < AROUND; j++) {
    const a = i * (AROUND + 1) + j, b = a + AROUND + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinI, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinW, 4));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const body = new THREE.SkinnedMesh(geo, bodyMat);
  body.add(bones.root);
  body.bind(new THREE.Skeleton(names.map(n => bones[n])));

  // things attached to a bone move with it; positions are given in body space and converted
  const attach = (bone: BoneName, obj: THREE.Object3D, x: number, y: number, z: number) => {
    const world = new THREE.Vector3(); bones[bone].updateWorldMatrix(true, false); bones[bone].getWorldPosition(world);
    obj.position.set(x - world.x, y - world.y, z - world.z);
    bones[bone].add(obj);
  };

  // --- dorsal fin: tall, swept back ---
  const fin = new THREE.Shape();
  fin.moveTo(0.4, 0); fin.bezierCurveTo(0.3, 0.3, 0.12, 0.62, -0.02, 0.8);
  fin.bezierCurveTo(0.06, 0.82, -0.02, 0.3, -0.3, 0); fin.lineTo(0.4, 0);
  const finGeo = new THREE.ExtrudeGeometry(fin, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  finGeo.translate(0, 0, -0.03);
  attach('b1', new THREE.Mesh(finGeo, darkMat), xAt(0.52), radius(0.52) * 0.9, 0);

  // --- flippers: big paddles under the chest ---
  const flip = new THREE.Shape();
  flip.moveTo(0, 0); flip.bezierCurveTo(0.12, -0.05, 0.1, -0.42, -0.08, -0.55);
  flip.bezierCurveTo(-0.22, -0.6, -0.24, -0.4, -0.16, -0.22); flip.lineTo(0, 0);
  const flipGeo = new THREE.ExtrudeGeometry(flip, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  for (const side of [1, -1]) {
    const m = new THREE.Mesh(flipGeo, darkMat);
    m.rotation.x = side * 0.5;
    attach('root', m, xAt(0.7), -radius(0.7) * 0.55, side * radius(0.7) * 0.68);
  }

  // --- flukes: wide and horizontal, with a notch in the middle ---
  const fl = new THREE.Shape();
  fl.moveTo(0.1, 0); fl.bezierCurveTo(-0.05, 0.25, -0.3, 0.5, -0.5, 0.62);
  fl.bezierCurveTo(-0.38, 0.4, -0.32, 0.15, -0.26, 0); fl.bezierCurveTo(-0.32, -0.15, -0.38, -0.4, -0.5, -0.62);
  fl.bezierCurveTo(-0.3, -0.5, -0.05, -0.25, 0.1, 0);
  const flGeo = new THREE.ExtrudeGeometry(fl, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  flGeo.rotateX(Math.PI / 2); flGeo.scale(1.25, 1, 1.25);
  attach('b5', new THREE.Mesh(flGeo, darkMat), xAt(0.03), 0, 0);

  // --- face: eyes with a shine, rosy cheeks, a little smile (both sides) ---
  const eyeGeo = new THREE.SphereGeometry(0.068, 20, 14), shineGeo = new THREE.SphereGeometry(0.024, 10, 8);
  const blushGeo = new THREE.SphereGeometry(0.07, 16, 8); blushGeo.scale(1, 0.5, 0.25);
  for (const side of [1, -1]) {
    const tE = 0.885, rE = radius(tE), aE = 0.2;
    const ez = side * rE * 0.82 * Math.cos(aE) * 0.98, ey = rE * Math.sin(aE);
    const eye = new THREE.Mesh(eyeGeo, eyeMat); eye.scale.set(1, 1.15, 0.6);
    attach('f1', eye, xAt(tE), ey, ez);
    const shine = new THREE.Mesh(shineGeo, shineMat);
    attach('f1', shine, xAt(tE) + 0.022, ey + 0.03, ez + side * 0.04);
    const tB = 0.93, rB = radius(tB);
    const blush = new THREE.Mesh(blushGeo, blushMat);
    attach('f2', blush, xAt(tB), -rB * 0.15, side * rB * 0.8);
    const smile = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(xAt(0.935), -rB * 0.42, side * rB * 0.72),
      new THREE.Vector3(xAt(0.965), -rB * 0.62, side * rB * 0.62),
      new THREE.Vector3(xAt(0.99), -rB * 0.36, side * rB * 0.4)), 8, 0.012, 6), eyeMat);
    const w = new THREE.Vector3(); bones.f2.getWorldPosition(w);
    smile.position.set(-w.x, -w.y, -w.z); bones.f2.add(smile);
  }
  void lightMat;

  const group = new THREE.Group();
  group.add(body);
  const materials = [bodyMat, darkMat, lightMat, eyeMat, shineMat, blushMat];
  return {
    group, bones, materials,
    dispose() {
      group.traverse(o => { if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose(); });
      materials.forEach(m => m.dispose());
      gradientMap.dispose(); skin.dispose();
    },
  };
}
