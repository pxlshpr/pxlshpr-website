// A small drawing that belongs to a section: it takes the section's colours,
// keeps its own clock, and only runs while it can be seen.
import { fit, loop, still } from './draw.js';

export function palette(el) {
  const c = getComputedStyle(el), v = n => c.getPropertyValue(n).trim();
  return { ground: v('--ground'), panel: v('--panel'), ink: v('--ink'), soft: v('--psoft') || v('--soft'), line: v('--pline') || v('--line'), hue: v('--hue') };
}

// draw(g, { C, T, dt }) works in a box `w` wide and `h` high, whatever the screen.
export function scene(host, w, h, draw, { max = 1.6, seen } = {}) {
  const canvas = host.querySelector('canvas') || host.appendChild(document.createElement('canvas'));
  let g, W = 0, z = 1, C = palette(host), T = 0, first = true;
  const paint = dt => { if (!W) return; g.clearRect(0, 0, W, h * z); g.save(); g.translate((W - w * z) / 2, 0); g.scale(z, z); draw(g, { C, T, dt }); g.restore(); };
  const size = () => { W = host.clientWidth; if (!W) return; z = Math.min(W / w, max); g = fit(canvas, W, Math.round(h * z)); paint(0); };
  new ResizeObserver(size).observe(host); size();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => requestAnimationFrame(() => { C = palette(host); paint(0); }));
  if (seen) new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); seen(); } }, { threshold: .55 }).observe(host);
  const run = loop(host, dt => { T += dt; paint(dt); first = false; });
  return { paint, kick: run.kick, get first() { return first; } };
}

// Buttons where one is chosen. Calls back with the value of the one tapped.
export function choose(host, fn, attr = 'aria-pressed') {
  const all = [...host.querySelectorAll('button')];
  const set = v => all.forEach(b => b.setAttribute(attr, String(b.value === v)));
  all.forEach(b => b.addEventListener('click', () => { set(b.value); fn(b.value); }));
  return set;
}
export { still };
