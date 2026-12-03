import { useState } from 'react';
import { copy } from '../copy/en';
import {
  lifeDay, REST_RANGE, REST_SHARE, ROUTINE_PRESETS, STUDY_DEFAULTS, WORK_DEFAULTS,
  type DayShape, type Routine, type StudyKind, type WorkKind,
} from '../insights/life';
import { fmt, uid } from '../lib/format';
import { Help } from './Help';

const c = copy.life;

/** Orca mode: do two things at once (read on the commute, a podcast at the gym), so that time also counts for your list. */
function OrcaMode({ on, label, adds, onChange }: { on: boolean; label: string; adds: number; onChange: (on: boolean) => void }) {
  return (
    <div className={`orcamode ${on ? 'on' : ''}`}>
      <button type="button" aria-pressed={on} onClick={() => onChange(!on)}>
        <span className="om-ic" aria-hidden="true">🐋</span>
        <span className="om-txt"><b>{c.orcaModeTitle}</b><small>{on ? c.orcaModeAdds(fmt(adds)) : label}</small></span>
        <span className="om-switch" aria-hidden="true" />
      </button>
      <Help text={c.orcaModeHelp} label={c.orcaModeTitle} />
    </div>
  );
}

/**
 * Read a typed time: "1h 30m", "1:30", "1.5h", "45m". A plain number means hours when the
 * stepper moves in half hours or more, and minutes otherwise. Null if it isn't a time.
 */
export function parseTime(text: string, hoursFirst: boolean): number | null {
  const t = text.trim().toLowerCase().replace(',', '.');
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^(\d+):(\d{1,2})$/))) return +m[1] * 60 + +m[2];
  if ((m = t.match(/^(?:(\d+(?:\.\d+)?)\s*h\w*)?\s*(?:(\d+)\s*m\w*)?$/)) && (m[1] || m[2])) return Math.round((+(m[1] ?? 0)) * 60 + +(m[2] ?? 0));
  if ((m = t.match(/^\d+(?:\.\d+)?$/))) return Math.round(+t * (hoursFirst ? 60 : 1));
  return null;
}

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
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setDraft(null); }} />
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
    const [emoji, label] = c.options[key];
    return <button key={key} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={onClick}><span className="e" aria-hidden="true">{emoji}</span>{label}</button>;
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
        {w.commute > 0 && <OrcaMode on={!!w.double} label={c.orcaModeCommute} adds={w.commute} onChange={double => onChange({ ...value, work: { ...w, double } })} />}
        <div className="lp-yesno"><span>{c.inList}</span>
          <button type="button" className={w.inList ? 'on' : ''} aria-pressed={w.inList} onClick={() => onChange({ ...value, work: { ...w, inList: true } })}>{c.yes}</button>
          <button type="button" className={!w.inList ? 'on' : ''} aria-pressed={!w.inList} onClick={() => onChange({ ...value, work: { ...w, inList: false } })}>{c.no}</button>
        </div>
      </div>}
      <div className="lp-row"><span className="lp-kind">{c.kinds.study}</span>
        {chip(s?.kind === 'school', 'school', () => setStudy('school'))}
        {chip(s?.kind === 'uni', 'uni', () => setStudy('uni'))}
      </div>
      {s && <div className="lp-detail">
        <Stepper label={c.classes} value={s.hours} step={30} min={60} max={10 * 60} onChange={hours => onChange({ ...value, study: { ...s, hours } })} />
        <Stepper label={c.travel} value={s.travel} step={15} min={0} max={3 * 60} onChange={travel => onChange({ ...value, study: { ...s, travel } })} />
        {s.travel > 0 && <OrcaMode on={!!s.double} label={c.orcaModeCommute} adds={s.travel} onChange={double => onChange({ ...value, study: { ...s, double } })} />}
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
            <span aria-hidden="true">{p.emoji}</span> {p.name}
          </button>
        ))}
        <form className="rt-new" onSubmit={e => { e.preventDefault(); if (draft.trim() && !has(draft.trim())) { toggle({ name: draft.trim().slice(0, 30), emoji: '⭐', minutes: 60, perWeek: 1 }); setDraft(''); } }}>
          <input value={draft} onChange={e => setDraft(e.target.value)} placeholder={c.somethingElse} aria-label={c.somethingElse} maxLength={30} />
        </form>
      </div>
      {value.routines.map(r => (
        <div key={r.id} className="rt-row">
          <span className="rt-name"><span aria-hidden="true">{r.emoji}</span> {r.name}</span>
          <Stepper label={c.howLong} value={r.minutes} step={15} min={15} max={4 * 60} onChange={minutes => edit(r, { minutes })} />
          <Stepper label={c.howOften} value={r.perWeek} step={1} min={1} max={7} show={n => c.perWeek(n)} typed={false} onChange={perWeek => edit(r, { perWeek })} />
          <OrcaMode on={!!r.double} label={c.orcaModeRoutine} adds={Math.round(r.minutes * r.perWeek / 7)} onChange={double => edit(r, { double })} />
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
  const d = lifeDay(shape, false), weekend = lifeDay(shape, true).room;
  const parts = [
    [d.workInList ? 'worklist' : 'work', d.work], ['study', d.study], ['travel', d.travel], ['routines', d.routines],
    ['everyday', d.everyday], ['chores', d.chores], ['list', d.list], ['rest', d.rest],
  ] as const;
  const share = shape.restShare ?? REST_SHARE;
  return (
    <div className="daybar">
      <div className="db-head">{c.guessTitle}<Help text={c.guessHelp} label={c.guessTitle} /></div>
      <div className="db-guess" aria-live="polite">
        <div><b>{fmt(d.room)}</b><span>{c.guessWeekday(d.workInList)}</span></div>
        <div><b>{fmt(weekend)}</b><span>{c.guessWeekend}</span></div>
      </div>
      <div className="db-track" aria-hidden="true">
        {parts.map(([k, m]) => m > 0 && <i key={k} className={`db-${k}`} style={{ flexGrow: m }} />)}
      </div>
      <div className="db-legend">
        {parts.map(([k, m]) => m > 0 && <span key={k}><i className={`db-${k}`} />{c.parts[k]}<b>{fmt(m)}</b></span>)}
        {d.doubled > 0 && <span className="db-orca">🐋 {c.orcaModePlus(fmt(d.doubled))}</span>}
      </div>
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
