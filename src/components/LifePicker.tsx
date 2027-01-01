import { CatIcon, routineIcon } from './CatIcon';
import { useState } from 'react';
import { copy } from '../copy/en';
import {
  CHORES_MAX, choresOf, EVERYDAY_RANGE, everydayOf, lifeDay, REST_RANGE, REST_SHARE, ROUTINE_PRESETS, STUDY_DEFAULTS, WORK_DEFAULTS,
  type DayShape, type Routine, type StudyKind, type WorkKind,
} from '../insights/life';
import { clamp, fmt, parseTime, sum, uid } from '../lib/format';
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
 * Orca's guess of your own time: a weekday or a weekend day, what's set aside before it
 * (opens to change any part), and a bar to drag between plans and rest & fun.
 */
export function DayBar({ shape, onChange }: { shape: DayShape; onChange: (d: DayShape) => void }) {
  const [weekend, setWeekend] = useState(false);
  const [open, setOpen] = useState(false);
  const share = shape.restShare ?? REST_SHARE;
  const days = { weekday: lifeDay(shape, false), weekend: lifeDay(shape, true) };
  const d = weekend ? days.weekend : days.weekday;
  const parts = ([['work', d.work], ['study', d.study], ['travel', d.travel], ['routines', d.routines], ['everyday', d.everyday], ['chores', d.chores]] as const)
    .filter(([, m]) => m > 0);
  const { work, study } = shape;
  const plans = Math.round((1 - share) * 100);
  return (
    <div className="daybar">
      <div className="db-head">{c.guessTitle}<Help text={c.guessHelp} label={c.guessTitle} /></div>
      <p className="db-hint">{c.tapHint}</p>
      <div className="db-tiles" role="group" aria-label={c.guessTitle}>
        {([false, true] as const).map(w => {
          const x = w ? days.weekend : days.weekday;
          return <button key={String(w)} type="button" className={w === weekend ? 'on' : ''} aria-pressed={w === weekend} onClick={() => setWeekend(w)}>
            <b>{fmt(x.list + x.rest)}</b><span>{w ? c.aWeekend : c.aWeekday}</span>
          </button>;
        })}
      </div>

      {/* Why it's that much: what the day keeps first */}
      <button type="button" className="db-aside" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{c.setAside(fmt(sum([...parts], ([, m]) => m)), parts.map(([k]) => c.short[k]))}</span>
        <b>{open ? c.done : c.change}</b>
      </button>
      {open && <div className="db-parts">
        {!weekend && work && <>
          <Stepper label={c.parts.work} value={work.hours} step={30} min={60} max={12 * 60} onChange={hours => onChange({ ...shape, work: { ...work, hours } })} />
          <Stepper label={c.commute} value={work.commute} step={15} min={0} max={4 * 60} onChange={commute => onChange({ ...shape, work: { ...work, commute } })} />
        </>}
        {!weekend && study && <>
          <Stepper label={c.parts.study} value={study.hours} step={30} min={60} max={10 * 60} onChange={hours => onChange({ ...shape, study: { ...study, hours } })} />
          <Stepper label={work ? c.studyTravel : c.travel} value={study.travel} step={15} min={0} max={3 * 60} onChange={travel => onChange({ ...shape, study: { ...study, travel } })} />
        </>}
        {d.routines > 0 && <div className="db-part"><span>{c.parts.routines}<small>{c.routinesNote}</small></span><b>{fmt(d.routines)}</b></div>}
        <Stepper label={c.parts.everyday} value={everydayOf(shape)} step={15} min={EVERYDAY_RANGE[0]} max={EVERYDAY_RANGE[1]} onChange={everyday => onChange({ ...shape, everyday })} />
        <Stepper label={c.parts.chores} value={choresOf(shape)} step={30} min={0} max={CHORES_MAX} show={m => (m ? fmt(m) : c.choresNone)} onChange={chores => onChange({ ...shape, chores })} />
        {choresOf(shape) === 0 && <small className="lp-note">{c.choresNoneHelp}</small>}
      </div>}

      <div className="db-split" aria-live="polite">
        <span className="db-plans">{c.parts.list}<b>{fmt(d.list)}</b></span>
        <span className="db-restful">{c.parts.rest}<b>{fmt(d.rest)}</b></span>
      </div>
      {/* The whole bar is your own time; it stops before either side gets too small */}
      <input className="db-drag" type="range" min={0} max={100} step={5} value={plans} aria-label={c.shareTitle} aria-valuetext={c.shareValue(fmt(d.list), fmt(d.rest))}
        style={{ ['--p' as string]: plans / 100 }}
        onChange={e => onChange({ ...shape, restShare: clamp(100 - Number(e.target.value), REST_RANGE[0] * 100, REST_RANGE[1] * 100) / 100 })} />
    </div>
  );
}
