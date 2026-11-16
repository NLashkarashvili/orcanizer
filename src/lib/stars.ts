const STAR = '<svg viewBox="0 0 10 10" width="100%" height="100%"><path d="M5 0 C 5.6 3.6, 6.4 4.4, 10 5 C 6.4 5.6, 5.6 6.4, 5 10 C 4.4 6.4, 3.6 5.6, 0 5 C 3.6 4.4, 4.4 3.6, 5 0 Z" fill="currentColor"/></svg>';
const COLORS = ['var(--gold)', 'var(--phial-light)', '#FFFFFF', 'var(--gold)'];

/** Little stars stirred up from a point, drifting up and out like sparkles in the water. Purely decorative. */
export function stars(x: number, y: number, n = 12) {
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < n; i++) {
    const bit = document.createElement('i');
    bit.className = 'starbit';
    bit.innerHTML = STAR;
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3, dist = 30 + Math.random() * 60, size = 8 + Math.random() * 9;
    bit.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;color:${COLORS[i % COLORS.length]};` +
      `--dx:${Math.cos(angle) * dist}px;--dy:${Math.sin(angle) * dist}px;--r:${(Math.random() - 0.5) * 180}deg;animation-delay:${Math.random() * 0.15}s`;
    document.body.appendChild(bit);
    setTimeout(() => bit.remove(), 1400);
  }
}
