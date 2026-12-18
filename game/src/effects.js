// Presentation juice kept apart from the rules: floating damage numbers,
// spark particles, screen shake and the slide a card makes from hand to
// shrine. Effects never change game state; they only celebrate it.

export function makeEffects() {
  return { floaters: [], particles: [], ghosts: [], shake: 0, banner: null };
}

export function addFloater(fx, x, y, text, color, size = 34) {
  fx.floaters.push({ x, y, text, color, size, t: 0, life: 1.25 });
}

export function burst(fx, x, y, color, count = 22) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + (i % 5) * 0.13;
    const speed = 60 + (i % 7) * 26;
    fx.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      color, t: 0, life: 0.7 + (i % 4) * 0.12, r: 2 + (i % 3),
    });
  }
}

/** A translucent copy of a played card gliding from hand to its shrine. */
export function addGhost(fx, card, fromRect, toRect) {
  fx.ghosts.push({ card, from: fromRect, to: toRect, t: 0, life: 0.42 });
}

export function showBanner(fx, text, color) {
  fx.banner = { text, color, t: 0, life: 1.6 };
}

export function addShake(fx, amount) {
  fx.shake = Math.max(fx.shake, amount);
}

export function stepEffects(fx, dt) {
  for (const listName of ['floaters', 'particles', 'ghosts']) {
    const list = fx[listName];
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const item = list[i];
      item.t += dt;
      if (listName === 'floaters') item.y -= 44 * dt;
      if (listName === 'particles') {
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        item.vy += 190 * dt;
      }
      if (item.t >= item.life) list.splice(i, 1);
    }
  }
  if (fx.banner) {
    fx.banner.t += dt;
    if (fx.banner.t >= fx.banner.life) fx.banner = null;
  }
  fx.shake = Math.max(0, fx.shake - dt * 26);
}

export function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}
