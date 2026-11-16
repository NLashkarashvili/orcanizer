import { useEffect } from 'react';
import { copy } from '../copy/en';
import { confetti } from '../lib/confetti';
import { Orca, Sparkle } from './Orca';

const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Sparks thrown out of the crater: sideways reach and height (px). */
const SPARKS: [number, number][] = [
  [-60, -50], [-44, -78], [-24, -96], [0, -104], [24, -94], [46, -80], [62, -52],
  [-36, -40], [36, -42], [-14, -64], [14, -66], [-70, -16], [70, -18], [0, -48],
];
/** Little star-shaped flames among the sparks. */
const STARS: [number, number][] = [[-52, -88], [50, -96], [-6, -118], [74, -62], [-78, -58]];

/**
 * A goal's last step is done: the quest is over. Orca slips a golden ring onto its fin, vanishes,
 * pops back, then flicks the ring with its tail into the volcano, which erupts happily (and smiles).
 * With reduced motion the scene simply shows Orca and the smiling volcano.
 */
export function QuestDone({ emoji, title, onClose }: { emoji: string; title: string; onClose: () => void }) {
  useEffect(() => {
    if (reduceMotion()) return;
    const t = setTimeout(() => confetti(innerWidth / 2 + 60, innerHeight / 2 - 110, 40), 3250);
    return () => clearTimeout(t);
  }, []);
  const c = copy.quest;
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
            <i key={i} className="q-spark" style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px`, animationDelay: `${3.2 + (i % 4) * 0.08}s` }} />
          ))}
          {STARS.map(([dx, dy], i) => (
            <span key={i} className="q-spark q-star" style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px`, animationDelay: `${3.25 + i * 0.07}s` }}><Sparkle size={14} /></span>
          ))}
          {[0, 1, 2].map(i => <i key={i} className={`q-puff p${i}`} />)}

          <span className="q-orca"><span className="q-ghost"><span className="q-flip">
            <Orca size={104} look="hobbit" pose="swim" />
          </span></span></span>

          <span className="q-ring"><span className="q-ringdrop"><span className="q-ringx"><span className="q-ringy">
            <svg viewBox="0 0 20 20" width="18" height="18"><circle cx="10" cy="10" r="7" /></svg>
          </span></span></span></span>

          <svg className="q-wave" viewBox="0 0 160 16" preserveAspectRatio="none"><path d="M0 9 Q10 3 20 9 T40 9 T60 9 T80 9 T100 9 T120 9 T140 9 T160 9 V16 H0 Z" /></svg>
        </div>
        <h3>{c.title}</h3>
        <p>{c.body(emoji, title)}</p>
        <button className="cta" onClick={onClose}>{c.cta}</button>
      </div>
    </div>
  );
}
