import { CatIcon } from './CatIcon';
import { TANK_KEY } from '../store/keys';
import { copy, MOODS, PEAK_EMOJI } from '../copy/en';
import { dateKey, today } from '../lib/dates';
import { fmt } from '../lib/format';
import type { DayStats } from '../store/types';
import type { Breakdown } from '../insights/breakdown';
import type { MonthBudget } from '../insights/month';
import { PARTS, type PartOfDay } from '../insights/week';
import { useEffect, useState } from 'react';
import { Orca, Sparkle } from './Orca';

/** Four soft columns: how many things got finished in each part of the day. */
export function DayParts({ parts, peak }: { parts: Record<PartOfDay, number>; peak: PartOfDay | null }) {
  const max = Math.max(1, ...PARTS.map(p => parts[p]));
  const total = PARTS.reduce((a, p) => a + parts[p], 0);
  return (
    <div className="dayparts">
      <div className="dp-title">{copy.week.parts.title}</div>
      <div className="dp-sub">{copy.week.parts.sub}</div>
      <div className="dp-row">
        {PARTS.map(p => (
          <div key={p} className={`dp ${p === peak ? 'peak' : ''}`} tabIndex={0} aria-label={`${copy.week.parts.names[p]}, ${copy.week.parts.hours[p]}: ${parts[p]}`}
            data-tip={`${copy.week.parts.names[p]} · ${copy.week.parts.hours[p]}`}>
            <span className="dp-e" aria-hidden="true">{PEAK_EMOJI[p]}</span>
            <div className="dp-track"><i style={{ width: `${(parts[p] / max) * 100}%` }} /></div>
            <span className="dp-n">{parts[p]}</span>
          </div>
        ))}
      </div>
      <div className="dp-note">{total ? (peak ? copy.week.parts.peak(peak) : '') : copy.week.parts.empty}</div>
    </div>
  );
}

/** The tank's last state, kept for this browser session only (no app data involved). */
const TANK_MEMORY = TANK_KEY;
function readTankMemory(): { left: number; level: number } | null {
  try { return JSON.parse(sessionStorage.getItem(TANK_MEMORY) ?? 'null'); } catch { return null; }
}
function writeTankMemory(v: { left: number; level: number }) {
  try { sessionStorage.setItem(TANK_MEMORY, JSON.stringify(v)); } catch { /* not available: no change animation */ }
}

/**
 * Orca's mood in the tank, from how much of the rest of the month is still unplanned:
 * almost all of it → sleepy; a good balance → happy; very little → tired; more planned than fits → puddle.
 */
export type TankMood = 'sleepy' | 'happy' | 'tired' | 'puddle';
export function tankMood(b: MonthBudget): TankMood {
  if (b.unplanned < 0) return 'puddle';
  const share = b.left > 0 ? b.unplanned / b.left : 0;
  // Rest & fun is already set aside in each day's room (the 60/40 rule), so the tank only needs a little slack.
  return share >= 0.8 ? 'sleepy' : share >= 0.15 ? 'happy' : 'tired';
}

/**
 * The month's free time as water in a glass tank, with Orca swimming in it.
 * Plenty of free time: a full, clear tank. Tight month: low water. More planned than fits: a shallow puddle.
 */
export function TimeBudget({ b, hasFixed, onEdit }: { b: MonthBudget; hasFixed?: boolean; onEdit?: () => void }) {
  const m = copy.week.month;
  const over = b.unplanned < 0;
  const mood = tankMood(b);
  // The tank is the whole month. The empty space at the top is time used; the water is time left.
  const share = b.used + b.left > 0 ? b.left / (b.used + b.left) : 0;
  const level = 12 + share * 66;   // % of the tank's height: never fully empty, always room to show what's used
  // Planned work is the top layer of the water: spoken for, but not spent yet. Ticking a task off drains it.
  const plannedShare = b.left > 0 ? Math.min(1, b.planned / b.left) : 1;
  const free = Math.max(0, b.unplanned);
  // Remember what the tank looked like last time, so a change can be shown: the water sinks from there
  // and a little "−1h 30m" floats up.
  const [prev] = useState(() => readTankMemory());
  useEffect(() => { writeTankMemory({ left: b.left, level }); }, [b.left, level]);
  const spent = prev && prev.left - b.left >= 5 ? prev.left - b.left : 0;
  return (
    <div className="budgetcard">
      <div className="bc-title">{m.budgetTitle}</div>
      <div className="bc-big">{m.left(b.left)}</div>
      <div className={`bc-sub ${over ? 'over' : ''}`}>{over ? m.over(-b.unplanned) : m.daysLeft(b.daysLeft, b.label)}</div>
      <div className={`tank ${mood}`} role="img"
        aria-label={`${m.used} ${m.hours(b.used)}, ${m.planned} ${m.hours(b.planned)}, ${m.free} ${m.hours(free)}`}>
        {b.used > 0 && <span className="tank-lbl tl-used">{m.used} <b>{m.hours(b.used)}</b></span>}
        <div className={`tank-water ${spent ? 'sinking' : ''}`}
          style={{ height: `${level}%`, ['--from' as string]: `${prev?.level ?? 0}%`, ['--free' as string]: `${(1 - plannedShare) * 100}%` }}>
          {b.planned > 0 && <span className="tank-planned" style={{ height: `${plannedShare * 100}%` }}>
            <span className="tank-lbl tl-planned">{m.planned} <b>{m.hours(b.planned)}</b></span>
          </span>}
          <svg className="tank-surface" viewBox="0 0 600 12" preserveAspectRatio="none" aria-hidden="true">
            <path d={`M0 6 ${Array.from({ length: 40 }, (_, i) => `Q ${i * 15 + 7.5} ${i % 2 ? 11 : 1} ${(i + 1) * 15} 6`).join(' ')} V 12 H 0 Z`} />
          </svg>
          <span className="tank-bubble t1" /><span className="tank-bubble t2" /><span className="tank-bubble t3" />
          {spent > 0 && <span className="tank-spent">−{fmt(spent)}</span>}
          {!over && <span className="tank-lbl tl-free">{m.free} <b>{m.hours(free)}</b></span>}
          <span className="tank-orca">
            <span className="tank-flip"><Orca size={over ? 40 : 52} pose={mood === 'sleepy' ? 'rest' : 'swim'} sleepy={mood === 'sleepy'} /></span>
            {mood === 'sleepy' && <span className="zzz"><i>z</i><i>z</i><i>z</i></span>}
            {mood === 'happy' && <span className="joy"><Sparkle size={10} /></span>}
            {mood === 'tired' && <span className="sweat" />}
          </span>
        </div>
      </div>
      <div className="bc-note">{m.notes[mood]}</div>
      <div className="bc-room">
        {m.room(b.weekday, b.weekend, b.learned, !!hasFixed)}
        {onEdit && <button className="bc-change" onClick={onEdit}>{m.change}</button>}
      </div>
    </div>
  );
}

/** The month at a glance: one soft dot per day, bigger when more got finished, a star on starred days. */
export function MonthDots({ days, now = new Date() }: { days: Record<string, DayStats>; now?: Date }) {
  const y = now.getFullYear(), m = now.getMonth();
  const count = new Date(y, m + 1, 0).getDate();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;   // Monday-first grid
  const keys = Array.from({ length: count }, (_, i) => dateKey(new Date(y, m, i + 1, 12)));
  const max = Math.max(3, ...keys.map(k => days[k]?.done ?? 0));
  const t = today();
  const letters = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(undefined, { weekday: 'narrow' }));
  return (
    <div className="monthdots">
      <div className="dp-title">{copy.week.monthDots.title}</div>
      <div className="md-grid">
        {letters.map((l, i) => <span key={`l${i}`} className="md-l">{l}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} />)}
        {keys.map(k => {
          const v = days[k], n = v?.done ?? 0;
          const size = n ? 10 + (n / max) * 16 : 6;
          return (
            <span key={k} className={`md-day ${k === t ? 'today' : ''} ${k > t ? 'future' : ''}`}
              title={`${k}: ${n} finished${v?.mood ? `, felt ${MOODS[v.mood - 1][1]}` : ''}`}>
              <i style={{ width: size, height: size, opacity: n ? 1 : 0.35 }} />
            </span>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Where the time went, like a money app: categories (Work, Admin, Health…) largest first, each bar showing
 * the estimate in teal plus extra time as a coral "+51m" or time saved as a dotted "−10m".
 * Tap a category to see its tasks; tap a task to move it to another category or one of your own.
 */
export function TimeBreakdown({ b, onGroup, selected, onSelect, bare, slim }: {
  b: Breakdown; onGroup?: (title: string, name: string | null) => void;
  /** Inside the week card: the rows pick which activity the chart above shows (no title or summary of its own). */
  selected?: string | null; onSelect?: (id: string | null) => void;
  /** Just the activity rows: no title or summary blocks. */
  bare?: boolean;
  /** Calm look for long lists (the logbook): thin bars, the extra time as text beside the total, the biggest few first. */
  slim?: boolean;
}) {
  const t = copy.week.breakdown;
  const [open, setOpen] = useState<string | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  if (!b.items.length) return null;
  // In the week card, the biggest few first; the small ones wait behind "more" so nothing needs long scrolling.
  const TOP = 4;
  const rows = (onSelect || slim) && !all ? b.items.filter((c, i) => i < TOP || c.id === selected) : b.items;
  const span = Math.max(...b.items.map(i => i.minutes + Math.max(0, -(i.balance ?? 0))));
  const longer = Math.min(b.total, Math.max(0, b.balance ?? 0));
  const other = b.total - (b.estimated ?? 0) - (b.balance ?? 0);   // things with no plan to compare with
  // Scaling: a bar's length grows with the square root of its time, so short categories still have room
  // (and longer ones are still longer). Inside a bar, the split is exact: the coral (or striped) part is its
  // true share of that category's time, so +18m on 48m looks big and +18m on 5h looks small.
  const bar = (minutes: number, balance: number | null) => {
    const bal = Math.round(balance ?? 0), over = bal > 5 ? bal : 0, under = bal < -5 ? -bal : 0;
    const whole = minutes + under;
    const len = `${Math.sqrt(Math.max(0, whole) / span) * 100}%`;
    const share = (m: number) => slim ? `max(4px, ${(m / whole) * 100}%)` : `max(34px, ${(m / whole) * 100}%)`;   // never too small to hold its number (slim: no number inside)
    return {
      ok: balance != null && !over && !under,
      track: (
        <span className="bd-track">
          <span className="bd-fill" style={{ width: len }}>
            <i className="est" />
            {over > 0 && <i className="extra" style={{ flexBasis: share(over) }}><b>+{fmt(over)}</b></i>}
            {under > 0 && <i className="saved" style={{ flexBasis: share(under) }}><b>−{fmt(under)}</b></i>}
          </span>
        </span>
      ),
    };
  };
  return (
    <div className={`breakdown ${onSelect && !slim ? 'inweek' : ''} ${slim ? 'slim' : ''}`}>
      {slim && <div className="dp-title">{t.title}</div>}
      {onSelect && (
        <button type="button" className={`bd-all ${!selected ? 'sel' : ''}`} aria-pressed={!selected} onClick={() => { onSelect(null); setOpen(null); }}>
          <span><i aria-hidden="true" />{t.everything}</span><span>{fmt(b.total)}</span>
        </button>
      )}
      {/* the plan, then what it really took: left to right it adds up (plan + other things + longer = time spent) */}
      {!onSelect && !bare && <div className="bd-sum">
        {b.balance != null && b.estimated != null && <div className="bd-block">
          <span className="bd-k">{t.planLabel}</span>
          <b>{fmt(b.estimated)}</b>
          {other > 5 && <span className="bd-s">{t.others(other)}</span>}
        </div>}
        <div className="bd-block">
          <span className="bd-k">{t.usedLabel}</span>
          <b>{fmt(b.total)}</b>
          {b.balance != null && <span className={`bd-s bd-bal ${b.balance > 5 ? 'over' : b.balance < -5 ? 'under' : ''}`}>{t.vsPlan(b.balance)}</span>}
          {/* coral is the part beyond the plan, like the bars below */}
          {longer > 5 && <span className="bd-used-track">
            <i className="est" style={{ width: `${(1 - longer / b.total) * 100}%` }} />
            <i className="extra" style={{ width: `${(longer / b.total) * 100}%` }} />
          </span>}
        </div>
      </div>}
      {rows.map(cat => {
        const isOpen = open === cat.id, main = bar(cat.minutes, cat.balance);
        return (
          <div key={cat.id} className={`bd-item ${isOpen ? 'open' : ''} ${onSelect && selected === cat.id ? 'sel' : ''}`}>
            <button className="bd-row" aria-expanded={isOpen} onClick={() => { setOpen(isOpen ? null : cat.id); setMoving(null); onSelect?.(isOpen ? null : cat.id); }}>
              <span className="bd-label"><span className="bd-emoji"><CatIcon id={cat.id} /></span> {cat.name}{!slim && <em> · {cat.tasks.length}</em>}</span>
              <span className="bd-time">{fmt(cat.minutes)}{slim && (cat.balance ?? 0) > 5 && <b className="over"> +{fmt(Math.round(cat.balance!))}</b>}{main.ok && <span className="bal ok">{t.onTime}</span>}<span className="bd-chev" aria-hidden="true">›</span></span>
              {main.track}
            </button>
            {isOpen && <div className="bd-tasks">
              {cat.tasks.map(line => {
                const bal = Math.round(line.balance ?? 0);
                return (
                  <div key={(line.alongside ? '🐋' : '') + line.label} className="bd-task">
                    <button className="bd-tline" disabled={!onGroup || line.alongside} aria-expanded={moving === line.label}
                      onClick={() => setMoving(moving === line.label ? null : line.label)}>
                      <span>{line.goalEmoji ? `${line.goalEmoji} ` : ''}{line.alongside ? <>🐋 {t.during(line.label)}</> : line.label}{line.count > 1 ? <em> ×{line.count}</em> : null}</span>
                      <span className="bd-tmin">{fmt(line.minutes)}{bal > 5 ? <b className="over"> +{fmt(bal)}</b> : bal < -5 ? <b className="under"> −{fmt(-bal)}</b> : null}</span>
                    </button>
                    {moving === line.label && onGroup && (
                      <MovePicker current={cat.id} choices={b.choices}
                        onPick={name => { onGroup(line.label, name); setMoving(null); }} />
                    )}
                  </div>
                );
              })}
              {onGroup && cat.tasks.some(l => !l.alongside) && <div className="bd-hint">{t.hint}</div>}
            </div>}
          </div>
        );
      })}
      {(onSelect || slim) && b.items.length > rows.length && (
        <button type="button" className="bd-more" onClick={() => setAll(true)}>{t.more(b.items.length - rows.length)}</button>
      )}
    </div>
  );
}

/** Move a task to another category, or a new one of your own. Chips, no dropdowns. */
function MovePicker({ current, choices, onPick }: { current: string; choices: Breakdown['choices']; onPick: (name: string | null) => void }) {
  const t = copy.week.breakdown;
  const [draft, setDraft] = useState('');
  return (
    <div className="bd-pick">
      <span className="bd-pick-l">{t.moveTo}</span>
      {choices.filter(c => c.id !== current).map(c => (
        <button key={c.id} className="gchip" onClick={() => onPick(c.name)}><CatIcon id={c.id} size={15} /> {c.name}</button>
      ))}
      <form className="bd-new" onSubmit={e => { e.preventDefault(); if (draft.trim()) onPick(draft); }}>
        <input value={draft} onChange={e => setDraft(e.target.value)} placeholder={t.newGroup} maxLength={40} aria-label={t.newGroup} />
        {draft.trim() && <button type="submit" className="gchip on">{t.add}</button>}
      </form>
    </div>
  );
}
