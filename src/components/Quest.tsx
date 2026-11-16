import { useEffect, useState } from 'react';
import { copy } from '../copy/en';
import { confetti } from '../lib/confetti';
import { Orca } from './Orca';

const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Sparks thrown out of the crater: sideways reach and height (px). */
const SPARKS: [number, number][] = [[-30, -44], [-14, -60], [0, -68], [14, -58], [28, -46], [-22, -30], [22, -32]];

/**
 * A goal's last step is done: the quest is over. Orca slips a golden ring onto its fin, vanishes,
 * pops back, then flicks the ring with its tail into the volcano, which erupts. Orca gets its crown.
 * With reduced motion the scene simply shows the crowned Orca and the sleeping volcano.
 */
export function QuestDone({ emoji, title, onClose }: { emoji: string; title: string; onClose: () => void }) {
  const [crowned, setCrowned] = useState(reduceMotion);
  useEffect(() => {
    if (reduceMotion()) return;
    const t1 = setTimeout(() => setCrowned(true), 3400);
    const t2 = setTimeout(() => confetti(innerWidth / 2, innerHeight / 2 - 80, 30), 3300);
    return () => { clearTimeout(t1); clearTimeout(t2); };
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
          </svg>
          {SPARKS.map(([dx, dy], i) => (
            <i key={i} className="q-spark" style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px`, animationDelay: `${3.2 + (i % 3) * 0.06}s` }} />
          ))}
          {[0, 1, 2].map(i => <i key={i} className={`q-puff p${i}`} />)}

          <span className="q-orca"><span className="q-ghost"><span className="q-flip">
            <Orca size={104} look={crowned ? 'crown' : 'plain'} pose={crowned ? 'rest' : 'swim'} />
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
