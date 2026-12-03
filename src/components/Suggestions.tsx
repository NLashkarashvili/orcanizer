import { copy } from '../copy/en';
import { isWeekend, shapeOf } from '../insights/life';
import { fmt } from '../lib/format';
import { today } from '../lib/dates';
import type { AppState } from '../store/types';

interface Idea { title: string; emoji: string; minutes: number; fixed: boolean }

/** Ideas you can bring into today with one tap: your job, your regular things, everyday chores. Nothing is added for you. */
export function Suggestions({ state, onAdd }: { state: AppState; onAdd: (title: string, minutes: number, fixed: boolean) => void }) {
  const c = copy.suggest;
  const shape = shapeOf(state.profile), weekday = !isWeekend(today());
  const taken = new Set(state.tasks.filter(t => !t.done || t.doneDate === today()).map(t => t.title.trim().toLowerCase()));
  const groups: [string, Idea[]][] = [
    [c.work, shape?.work && weekday ? [{ title: c.workTitle, emoji: '💼', minutes: Math.min(300, shape.work.hours), fixed: true }] : []],
    [c.life, (shape?.routines ?? []).map(r => ({ title: r.name, emoji: r.emoji, minutes: r.minutes, fixed: true }))],
    [c.chores, c.choreIdeas.map(([emoji, title, minutes]) => ({ title, emoji, minutes, fixed: false }))],
  ];
  const shown = groups.map(([name, ideas]) => [name, ideas.filter(i => !taken.has(i.title.toLowerCase()))] as const).filter(([, ideas]) => ideas.length);
  if (!shown.length) return null;
  return (
    <section className="ideas" aria-label={c.title}>
      <h3 className="ideas-h">{c.title}</h3>
      {shown.map(([name, ideas]) => (
        <div key={name} className="ideas-g">
          <span className="ideas-n">{name}</span>
          <div className="ideas-row">
            {ideas.map(i => (
              <button key={i.title} type="button" className="idea" onClick={() => onAdd(i.title, i.minutes, i.fixed)} aria-label={c.bring(i.title, fmt(i.minutes))}>
                <span aria-hidden="true">{i.emoji}</span> {i.title} <small>{fmt(i.minutes)}</small> <b aria-hidden="true">+</b>
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
