import { useState } from 'react';
import { Logo } from './Logo';
import { copy } from '../copy/en';
import type { Actions } from '../store/actions';
import type { FeedbackNote } from '../store/types';
import { Orca } from './Orca';
import { OrcaFace } from './OrcaFace';

/** Tap Orca to leave a quick thought. Very light: one tap is enough, text is optional, nothing leaves the device. */
export function OrcaSheet({ notes, actions, onClose, onYou }: { notes: FeedbackNote[]; actions: Actions; onClose: () => void; onYou?: () => void }) {
  const o = copy.orcaSheet;
  const [reaction, setReaction] = useState<FeedbackNote['reaction'] | null>(null);
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [copied, setCopied] = useState(false);

  const save = () => { actions.addFeedback(reaction, text); setSaved(true); setReaction(null); setText(''); };
  const copyAll = async () => {
    const all = notes.map(n => `${new Date(n.ts).toLocaleString()} ${n.reaction ?? ''} ${n.text ?? ''}`.trim()).join('\n');
    try { await navigator.clipboard.writeText(all); setCopied(true); } catch { /* clipboard unavailable */ }
  };

  return (
    <div id="sheet" className="show">
      <div className="scrim" onClick={onClose} />
      <div className="panel orcasheet">
        <div className="os-head"><Orca size={70} pose="rest" /><div><h3>{o.title}</h3><p>{saved ? o.thanks : o.body}</p></div></div>
        {!saved && <>
          <div className="os-reactions">
            {o.reactions.map(([key, face, label]) => (
              <button key={key} className={reaction === key ? 'on' : ''} onClick={() => setReaction(reaction === key ? null : key)}>
                <OrcaFace mood={face} size={34} />{label}
              </button>
            ))}
          </div>
          <textarea value={text} onChange={e => setText(e.target.value)} placeholder={o.placeholder} rows={2} maxLength={1000} />
          <button className="cta" disabled={!reaction && !text.trim()} onClick={save}>{o.save}</button>
        </>}
        {/* Your name, your day, your data: one tap from here */}
        {onYou && <button type="button" className="os-you" onClick={onYou}><Logo size={26} /><span>{copy.tabs.you}</span><small>{o.youHint}</small><i aria-hidden="true">›</i></button>}
        <p className="os-privacy">{o.privacy}</p>
        <div className="os-links">
          {notes.length > 0 && <button onClick={() => setShowNotes(!showNotes)}>{o.notes(notes.length)}</button>}
          <button onClick={onClose}>{o.close}</button>
        </div>
        {showNotes && (
          <div className="os-notes">
            {[...notes].reverse().map(n => (
              <div key={n.id}>{o.reactions.find(r => r[0] === n.reaction)?.[1] ?? '💬'} {n.text ?? ''}<span>{new Date(n.ts).toLocaleDateString()}</span></div>
            ))}
            <button onClick={copyAll}>{copied ? o.copied : o.copyAll}</button>
          </div>
        )}
      </div>
    </div>
  );
}
