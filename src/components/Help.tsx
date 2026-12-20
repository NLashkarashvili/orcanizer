import { useState } from 'react';

/** A small "?" that explains something: shows on hover, and on tap for phones. */
export function Help({ text, label }: { text: string; label: string }) {
  const [tapped, setTapped] = useState(false);
  const [hover, setHover] = useState(false);
  const open = tapped || hover;
  return (
    <span className="help" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <button type="button" className="help-q" aria-label={label} aria-expanded={open} onClick={() => setTapped(t => !t)}>?</button>
      {open && <span className="help-tip" role="tooltip">{text}</span>}
    </span>
  );
}
