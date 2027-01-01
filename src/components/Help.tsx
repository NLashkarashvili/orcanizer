import { useEffect, useRef, useState } from 'react';

/** A small "?" that explains something: shows on hover, and on tap for phones. Tapping it again, or anywhere else, closes it. */
export function Help({ text, label }: { text: string; label: string }) {
  const [tapped, setTapped] = useState(false);
  const [hover, setHover] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const open = tapped || hover;

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (ref.current?.contains(e.target as Node)) return;
      setTapped(false);
      setHover(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  // The pointer is still over the "?" on the second tap, so closing has to end the hover too
  const tap = () => {
    if (tapped) setHover(false);
    setTapped(!tapped);
  };

  return (
    <span className="help" ref={ref} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <button type="button" className="help-q" aria-label={label} aria-expanded={open} onClick={tap}>?</button>
      {open && <span className="help-tip" role="tooltip">{text}</span>}
    </span>
  );
}
