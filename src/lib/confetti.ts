const COLORS = ['var(--mint)', 'var(--sky)', 'var(--silver)', 'var(--silver-2)'];   // the app's sea and silver

/** A small burst of confetti from a screen point. Purely decorative. */
export function confetti(x = innerWidth / 2, y = innerHeight / 2, n = 18) {
  for (let i = 0; i < n; i++) {
    const bit = document.createElement('i');
    bit.className = 'bit';
    const angle = Math.random() * Math.PI * 2, dist = 50 + Math.random() * 90;
    bit.style.cssText = `left:${x}px;top:${y}px;background:${COLORS[i % COLORS.length]};` +
      `--dx:${Math.cos(angle) * dist}px;--dy:${Math.sin(angle) * dist + 40}px;--r:${Math.random() * 540}deg`;
    document.body.appendChild(bit);
    setTimeout(() => bit.remove(), 950);
  }
}
