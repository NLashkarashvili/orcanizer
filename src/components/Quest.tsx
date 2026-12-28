import { useEffect, useState } from 'react';
import { copy } from '../copy/en';
import { stars } from '../lib/stars';
import { useDismiss } from '../lib/useDismiss';
import { Orca, Phial, Sparkle } from './Orca';
import { Orca3D } from './orca3d/Orca3D';
import { QUEST_CANVAS, questScript } from './orca3d/quest';

/** The golden ring: a metal band with a shine, so it reads as a ring and not a circle. */
function Ring({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size}>
      <circle cx="10" cy="10" r="7.4" fill="none" stroke="url(#q-gold)" strokeWidth="3.4" />
      <circle cx="10" cy="10" r="5.6" fill="none" stroke="var(--gold-edge)" strokeWidth=".6" opacity=".8" />
      <path d="M4.6 7.2 A 6.4 6.4 0 0 1 9.4 3.3" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity=".85" />
    </svg>
  );
}

/** The ring's flight: across, and up then down, with a tumble. Echoes trail behind it, a little later each. */
function FlyingRing({ echo }: { echo?: number }) {
  return (
    <span className={`q-ring ${echo ? 'q-echo' : ''}`} style={echo ? { ['--lag' as string]: `${echo * 0.06}s`, ['--o' as string]: `${0.5 - echo * 0.14}` } : undefined}>
      <span className="q-ringpop"><span className="q-ringx"><span className="q-ringy"><Ring /></span></span></span>
    </span>
  );
}

/** Dev only: ?questAt=4.2 freezes the 3D Orca at that moment (for checking the scene frame by frame). */
const frozenAt = () => (import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('questAt') ?? NaN) : NaN);
const makeScript = () => {
  const now = performance.now(), at = frozenAt();
  return questScript(now, Number.isNaN(at) ? undefined : () => now + at * 1000);
};

const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Sparks thrown out of the crater: sideways reach and height (px). */
const SPARKS: [number, number][] = [
  [-60, -50], [-44, -78], [-24, -96], [0, -104], [24, -94], [46, -80], [62, -52],
  [-36, -40], [36, -42], [-14, -64], [14, -66], [-70, -16], [70, -18], [0, -48],
];
/** Warm yellow stars among the fiery sparks. */
const STARS: [number, number][] = [[-52, -88], [50, -96], [-6, -118], [74, -62], [-78, -58]];

/**
 * A goal's last step is done: the quest is over. Orca swims up to a golden ring; a fiery eye opens in it,
 * watches Orca and pulls it in (Orca wriggles and fights it a little, then vanishes); the eye closes,
 * pops back out of it, turns round to look back at the ring, then turns back and sweeps it with its tail into the volcano,
 * does a little happy dance, which erupts happily (and smiles).
 * With reduced motion the scene simply shows Orca and the smiling volcano.
 */
export function QuestDone({ emoji, title, onClose }: { emoji: string; title: string; onClose: () => void }) {
  // Orca is in 3D, on the scene's clock; the drawn 2D Orca stays for reduced motion, or if 3D can't run
  const [flat, setFlat] = useState(reduceMotion);
  const [script] = useState(makeScript);
  useEffect(() => {
    if (reduceMotion()) return;
    const at = (sel: string, dy = 0) => { const r = document.querySelector(sel)?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + dy] as const : null; };
    const t1 = setTimeout(() => { const p = at('.q-volcano', 20); if (p) stars(p[0], p[1], 14, 'gold'); }, 5930);
    // a few golden stars around Orca at the top of its leap
    const t2 = setTimeout(() => { const q = document.querySelector('.quest')?.getBoundingClientRect(); if (q) stars(q.left + 80, q.top + 40, 8, 'gold'); }, 6750);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  const c = copy.quest;
  useDismiss(onClose);
  return (
    <div id="sheet" className="show">
      <div className="scrim" onClick={onClose} />
      <div className="panel center" role="dialog" aria-label={c.title}>
        <div className="quest" aria-hidden="true">
          <svg className="q-volcano" viewBox="0 0 130 110">
            <circle className="q-glow" cx="65" cy="20" r="22" />
            <path className="q-rock" d="M2 110 L47 24 Q65 15 83 24 L128 110 Z" />
            <path className="q-rock-shade" d="M65 19 Q74 19 83 24 L128 110 L84 110 Q76 70 66 30 Z" />
            <ellipse className="q-lava" cx="65" cy="21" rx="16" ry="4.5" />
            <path className="q-lava" d="M58 23 Q56 34 59 42 Q62 34 61 23 Z M70 23 Q73 30 71 36 Q68 30 68 23 Z" />
            <path className="q-fountain" d="M57 21 C 55 6, 60 -14, 65 -24 C 70 -14, 75 6, 73 21 Z" />
            <g className="q-face">
              <path d="M53 66 Q 57 61 61 66 M69 66 Q 73 61 77 66" />
              <path d="M57 74 Q 65 82 73 74" />
              <ellipse cx="50" cy="73" rx="4" ry="2.2" /><ellipse cx="80" cy="73" rx="4" ry="2.2" />
            </g>
          </svg>
          <i className="q-shock" />
          {SPARKS.map(([dx, dy], i) => (
            <i key={i} className="q-spark" style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px`, ['--a' as string]: `${Math.atan2(dy, dx) * 180 / Math.PI + 90}deg`, animationDelay: `${5.88 + (i % 4) * 0.08}s` }} />
          ))}
          {STARS.map(([dx, dy], i) => (
            <span key={i} className="q-spark q-star" style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px`, animationDelay: `${5.93 + i * 0.07}s` }}><Sparkle size={14} /></span>
          ))}
          {/* sea drops when Orca splashes back down after its leap */}
          {[-26, -14, -4, 8, 18, 30].map((dx, i) => <i key={i} className="q-splash" style={{ ['--dx' as string]: `${dx}px`, ['--h' as string]: `${30 + (i % 3) * 12}px` }} />)}

          {flat ? (
            <span className="q-orca"><span className="q-flip">
              <span className="q-dance"><Orca size={104} pose="swim" /></span>
            </span></span>
          ) : (
            <Orca3D className="q-orca3d" width={QUEST_CANVAS.width} height={QUEST_CANVAS.height} view={QUEST_CANVAS.view}
              style={{ top: QUEST_CANVAS.top }} script={script} onFail={() => setFlat(true)} />
          )}

          <Phial size={26} className="q-phial" />
          <svg width="0" height="0" style={{ position: 'absolute' }}><defs>
            <linearGradient id="q-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFE9A3" /><stop offset=".45" stopColor="var(--gold)" /><stop offset="1" stopColor="var(--gold-edge)" />
            </linearGradient></defs></svg>
          {[3, 2, 1].map(e => <FlyingRing key={e} echo={e} />)}
          <FlyingRing />
          {/* a fiery eye opens in the ring, watches Orca, and pulls it in; then it closes for good */}
          <span className="q-eye">
            <svg viewBox="0 0 20 12" width="20" height="12">
              <defs><radialGradient id="q-eye-fire" cx=".5" cy=".5" r=".6">
                <stop offset="0" stopColor="#FFE07A" /><stop offset=".45" stopColor="#FF8A3D" /><stop offset="1" stopColor="#D9381E" />
              </radialGradient></defs>
              <path d="M1 6 Q 10 -2.5 19 6 Q 10 14.5 1 6 Z" fill="url(#q-eye-fire)" />
              <ellipse className="q-pupil" cx="10" cy="6" rx="1.3" ry="4.4" fill="#2A120A" />
            </svg>
          </span>
          {/* shimmer ripples as Orca vanishes into the ring and comes back out */}
          <i className="q-ripple r-in" /><i className="q-ripple r-out" />
          {/* the flash where Orca's tail strikes the ring */}
          <i className="q-hit" />

          <svg className="q-wave" viewBox="0 0 160 16" preserveAspectRatio="none"><path d="M0 9 Q10 3 20 9 T40 9 T60 9 T80 9 T100 9 T120 9 T140 9 T160 9 V16 H0 Z" /></svg>
        </div>
        <h3>{c.title}</h3>
        <p>{c.body(emoji, title)}</p>
        <button className="cta" onClick={onClose}>{c.cta}</button>
      </div>
    </div>
  );
}
