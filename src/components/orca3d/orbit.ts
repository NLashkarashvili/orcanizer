import type { Script } from './Orca3D';
import { swim } from './motion';

/*
 * "Orcanizing…": Orca swims round and round the silver star in the middle, in a level circle seen from
 * a little above, so it passes in front of the star and then round behind it. Its body curves into the
 * turn and it banks a little, like an orca circling.
 */

export const ORBIT_CANVAS = { width: 240, height: 220, view: 9 };
const R = 3.1;              // the circle's radius (world units)
const LAP = 2.3;             // seconds per lap

export const orbitScript: Script = (rig, t, body) => {
  const a = (t / LAP) * Math.PI * 2;
  // anticlockwise seen from above: in front of the star going left to right
  // the circle tilts: lower as Orca passes in front of the star, higher as it goes round behind
  body.position.set(R * Math.sin(a), 0.1 - 1.55 * Math.cos(a), R * Math.cos(a));
  body.rotation.y = a;                 // nose along the circle
  body.rotation.x = -0.22;             // banking into the turn
  body.rotation.z = 0.3 * Math.sin(a);  // swimming down in front, up round the back (following the tilted circle)
  swim(rig, t, 1, 1.2);
  // the whole body bends along the circle, head and tail both curving in
  (['f1', 'f2', 'f3'] as const).forEach((n, i) => { rig.bones[n].rotation.y += 0.13 + 0.04 * i; });
  (['b1', 'b2', 'b3', 'b4', 'b5', 'b6'] as const).forEach((n, i) => { rig.bones[n].rotation.y -= 0.07 + 0.02 * i; });
};
