import { useEffect, useRef } from 'react';
import type * as THREE_NS from 'three';
import type { Rig } from './model';

/** Moves Orca for a moment in time (seconds since the scene started): bend the spine, place the body. */
export type Script = (rig: Rig, time: number, body: THREE_NS.Group) => void;

const css = (name: string, fallback: string) =>
  (typeof getComputedStyle === 'function' && getComputedStyle(document.documentElement).getPropertyValue(name).trim()) || fallback;

/**
 * Orca in 3D, drawn into a transparent canvas. three.js is loaded only when this is shown,
 * so the rest of the app stays light. `view` is how many world units fit across the canvas.
 */
export function Orca3D({ width, height, script, view = 5.6, className = '' }: {
  width: number; height: number; script: Script; view?: number; className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scriptRef = useRef(script);
  scriptRef.current = script;

  useEffect(() => {
    let stop = false, frame = 0, cleanup = () => {};
    (async () => {
      const THREE = await import('three');
      const { buildOrca } = await import('./model');
      const { rest } = await import('./motion');
      if (stop || !canvas.current) return;
      let renderer: THREE_NS.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas.current, alpha: true, antialias: true });
      } catch { return; }   // no WebGL: the scene simply goes without Orca
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);

      const scene = new THREE.Scene();
      // a gentle perspective, looking at Orca's side from slightly above and in front
      const camera = new THREE.PerspectiveCamera(22, width / height, 0.1, 100);
      const dist = view / 2 / Math.tan((22 * Math.PI) / 360) / (width / height);
      camera.position.set(dist * 0.28, dist * 0.3, dist);
      camera.lookAt(0, 0, 0);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6));
      const sun = new THREE.DirectionalLight(0xffffff, 1.6);
      sun.position.set(2, 5, 6);
      scene.add(sun);

      const rig = buildOrca({
        dark: css('--orca', '#0F2233'), light: css('--orca-belly', '#FFFFFF'),
        saddle: css('--orca-saddle-3d', '#7E8C99'), blush: '#FF8A73',
      });
      const body = new THREE.Group();
      body.add(rig.group);
      scene.add(body);

      const start = performance.now();
      const tick = () => {
        if (stop) return;
        const t = (performance.now() - start) / 1000;
        rest(rig);
        body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.scale.setScalar(1);
        scriptRef.current(rig, t, body);
        rig.update();
        renderer.render(scene, camera);
        frame = requestAnimationFrame(tick);
      };
      tick();
      cleanup = () => { cancelAnimationFrame(frame); rig.dispose(); renderer.dispose(); };
    })();
    return () => { stop = true; cleanup(); };
  }, [width, height, view]);

  return <canvas ref={canvas} className={className} width={width} height={height} style={{ width, height }} aria-hidden="true" />;
}
