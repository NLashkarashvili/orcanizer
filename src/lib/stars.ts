const STAR = '<svg viewBox="0 0 10 10" width="100%" height="100%"><path d="M5 0 C 5.6 3.6, 6.4 4.4, 10 5 C 6.4 5.6, 5.6 6.4, 5 10 C 4.4 6.4, 3.6 5.6, 0 5 C 3.6 4.4, 4.4 3.6, 5 0 Z" fill="currentColor"/></svg>';
const PALETTES = {
  silver: { colors: ['var(--silver)', 'var(--silver-2)', 'var(--silver)'], glow: 'var(--silver-glow)' },
  gold: { colors: ['var(--gold)', '#FFE7A0', '#FFD45C'], glow: 'rgba(255,190,70,.75)' },
};

/** A few gentle sparkles (silvery, or warm gold for fire) stirred up from a point, drifting softly upwards. Purely decorative. */
export function stars(x: number, y: number, n = 8, tone: keyof typeof PALETTES = 'silver') {
  const { colors, glow } = PALETTES[tone];
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < n; i++) {
    const bit = document.createElement('i');
    bit.className = 'starbit';
    bit.innerHTML = STAR;
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3, dist = 22 + Math.random() * 40, size = 6 + Math.random() * 7;
    bit.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;color:${colors[i % colors.length]};filter:drop-shadow(0 0 3px ${glow});` +
      `--dx:${Math.cos(angle) * dist}px;--dy:${Math.sin(angle) * dist}px;--r:${(Math.random() - 0.5) * 180}deg;animation-delay:${Math.random() * 0.3}s`;
    document.body.appendChild(bit);
    setTimeout(() => bit.remove(), 2000);
  }
}
