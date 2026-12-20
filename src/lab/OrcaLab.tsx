import { Orca3D, type Script } from '../components/orca3d/Orca3D';
import { arch, bump, curl, ease, laugh, swim } from '../components/orca3d/motion';

/** Dev-only test page for the 3D Orca: /?orca3d (add &t=4.2 to freeze at a moment). */
const freeze = Number(new URLSearchParams(location.search).get('t') ?? NaN);
const LOOP = 12.5;

const script: Script = (rig, real, body) => {
  const t = Number.isNaN(freeze) ? real % LOOP : freeze;
  // 0–3 s swim · 3–5.5 s look back · 6–8.4 s leap with a twist · 9–11.8 s a happy laugh
  const look = ease((t - 3) / 0.6) * (1 - ease((t - 5) / 0.5));
  const leap = (t - 6) / 2.4;
  const joy = ease((t - 9) / 0.4) * (1 - ease((t - 11.4) / 0.4));
  swim(rig, t, 1 - 0.7 * look - 0.6 * joy);
  curl(rig, look);
  laugh(rig, t, joy);
  body.rotation.y -= 0.45 * joy;                    // swing round to face us while laughing
  if (leap > 0 && leap < 1) {
    const h = 4 * leap * (1 - leap);                 // up and down in an arc
    body.position.set(-0.8 + 1.6 * leap, -0.5 + h * 1.1, 0);
    body.rotation.z = Math.atan2(1.1 * 4 * (1 - 2 * leap), 1.6) * 0.8;   // nose follows the arc
    body.rotation.x = ease((leap - 0.25) / 0.5) * Math.PI * 2;         // a happy barrel roll at the top
    arch(rig, 0.6 * bump(leap, 0, 1));
  }
};

export default function OrcaLab() {
  return (
    <div style={{ padding: 16, display: 'grid', gap: 12 }}>
      <h2 style={{ margin: 0 }}>Orca 3D lab</h2>
      <div style={{ background: 'var(--sky-soft)', borderRadius: 20, overflow: 'hidden' }}>
        <Orca3D width={358} height={300} script={script} />
      </div>
    </div>
  );
}
