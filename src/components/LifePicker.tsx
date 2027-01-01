import { CatIcon, routineIcon } from './CatIcon';
import { useState } from 'react';
import { copy } from '../copy/en';
import {
  CHORE_CHOICES, choresOf, EVERYDAY_RANGE, everydayOf, lifeDay, REST_RANGE, REST_SHARE, ROUTINE_PRESETS, STUDY_DEFAULTS, WORK_DEFAULTS,
  type DayShape, type Routine, type StudyKind, type WorkKind,
} from '../insights/life';
import { fmt, parseTime, uid } from '../lib/format';
import { Help } from './Help';

const c = copy.life;

/** − value + : small, friendly, no dropdowns. Tap the value to type an exact time. */
function Stepper({ label, value, step, min, max, onChange, show = fmt, typed = true }: {
  label: string; value: number; step: number; min: number; max: number; onChange: (v: number) => void; show?: (v: number) => string; typed?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const v = draft == null ? null : parseTime(draft, step >= 30);
    if (v != null) onChange(Math.min(max, Math.max(min, v)));
    setDraft(null);
  };
  const shown = value === 0 && (label === c.commute || label === c.travel) ? c.fromHome : show(value);
  return (
    <div className="stepper">
      <span className="st-l">{label}</span>
      <button type="button" aria-label={`${label} −`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>−</button>
      {draft != null
        ? <input className="st-in" autoFocus aria-label={label} value={draft} inputMode="text"
            onChange={e => setDraft(e.target.value)} onBlur={commit}
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { e.preventDefault(); setDraft(null); } }} />
        : typed
          ? <button type="button" className="st-v" aria-label={`${label}: ${shown}`} title={c.typeIt} onClick={() => setDraft(value ? fmt(value) : '')}>{shown}</button>
          : <b>{shown}</b>}
      <button type="button" aria-label={`${label} +`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>+</button>
    </div>
  );
}

/** Work and study: one choice each (tap again to clear), then their hours and travel, with defaults. */
export function WeekdaySetup({ value, onChange }: { value: DayShape; onChange: (d: DayShape) => void }) {
  const setWork = (kind: WorkKind) => onChange({ ...value, work: value.work?.kind === kind ? undefined : { kind, ...WORK_DEFAULTS[kind] } });
  const setStudy = (kind: StudyKind) => onChange({ ...value, study: value.study?.kind === kind ? undefined : { kind, ...STUDY_DEFAULTS[kind] } });
  const w = value.work, s = value.study;
  const chip = (on: boolean, key: WorkKind | StudyKind, onClick: () => void) => {
    const [, label] = c.options[key];
    return <button key={key} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={onClick}><span className="e"><CatIcon id={key} size={24} /></span>{label}</button>;
  };
  return (
    <div className="lifepick" role="group" aria-label={c.title}>
      <div className="lp-row"><span className="lp-kind">{c.kinds.work}</span>
        {chip(w?.kind === 'fulltime', 'fulltime', () => setWork('fulltime'))}
        {chip(w?.kind === 'parttime', 'parttime', () => setWork('parttime'))}
      </div>
      {w && <div className="lp-detail">
        <Stepper label={c.hours} value={w.hours} step={30} min={60} max={12 * 60} onChange={hours => onChange({ ...value, work: { ...w, hours } })} />
        <Stepper label={c.commute} value={w.commute} step={15} min={0} max={4 * 60} onChange={commute => onChange({ ...value, work: { ...w, commute } })} />
      </div>}
      <div className="lp-row"><span className="lp-kind">{c.kinds.study}</span>
        {chip(s?.kind === 'school', 'school', () => setStudy('school'))}
        {chip(s?.kind === 'uni', 'uni', () => setStudy('uni'))}
      </div>
      {s && <div className="lp-detail">
        <Stepper label={c.classes} value={s.hours} step={30} min={60} max={10 * 60} onChange={hours => onChange({ ...value, study: { ...s, hours } })} />
        <Stepper label={c.travel} value={s.travel} step={15} min={0} max={3 * 60} onChange={travel => onChange({ ...value, study: { ...s, travel } })} />
      </div>}
    </div>
  );
}

/** Regular things like the gym: tap to add, then how long and how often. */
export function RoutineSetup({ value, onChange }: { value: DayShape; onChange: (d: DayShape) => void }) {
  const [draft, setDraft] = useState('');
  const has = (name: string) => value.routines.find(r => r.name.toLowerCase() === name.toLowerCase());
  const toggle = (p: Omit<Routine, 'id'>) => {
    const found = has(p.name);
    onChange({ ...value, routines: found ? value.routines.filter(r => r !== found) : [...value.routines, { id: uid(), ...p }] });
  };
  const edit = (r: Routine, change: Partial<Routine>) => onChange({ ...value, routines: value.routines.map(x => (x === r ? { ...x, ...change } : x)) });
  const custom = value.routines.filter(r => !ROUTINE_PRESETS.some(p => p.name === r.name));
  return (
    <div className="routines">
      <div className="rt-chips">
        {[...ROUTINE_PRESETS, ...custom].map(p => (
          <button key={p.name} type="button" className={has(p.name) ? 'on' : ''} aria-pressed={!!has(p.name)} onClick={() => toggle(p)}>
            <CatIcon id={routineIcon(p.name)} size={16} /> {p.name}
          </button>
        ))}
        <form className="rt-new" onSubmit={e => { e.preventDefault(); if (draft.trim() && !has(draft.trim())) { toggle({ name: (draft.trim()[0].toUpperCase() + draft.trim().slice(1)).slice(0, 30), emoji: '⭐', minutes: 60, perWeek: 1 }); setDraft(''); } }}>
          <input value={draft} onChange={e => setDraft(e.target.value)} placeholder={c.somethingElse} aria-label={c.somethingElse} maxLength={30} />
        </form>
      </div>
      {value.routines.map(r => (
        <div key={r.id} className="rt-row">
          <span className="rt-name"><CatIcon id={routineIcon(r.name)} size={16} /> {r.name}</span>
          <Stepper label={c.howLong} value={r.minutes} step={15} min={15} max={4 * 60} onChange={minutes => edit(r, { minutes })} />
          <Stepper label={c.howOften} value={r.perWeek} step={1} min={1} max={7} show={n => c.perWeek(n)} typed={false} onChange={perWeek => edit(r, { perWeek })} />
        </div>
      ))}
    </div>
  );
}

/**
 * Orca's guess: the room for your list on a weekday and at weekends, how a weekday splits up,
 * and a slider to choose more list time or more rest & fun.
 */
export function DayBar({ shape, onChange }: { shape: DayShape; onChange?: (d: DayShape) => void }) {
  // Two tiles first: free time on a weekday and on a weekend day. Tap one to see how that day splits up and adjust it.
  const [day, setDay] = useState<'weekday' | 'weekend' | null>(null);
  const [open, setOpen] = useState(false);   // what's set aside, part by part
  const share = shape.restShare ?? REST_SHARE;
  const wd = lifeDay(shape, false), we = lifeDay(shape, true);
  const head = <div className="db-head">{c.guessTitle}<Help text={c.guessHelp} label={c.guessTitle} /></div>;
  if (!day) return (
    <div className="daybar">
      {head}
      <div className="db-tiles" aria-live="polite">
        <button type="button" onClick={() => setDay('weekday')}><b>{fmt(wd.room)}</b><span>{c.aWeekday} ›</span></button>
        <button type="button" onClick={() => setDay('weekend')}><b>{fmt(we.room)}</b><span>{c.aWeekend} ›</span></button>
      </div>
    </div>
  );
  const d = day === 'weekday' ? wd : we;
  // Three plain parts: what's already spoken for (grey), your list (mint) and rest & fun (soft mint).
  const taken = ([['work', d.work], ['study', d.study], ['travel', d.travel], ['routines', d.routines], ['everyday', d.everyday], ['chores', d.chores]] as const)
    .filter(([, m]) => m > 0);
  const takenMin = taken.reduce((a, [, m]) => a + m, 0);
  return (
    <div className="daybar">
      <button type="button" className="db-back" onClick={() => setDay(null)}>‹ {c.guessTitle}</button>
      <div className="db-one" aria-live="polite"><b>{fmt(d.room)}</b><span>{day === 'weekday' ? c.aWeekday : c.aWeekend}</span></div>
      <div className="db-track" aria-hidden="true">
        <i className="db-taken" style={{ flexGrow: takenMin }} />
        <i className="db-list" style={{ flexGrow: d.list }} />
        <i className="db-rest" style={{ flexGrow: d.rest }} />
      </div>
      {/* The rows follow the bar, left to right: set aside, your plans, rest & fun */}
      <div className="db-rows">
        <button type="button" className="db-r taken" aria-expanded={open} onClick={() => setOpen(!open)}>
          <i className="db-taken" /><span>{c.takenLabel} <span className={`db-chev ${open ? 'open' : ''}`} aria-hidden="true">›</span>{!open && <small>{c.list_(taken.map(([k]) => c.short[k]))}</small>}</span><b>{fmt(takenMin)}</b>
        </button>
        {open && <div className="db-parts">
          {taken.filter(([k]) => k !== 'everyday' || !onChange).map(([k, m]) => <div key={k} className="db-part"><span>{c.parts[k]}</span><b>{fmt(m)}</b></div>)}
          {onChange && <Stepper label={c.parts.everyday} value={everydayOf(shape)} step={15} min={EVERYDAY_RANGE[0]} max={EVERYDAY_RANGE[1]} onChange={everyday => onChange({ ...shape, everyday })} />}
        </div>}
        <div className="db-r plans"><i className="db-list" /><span>{c.parts.list}</span><b>{fmt(d.list)}</b></div>
        <div className="db-r"><i className="db-rest" /><span>{c.parts.rest}</span><b>{fmt(d.rest)}</b></div>
      </div>
      {onChange && <div className="db-chores">
        <span className="db-share-l">{c.choresTitle}</span>
        <div className="db-chips" role="radiogroup" aria-label={c.choresTitle}>
          {CHORE_CHOICES.map(m => (
            <button key={m} type="button" role="radio" aria-checked={choresOf(shape) === m} className={choresOf(shape) === m ? 'on' : ''}
              onClick={() => onChange({ ...shape, chores: m })}>{m ? fmt(m) : c.choresNone}</button>
          ))}
        </div>
        {choresOf(shape) === 0 && <small className="lp-note">{c.choresNoneHelp}</small>}
      </div>}
      {onChange && <label className="db-share">
        <span className="db-share-l">{c.shareTitle}</span>
        <input type="range" min={REST_RANGE[0] * 100} max={REST_RANGE[1] * 100} step={5} value={Math.round(share * 100)}
          aria-valuetext={c.shareValue(Math.round(share * 100))}
          style={{ ['--p' as string]: `${((share - REST_RANGE[0]) / (REST_RANGE[1] - REST_RANGE[0])) * 100}%` }}
          onChange={e => onChange({ ...shape, restShare: Number(e.target.value) / 100 })} />
        <span className="db-share-ends" aria-hidden="true"><span>{c.moreList}</span><span>{c.moreRest}</span></span>
      </label>}
    </div>
  );
}
