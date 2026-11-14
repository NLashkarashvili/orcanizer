import { useRef, useState } from 'react';
import { copy } from '../copy/en';
import { OrcaThinking } from './OrcaThinking';
import { engine } from '../insights/engine';
import type { Sample } from '../store/types';

/** The input at the bottom of Today, with a live time estimate while typing. */
export function AddBar({ samples, onAdd }: { samples: Sample[]; onAdd: (title: string, guess: number | null) => void }) {
  const [title, setTitle] = useState('');
  const [guess, setGuess] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const t = title.trim(), g = parseInt(guess) || null;
  const p = t ? engine.predict(samples, t, g) : null;

  return (
    <div className="add">
      <form onSubmit={e => {
        e.preventDefault();
        if (!t) return;
        onAdd(t, g);
        setTitle(''); setGuess('');
        input.current?.focus();
      }}>
        {p && <div className="pv"><OrcaThinking size={30} className="mini" /><span>{copy.today.preview(p.min, copy.why(p.why))}</span></div>}
        <div className="row">
          <input id="nt" ref={input} value={title} onChange={e => setTitle(e.target.value)} placeholder={copy.today.addPlaceholder} autoComplete="off" />
          <input id="ng" type="number" inputMode="numeric" min={1} value={guess} onChange={e => setGuess(e.target.value)}
            placeholder={copy.today.guessPlaceholder} title={copy.today.guessTitle} />
          <button className="plus" aria-label="Add">+</button>
        </div>
      </form>
    </div>
  );
}
