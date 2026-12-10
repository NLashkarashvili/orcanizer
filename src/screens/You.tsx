import { useRef, useState, type ReactNode } from 'react';
import { Logo } from '../components/Logo';
import { copy } from '../copy/en';
import { today } from '../lib/dates';
import type { Actions } from '../store/actions';
import { DEMO, fromBackup } from '../store/state';
import type { AppState } from '../store/types';

/** One row in a settings group: icon, title (and a quiet line under it), and what's on the right. */
function Row({ icon, title, sub, right, onClick, href }: {
  icon: string; title: ReactNode; sub?: ReactNode; right?: ReactNode; onClick?: () => void; href?: string;
}) {
  const inner = <>
    <span className="yo-ic" aria-hidden="true">{icon}</span>
    <span className="yo-txt"><b>{title}</b>{sub && <small>{sub}</small>}</span>
    <span className="yo-right">{right ?? <i className="yo-chev" aria-hidden="true">›</i>}</span>
  </>;
  return href ? <a className="yo-row" href={href}>{inner}</a> : <button className="yo-row" onClick={onClick}>{inner}</button>;
}

/** Your Orca: your name, the shape of your days, and your data, which lives only on this device. */
export function You({ state, actions, onSetupDay, onTalk, onBack }: { state: AppState; actions: Actions; onSetupDay: () => void; onTalk?: () => void; onBack?: () => void }) {
  const c = copy.you;
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(state.profile?.name ?? '');
  const [sure, setSure] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const saveName = () => {
    const n = name.trim();
    if (n && n !== state.profile?.name) actions.setName(n); else setName(state.profile?.name ?? '');
    setEditing(false);
  };

  const download = () => {
    const blob = new Blob([JSON.stringify({ app: 'orcanizer', version: 2, saved: Date.now(), state }, null, 1)], { type: 'application/json' });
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
      {onBack && <button className="lookback-back" onClick={onBack}>‹ {copy.tabs.today}</button>}
      <div className="yo-hero">
        <Logo size={64} />
        <div><h2>{c.title}</h2><p>{c.lead(state.profile?.name ?? '')}</p></div>
      </div>
      {onTalk && <button type="button" className="yo-talk" onClick={onTalk}>💬 {copy.orcaSheet.open}</button>}

      <div className="yo-group">
        {editing ? (
          <div className="yo-row edit">
            <span className="yo-ic" aria-hidden="true">✏️</span>
            <input autoFocus aria-label={c.nameLabel} value={name} maxLength={40} autoComplete="given-name"
              onChange={e => setName(e.target.value)} onBlur={saveName} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
            <button className="yo-done" onMouseDown={e => e.preventDefault()} onClick={saveName}>{c.done}</button>
          </div>
        ) : (
          <Row icon="✏️" title={c.nameLabel} right={<span className="yo-val">{state.profile?.name}</span>} onClick={() => setEditing(true)} />
        )}
        <Row icon="🗓️" title={c.daysTitle} sub={c.daysBody} onClick={onSetupDay} />
      </div>

      {!DEMO && <>
        <h3 className="yo-head">{c.dataTitle}</h3>
        <div className="yo-group">
          <Row icon="💾" title={c.saveCopy} sub={c.saveCopySub} onClick={download} />
          <Row icon="📂" title={c.bringBack} sub={c.bringBackSub} onClick={() => file.current?.click()} />
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={e => restore(e.target.files?.[0])} />
        </div>
        {msg && <p className="yo-foot" role="status">{msg}</p>}
      </>}

      <div className="yo-group">
        {DEMO
          ? <Row icon="🎬" title={c.leaveDemo} sub={c.inDemo} href="./" />
          : <Row icon="🎬" title={c.demo} sub={c.demoSub} href="./?demo" />}
      </div>

      {!DEMO && (sure ? (
        <div className="yo-group yo-sure" role="alertdialog" aria-label={c.reset}>
          <b>{c.resetAsk}</b>
          <p>{c.resetBody}</p>
          <div className="yo-btns">
            <button className="yo-cancel" onClick={() => setSure(false)}>{c.cancel}</button>
            <button className="yo-danger" onClick={() => actions.startFresh()}>{c.resetYes}</button>
          </div>
        </div>
      ) : (
        <div className="yo-group"><button className="yo-row yo-reset" onClick={() => setSure(true)}>{c.reset}</button></div>
      ))}

      <p className="yo-foot center">🔒 {c.privacy}</p>
    </div>
  );
}
