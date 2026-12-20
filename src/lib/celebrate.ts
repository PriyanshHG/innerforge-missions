const COLORS = ['#a78bfa', '#22d3ee', '#f472b6', '#fbbf24', '#34d399'];

export function celebrate(x: number, y: number, color?: string): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (document.documentElement.dataset.reduceMotion === 'true') return;
  for (let index = 0; index < 16; index += 1) {
    const piece = document.createElement('i');
    const angle = Math.random() * Math.PI * 2;
    const radius = 45 + Math.random() * 80;
    piece.className = 'confetti';
    piece.style.left = `${x}px`;
    piece.style.top = `${y}px`;
    piece.style.background = color || COLORS[index % COLORS.length];
    piece.style.setProperty('--dx', `${Math.cos(angle) * radius}px`);
    piece.style.setProperty('--dy', `${Math.sin(angle) * radius}px`);
    document.body.appendChild(piece);
    window.setTimeout(() => piece.remove(), 950);
  }
}
