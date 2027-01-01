import { CatIcon } from './CatIcon';
import { useEffect, useRef, useState } from 'react';
import { copy } from '../copy/en';
import { OrcaThinking } from './OrcaThinking';
import { engine } from '../insights/engine';
import { fmt, parseTime } from '../lib/format';
import { NATIVE } from '../lib/native';
import type { Sample } from '../store/types';
import { useKeyboardMoves } from '../lib/useKeyboardMoves';
import { groupsOf, matchIdeas, PER_GROUP, type Group, type Idea } from './Suggestions';

/** The input at the bottom of Today, with suggestions and a live time estimate while typing. */
export function AddBar({ samples, ideas = [], onAdd, onLog }: {
  samples: Sample[]; ideas?: Idea[]; onAdd: (title: string, guess: number | null, fixed?: boolean, o?: { block?: boolean; work?: boolean }) => void;
  /** Something already done, with the time it took. */
  onLog?: (title: string, minutes: number) => void;
}) {
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(false);   // typing in either field: the rest of the screen steps back
  const [group, setGroup] = useState<Group | null>(null);
  const [title, setTitle] = useState('');
  const [guess, setGuess] = useState('');
  const [logging, setLogging] = useState(false);   // "already done": the second field asks how long it took
  const input = useRef<HTMLInputElement>(null);
  const timeField = useRef<HTMLInputElement>(null);
  const tallest = useRef({ width: 0, height: 0 });   // the page without the keyboard, as far as we've seen
  // Android's Back puts the keyboard away but leaves the cursor in the field. The add bar goes away with the keyboard,
  // so the next tap does what it says instead of only closing the bar.
  useEffect(() => {
    const v = window.visualViewport;
    // Only where a keyboard comes up on the screen: on a computer, a window can be made taller while typing.
    const touch = NATIVE || (typeof matchMedia === 'function' && matchMedia('(any-pointer: coarse)').matches);
    if (!active || !v || !touch) return;
    let width = v.width, least = v.height, dip = v.height, settle: ReturnType<typeof setTimeout> | undefined;
    const full = () => {
      const t = tallest.current;
      tallest.current = { width: v.width, height: t.width === v.width ? Math.max(t.height, v.height) : v.height };
    };
    full();
    // Only once the size has settled: while the keyboard comes up, some phones make the page too small for a moment and
    // then larger again, which would look like the keyboard going away.
    const settled = () => {
      full();
      if (v.width !== width) { width = v.width; least = dip = v.height; return; }   // the phone was turned
      // Up and away again before it settled: the page is back to its full height (give or take a browser's address bar).
      if (v.height > tallest.current.height - 100) least = Math.min(least, dip);
      least = Math.min(least, v.height);
      dip = v.height;
      if (v.height - least > 150) (document.activeElement as HTMLElement | null)?.blur();
    };
    const resized = () => { dip = Math.min(dip, v.height); clearTimeout(settle); settle = setTimeout(settled, 400); };
    v.addEventListener('resize', resized);
    return () => { clearTimeout(settle); v.removeEventListener('resize', resized); };
  }, [active]);
  // In the Android app the phone says when the keyboard moves, so nothing has to wait for the size to settle.
  useKeyboardMoves(active);
  const t = title.trim(), g = parseTime(guess, false) || null;
  const took = logging ? parseTime(guess, false) : null;
  const p = t && !logging ? engine.predict(samples, t, g) : null;
  // Empty: the categories. A category picked: its few ideas. Typing: the best matches from everything.
  const typing = title.trim().length > 0;
  const groups = focused && !typing && !group ? groupsOf(ideas) : [];
  const shown = !focused ? [] : typing ? matchIdeas(ideas, title) : group ? ideas.filter(i => i.group === group).slice(0, PER_GROUP) : [];
  const pick = (i: Idea) => {
    // Logging: fill it in so the time can be changed to what it really took.
    if (logging) { setTitle(i.title); setGuess(fmt(i.minutes)); timeField.current?.focus(); return; }
    onAdd(i.title, i.minutes, i.fixed, { block: i.block, work: i.group === 'work' && !i.block }); setTitle(''); setGuess(''); input.current?.focus();
  };

  return (
    <>
    {/* While adding, a tap anywhere else only puts the add bar away; it can't land on a task by mistake */}
    {active && <div className="add-scrim" onMouseDown={e => e.preventDefault()} onClick={() => (document.activeElement as HTMLElement | null)?.blur()} />}
    <div className="add" onFocus={e => { if (e.target instanceof HTMLInputElement) setActive(true); }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setActive(false); }}>
      <form onSubmit={e => {
        e.preventDefault();
        if (!t) return;
        if (logging) {
          if (!took) { timeField.current?.focus(); return; }
          onLog?.(t, took); setLogging(false);
        } else {
          // Typed in full instead of tapped: use what Orca already knows about it (your work hours, a routine's time).
          const known = ideas.find(i => i.title.toLowerCase() === t.toLowerCase());
          if (known) onAdd(known.title, g ?? known.minutes, known.fixed, { block: known.block, work: known.group === 'work' && !known.block });
          else onAdd(t, g);
        }
        setTitle(''); setGuess('');
        input.current?.focus();
      }}>
        {groups.length > 0 && (
          <div className="sugg" aria-label={copy.suggest.title}>
            <div className="sugg-h">{copy.suggest.title}</div>
            <div className="sugg-groups">
              {groups.map(g => (
                <button key={g} type="button" className="sugg-g" onMouseDown={e => e.preventDefault()} onClick={() => setGroup(g)}>
                  <CatIcon id={g} size={16} /> {copy.suggest.groups[g][1]}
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
          {onLog && (
            <button type="button" className={`logtog ${logging ? 'on' : ''}`} aria-pressed={logging} aria-label={copy.today.doneToggle}
              data-tip={copy.today.doneToggle} onClick={() => { setLogging(!logging); setGuess(''); (t ? timeField : input).current?.focus(); }}>✓</button>
          )}
          {logging
            ? <input id="ng" ref={timeField} key="took" inputMode="text" value={guess} onChange={e => setGuess(e.target.value)}
                placeholder={copy.today.tookPlaceholder} title={copy.today.tookTitle} aria-label={copy.today.tookTitle} />
            : <input id="ng" ref={timeField} key="guess" inputMode="text" value={guess} onChange={e => setGuess(e.target.value)}
                placeholder={copy.today.guessPlaceholder} title={copy.today.guessTitle} />}
          <button className={`plus ${logging ? 'log' : ''}`} aria-label={logging ? copy.today.logIt : 'Add'}>{logging ? '✓' : '+'}</button>
        </div>
      </form>
    </div>
    </>
  );
}
