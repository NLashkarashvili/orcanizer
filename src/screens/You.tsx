import { useRef, useState, type ReactNode } from 'react';
import { Orca } from '../components/Orca';
import { CatIcon } from '../components/CatIcon';
import { OrcaTank } from '../components/DayTank';
import { tankFor } from '../insights/plan';
import { copy } from '../copy/en';
import { mondayOf, today } from '../lib/dates';
import type { Actions } from '../store/actions';
import { NATIVE, saveFile } from '../lib/native';
import { getLook, setLook } from '../lib/look';
import { useDismiss } from '../lib/useDismiss';
import { DEMO, forgetStored, fromBackup } from '../store/state';
import type { AppState } from '../store/types';

/** One row in a settings group: icon, title (and a quiet line under it), and what's on the right. */
function Row({ icon, title, sub, right, onClick, href }: {
  icon: string; title: ReactNode; sub?: ReactNode; right?: ReactNode; onClick?: () => void; href?: string;
}) {
  const inner = <>
    <span className="yo-ic" aria-hidden="true"><CatIcon id={icon} size={18} /></span>
    <span className="yo-txt"><b>{title}</b>{sub && <small>{sub}</small>}</span>
    <span className="yo-right">{right ?? <i className="yo-chev" aria-hidden="true">›</i>}</span>
  </>;
  return href ? <a className="yo-row" href={href}>{inner}</a> : <button className="yo-row" onClick={onClick}>{inner}</button>;
}

/** Reset asks in a popup over the screen, so the question and its buttons are always in view. Back, Esc or outside cancels. */
function ResetAsk({ onCancel, onReset }: { onCancel: () => void; onReset: () => void }) {
  const c = copy.you;
  useDismiss(onCancel);
  return (
    <div id="sheet" className="show">
      <div className="scrim" onClick={onCancel} />
      <div className="panel center reset-ask" role="alertdialog" aria-label={c.reset}>
        <b>{c.resetAsk}</b>
        <p>{c.resetBody}</p>
        <div className="yo-btns">
          <button className="yo-cancel" autoFocus onClick={onCancel}>{c.cancel}</button>
          <button className="yo-danger" onClick={onReset}>{c.resetYes}</button>
        </div>
      </div>
    </div>
  );
}

/** Your Orca: your name, the shape of your days, and your data, which lives only on this device. */
export function You({ state, actions, onSetupDay, onNote }: { state: AppState; actions: Actions; onSetupDay: () => void; onNote?: () => void }) {
  const c = copy.you;
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(state.profile?.name ?? '');
  const [look, pickLook] = useState(getLook);
  const [sure, setSure] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  // How's your Orca doing: today's or this week's (Monday on, like Your Week) free time as a tank, just for fun
  const [span, setSpan] = useState<'day' | 'week'>('day');
  const tank = tankFor(state, span === 'day' ? today() : mondayOf(today()));

  const saveName = () => {
    const n = name.trim();
    if (n && n !== state.profile?.name) actions.setName(n); else setName(state.profile?.name ?? '');
    setEditing(false);
  };

  const download = async () => {
    const backup = JSON.stringify({ app: 'orcanizer', version: 2, saved: Date.now(), state }, null, 1);
    if (NATIVE) {
      // The time is in the name too: the phone won't replace a file left by an earlier install of the app.
      const where = await saveFile(`orcanizer-${today()}-${new Date().toTimeString().slice(0, 8).replaceAll(':', '')}.json`, backup);
      setMsg(where === 'documents' ? c.savedInDocuments : where === 'shared' ? null : c.notSaved);
      return;
    }
    const blob = new Blob([backup], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `orcanizer-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg(c.savedCopy);
  };

  const restore = async (f: File | undefined) => {
    if (!f) return;
    const next = fromBackup(await f.text().catch(() => ''));
    if (file.current) file.current.value = '';
    if (!next) { setMsg(c.notACopy); return; }
    if (!confirm(c.restoreAsk)) return;
    actions.replaceAll(next);
    setName(next.profile?.name ?? ''); setMsg(c.restored);
  };

  return (
    <div className="yo">
      <div className="yo-hero">
        <Orca size={76} pose="rest" />
        <h2>{c.title}</h2>
      </div>

      <div className="yo-tank">
        <div className="yt-head">
          <b>{c.doing}</b>
          <div className="seg" role="tablist">
            {(['day', 'week'] as const).map(v => (
              <button key={v} role="tab" aria-selected={span === v} className={span === v ? 'on' : ''} onClick={() => setSpan(v)}>{c.spans[v]}</button>
            ))}
          </div>
        </div>
        <OrcaTank room={tank.room} done={tank.done} toGo={tank.toGo} />
      </div>

      <div className="yo-group">
        {editing ? (
          <div className="yo-row edit">
            <span className="yo-ic" aria-hidden="true"><CatIcon id="pencil" size={18} /></span>
            <input autoFocus aria-label={c.nameLabel} value={name} maxLength={40} autoComplete="given-name"
              onChange={e => setName(e.target.value)} onBlur={saveName} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
            <button className="yo-done" onMouseDown={e => e.preventDefault()} onClick={saveName}>{c.done}</button>
          </div>
        ) : (
          <Row icon="pencil" title={c.nameLabel} right={<span className="yo-val">{state.profile?.name}</span>} onClick={() => setEditing(true)} />
        )}
        <Row icon="calendar" title={c.daysTitle} onClick={onSetupDay} />
        <Row icon="look" title={c.lookTitle} right={<span className="yo-val">{c.looks[look]}</span>} onClick={() => { const next = look === 'dark' ? 'light' : 'dark'; setLook(next); pickLook(next); }} />
      </div>

      {!DEMO && <>
        <h3 className="yo-head">{c.dataTitle}</h3>
        <div className="yo-group">
          <Row icon="save" title={c.saveCopy} onClick={download} />
          <Row icon="restore" title={c.bringBack} onClick={() => file.current?.click()} />
          {/* In the Android app any file can be picked (it's checked after): some phones grey out .json files otherwise */}
          <input ref={file} type="file" accept={NATIVE ? undefined : 'application/json,.json'} hidden onChange={e => restore(e.target.files?.[0])} />
        </div>
        {msg && <p className="yo-foot" role="status">{msg}</p>}
      </>}

      {/* The demo is only for showing the app; inside it, a way back out */}
      {DEMO && <div className="yo-group"><Row icon="restore" title={c.leaveDemo} sub={c.inDemo} href="./" /></div>}

      {/* Your thoughts on the app: its own little group, before Reset */}
      {onNote && <div className="yo-group"><Row icon="note" title={c.tellOrca} onClick={onNote} /></div>}

      {!DEMO && <div className="yo-group"><button className="yo-row yo-reset" onClick={() => setSure(true)}>{c.reset}</button></div>}

      {sure && <ResetAsk onCancel={() => setSure(false)} onReset={() => { const ok = forgetStored(); actions.startFresh(); if (!ok) alert(c.resetIncomplete); }} />}

    </div>
  );
}
