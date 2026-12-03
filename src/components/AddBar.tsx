import { useRef, useState } from 'react';
import { copy } from '../copy/en';
import { OrcaThinking } from './OrcaThinking';
import { engine } from '../insights/engine';
import { fmt } from '../lib/format';
import type { Sample } from '../store/types';
import { groupsOf, matchIdeas, PER_GROUP, type Group, type Idea } from './Suggestions';

/** The input at the bottom of Today, with suggestions and a live time estimate while typing. */
export function AddBar({ samples, ideas = [], onAdd }: {
  samples: Sample[]; ideas?: Idea[]; onAdd: (title: string, guess: number | null, fixed?: boolean) => void;
}) {
  const [focused, setFocused] = useState(false);
  const [group, setGroup] = useState<Group | null>(null);
  const [title, setTitle] = useState('');
  const [guess, setGuess] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const t = title.trim(), g = parseInt(guess) || null;
  const p = t ? engine.predict(samples, t, g) : null;
  // Empty: the categories. A category picked: its few ideas. Typing: the best matches from everything.
  const typing = title.trim().length > 0;
  const groups = focused && !typing && !group ? groupsOf(ideas) : [];
  const shown = !focused ? [] : typing ? matchIdeas(ideas, title) : group ? ideas.filter(i => i.group === group).slice(0, PER_GROUP) : [];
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
        {groups.length > 0 && (
          <div className="sugg" aria-label={copy.suggest.title}>
            <div className="sugg-h">{copy.suggest.title}</div>
            <div className="sugg-groups">
              {groups.map(g => (
                <button key={g} type="button" className="sugg-g" onMouseDown={e => e.preventDefault()} onClick={() => setGroup(g)}>
                  <span aria-hidden="true">{copy.suggest.groups[g][0]}</span> {copy.suggest.groups[g][1]}
                </button>
              ))}
            </div>
          </div>
        )}
        {shown.length > 0 && (
          <div className="sugg" role="listbox" aria-label={copy.suggest.title}>
            <div className="sugg-h">
              {group && !typing
                ? <button type="button" className="sugg-back" onMouseDown={e => e.preventDefault()} onClick={() => setGroup(null)}>‹ {copy.suggest.back}</button>
                : copy.suggest.title}
              {group && !typing && <span> · {copy.suggest.groups[group][1]}</span>}
            </div>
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
            onFocus={() => setFocused(true)} onBlur={() => { setFocused(false); setGroup(null); }} placeholder={copy.today.addPlaceholder} autoComplete="off" />
          <input id="ng" type="number" inputMode="numeric" min={1} value={guess} onChange={e => setGuess(e.target.value)}
            placeholder={copy.today.guessPlaceholder} title={copy.today.guessTitle} />
          <button className="plus" aria-label="Add">+</button>
        </div>
      </form>
    </div>
  );
}
