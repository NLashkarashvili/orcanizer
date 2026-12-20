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
export function Orca3D({ width, height, script, view = 5.6, className = '', style, onFail, star = false, onStar, onReady }: {
  width: number; height: number; script: Script; view?: number; className?: string;
  style?: React.CSSProperties;
  /** Give Orca its silver star on the nose; `onStar` hears where it is on the canvas (px), every frame. */
  star?: boolean; onStar?: (x: number, y: number) => void;
  /** Called once Orca has been drawn for the first time (so a stand-in can step aside). */
  onReady?: () => void;
  /** Called if 3D can't be drawn here (no WebGL, or three.js failed to load), so the caller can show 2D. */
  onFail?: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scriptRef = useRef(script);
  scriptRef.current = script;
  const failRef = useRef(onFail);
  failRef.current = onFail;
  const starRef = useRef(onStar);
  starRef.current = onStar;
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    let stop = false, frame = 0, cleanup = () => {};
    (async () => {
      let THREE: typeof THREE_NS, buildOrca: typeof import('./model').buildOrca, rest: typeof import('./motion').rest;
      try {
        THREE = await import('three');
        ({ buildOrca } = await import('./model'));
        ({ rest } = await import('./motion'));
      } catch { if (!stop) failRef.current?.(); return; }
      if (stop || !canvas.current) return;
      let renderer: THREE_NS.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas.current, alpha: true, antialias: true });
      } catch { failRef.current?.(); return; }   // no WebGL
      // The browser can take the 3D drawing away later (after sleep, a long-open tab, or a GPU reset);
      // the canvas then goes blank without an error, so hand over to the drawn Orca instead.
      const lost = (e: Event) => { e.preventDefault(); if (!stop) failRef.current?.(); };
      const el = canvas.current;
      el.addEventListener('webglcontextlost', lost);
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
      }, { star });
      const body = new THREE.Group();
      const at = new THREE.Vector3();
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
        if (rig.star && starRef.current) {
          rig.star.getWorldPosition(at).project(camera);
          starRef.current((at.x + 1) / 2 * width, (1 - at.y) / 2 * height);
        }
        frame = requestAnimationFrame(tick);
      };
      tick();
      readyRef.current?.();
      cleanup = () => { el.removeEventListener('webglcontextlost', lost); cancelAnimationFrame(frame); rig.dispose(); renderer.dispose(); };
    })();
    return () => { stop = true; cleanup(); };
  }, [width, height, view, star]);

  return <canvas ref={canvas} className={className} width={width} height={height} style={{ ...style, width, height }} aria-hidden="true" />;
}
