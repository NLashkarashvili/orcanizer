import { useEffect, useState } from 'react';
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

  useEffect(() => {   // Esc closes it, like tapping outside
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [onClose]);

  return (
    <div id="sheet" className="show">
      <div className="scrim" onClick={onClose} aria-label={o.close} />
      <div className="panel orcasheet" role="dialog" aria-label={o.title}>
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
        {/* A little Orca swimming by: tap to visit Your Orca */}
        {onYou && <button type="button" className="os-you" onClick={onYou}><span className="os-swim" aria-hidden="true"><Orca size={44} pose="swim" /></span><span>{o.visit}</span><i aria-hidden="true">›</i></button>}
        {/* No Close button: tap outside, swipe the handle's way, or Esc */}
        {notes.length > 0 && <div className="os-links"><button onClick={() => setShowNotes(!showNotes)}>{o.notes(notes.length)}</button></div>}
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
