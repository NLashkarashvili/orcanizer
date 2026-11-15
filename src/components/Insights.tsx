import { copy, MOODS, PEAK_EMOJI } from '../copy/en';
import { dateKey, today } from '../lib/dates';
import { fmt } from '../lib/format';
import type { DayStats } from '../store/types';
import type { Breakdown } from '../insights/breakdown';
import type { MonthBudget } from '../insights/month';
import { PARTS, type PartOfDay } from '../insights/week';
import { useEffect, useState } from 'react';
import { Crown, Orca, Sparkle } from './Orca';
import { LifePicker } from './LifePicker';
import { isWeekend, type Life } from '../insights/life';

/** Four soft columns: how many things got finished in each part of the day. */
export function DayParts({ parts, peak }: { parts: Record<PartOfDay, number>; peak: PartOfDay | null }) {
  const max = Math.max(1, ...PARTS.map(p => parts[p]));
  const total = PARTS.reduce((a, p) => a + parts[p], 0);
  return (
    <div className="dayparts">
      <div className="dp-title">{copy.week.parts.title}</div>
      <div className="dp-row">
        {PARTS.map(p => (
          <div key={p} className={`dp ${p === peak ? 'peak' : ''}`}>
            <span className="dp-e">{PEAK_EMOJI[p]}</span>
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
const TANK_MEMORY = 'orcanizer-tank-last';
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
  // The 60/40 rule: plan about 60% of your time and keep about 40% free for the unexpected and the spontaneous.
  return share >= 0.8 ? 'sleepy' : share >= 0.4 ? 'happy' : 'tired';
}

/**
 * The month's free time as water in a glass tank, with Orca swimming in it.
 * Plenty of free time: a full, clear tank. Tight month: low water. More planned than fits: a shallow puddle.
 */
export function TimeBudget({ b, life, onLife }: { b: MonthBudget; life?: Life[]; onLife?: (life: Life[]) => void }) {
  const [editing, setEditing] = useState(false);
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
        {m.room(b.perDay, b.learned, !!life?.length && !isWeekend(today()))}
        {onLife && <button className="bc-change" aria-expanded={editing} onClick={() => setEditing(!editing)}>{m.change}</button>}
      </div>
      {editing && onLife && <LifePicker value={life ?? []} onChange={onLife} />}
    </div>
  );
}

/** The month at a glance: one soft dot per day, bigger when more got finished, a crown on crowned days. */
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
              {v?.star && <b className="md-crown"><Crown on size={11} /></b>}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Where the time went: the biggest tasks by time. Each bar shows the estimate in teal,
 * extra time as a coral piece labelled "+51m", or time saved as a dotted ghost labelled "−10m".
 */
export function TimeBreakdown({ b, onGroup }: { b: Breakdown; onGroup?: (title: string, name: string | null) => void }) {
  const t = copy.week.breakdown;
  const [open, setOpen] = useState<string | null>(null);
  if (!b.items.length) return null;
  const span = Math.max(...b.items.map(i => i.minutes + Math.max(0, -(i.balance ?? 0))));
  const pct = (m: number) => `${(Math.max(0, m) / span) * 100}%`;
  return (
    <div className="breakdown">
      <div className="dp-title">{t.title}</div>
      {b.items.map(item => {
        const bal = Math.round(item.balance ?? 0), over = bal > 5 ? bal : 0, under = bal < -5 ? -bal : 0;
        const key = `${item.group ? 'g' : 't'}:${item.label}`, isOpen = open === key;
        const row = <>
          <span className="bd-label">
            {item.group && <span className="bd-folder" aria-hidden="true">🗂️ </span>}
            {item.goalEmoji ? `${item.goalEmoji} ` : ''}{item.label}{item.count > 1 ? <em> ×{item.count}</em> : null}
          </span>
          <span className="bd-time">{fmt(item.minutes)}{item.balance != null && !over && !under && <span className="bal ok">{t.onTime}</span>}</span>
          <span className="bd-track">
            <i className="est" style={{ width: pct(item.minutes - over) }} />
            {over > 0 && <i className="extra" style={{ width: pct(over) }}><b>+{fmt(over)}</b></i>}
            {under > 0 && <i className="saved" style={{ width: pct(under) }}><b>−{fmt(under)}</b></i>}
          </span>
        </>;
        if (!onGroup) return <div key={key} className="bd-row">{row}</div>;
        return (
          <div key={key} className={`bd-item ${isOpen ? 'open' : ''}`}>
            <button className="bd-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : key)}>{row}</button>
            {isOpen && <GroupPicker item={item} names={b.groupNames}
              onPick={(title, name) => { onGroup(title, name); setOpen(null); }} />}
          </div>
        );
      })}
      {b.otherMinutes > 0 && <div className="bd-other">{t.other(fmt(b.otherMinutes))}</div>}
      {b.balance != null && (
        <div className={`bd-overall ${b.balance > 5 ? 'over' : b.balance < -5 ? 'under' : ''}`}>{t.overall(b.balance)}</div>
      )}
      {onGroup && !open && <div className="bd-hint">{t.hint}</div>}
    </div>
  );
}

/** Put a task into one of the user's groups (or a new one), or take tasks out of a group. Chips, no dropdowns. */
function GroupPicker({ item, names, onPick }: {
  item: Breakdown['items'][number]; names: string[]; onPick: (title: string, name: string | null) => void;
}) {
  const t = copy.week.breakdown;
  const [draft, setDraft] = useState('');
  if (item.group) {
    return (
      <div className="bd-pick">
        <span className="bd-pick-l">{t.inGroup}</span>
        {item.titles.map(title => (
          <button key={title} className="gchip" aria-label={t.ungroup(title)} onClick={() => onPick(title, null)}>{title} <b aria-hidden="true">×</b></button>
        ))}
      </div>
    );
  }
  const title = item.titles[0];
  return (
    <div className="bd-pick">
      <span className="bd-pick-l">{t.groupInto}</span>
      {names.map(n => <button key={n} className="gchip" onClick={() => onPick(title, n)}>{n}</button>)}
      <form className="bd-new" onSubmit={e => { e.preventDefault(); if (draft.trim()) onPick(title, draft); }}>
        <input value={draft} onChange={e => setDraft(e.target.value)} placeholder={t.newGroup} maxLength={40} aria-label={t.newGroup} />
        {draft.trim() && <button type="submit" className="gchip on">{t.add}</button>}
      </form>
    </div>
  );
}
