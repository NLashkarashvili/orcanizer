import { useRef, useState } from 'react';
import { copy } from '../copy/en';
import { OrcaThinking } from './OrcaThinking';
import { engine } from '../insights/engine';
import { fmt } from '../lib/format';
import type { Sample } from '../store/types';
import { matchIdeas, type Idea } from './Suggestions';

/** The input at the bottom of Today, with suggestions and a live time estimate while typing. */
export function AddBar({ samples, ideas = [], onAdd }: {
  samples: Sample[]; ideas?: Idea[]; onAdd: (title: string, guess: number | null, fixed?: boolean) => void;
}) {
  const [focused, setFocused] = useState(false);
  const [title, setTitle] = useState('');
  const [guess, setGuess] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const t = title.trim(), g = parseInt(guess) || null;
  const p = t ? engine.predict(samples, t, g) : null;
  const shown = focused ? matchIdeas(ideas, title) : [];
  const pick = (i: Idea) => { onAdd(i.title, i.minutes, i.fixed); setTitle(''); setGuess(''); input.current?.focus(); };

  return (
    <div className="add">
      <form onSubmit={e => {
        e.preventDefault();
        if (!t) return;
        onAdd(t, g);
        setTitle(''); setGuess('');
        input.current?.focus();
      }}>
        {shown.length > 0 && (
          <div className="sugg" role="listbox" aria-label={copy.suggest.title}>
            <div className="sugg-h">{copy.suggest.title}</div>
            {shown.map(i => (
              <button key={i.title} type="button" role="option" aria-selected="false" className="sugg-i"
                onMouseDown={e => e.preventDefault()} onClick={() => pick(i)}>
                <span className="sugg-e" aria-hidden="true">{i.emoji ?? '·'}</span>
                <span className="sugg-t">{i.title}</span>
                <small>{fmt(i.minutes)}</small>
                <b aria-hidden="true">+</b>
              </button>
            ))}
          </div>
        )}
        {p && <div className="pv"><OrcaThinking size={30} className="mini" /><span>{copy.today.preview(p.min, copy.why(p.why))}</span></div>}
        <div className="row">
          <input id="nt" ref={input} value={title} onChange={e => setTitle(e.target.value)}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} placeholder={copy.today.addPlaceholder} autoComplete="off" />
          <input id="ng" type="number" inputMode="numeric" min={1} value={guess} onChange={e => setGuess(e.target.value)}
            placeholder={copy.today.guessPlaceholder} title={copy.today.guessTitle} />
          <button className="plus" aria-label="Add">+</button>
        </div>
      </form>
    </div>
  );
}
