// Then and now: two pictures on top of each other, and a line to pull across them.
import { still } from './base.js';
for (const box of document.querySelectorAll('.versus')) {
  const pane = box.querySelector('.pane'), old = pane.querySelector('.old'), range = box.querySelector('input'), when = box.querySelector('.when'), words = box.querySelector('.about');
  let at = 50, hands = false;
  const put = v => { at = Math.max(0, Math.min(100, v)); pane.style.setProperty('--at', at + '%'); range.value = Math.round(at); };
  const glide = (to, ms) => new Promise(done => { const from = at, t0 = performance.now(), f = t => { if (hands) return done(); const p = Math.min(1, Math.max(0, (t - t0) / ms)), e = p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2; put(from + (to - from) * e); p < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
  const pull = e => { const b = pane.getBoundingClientRect(); put((e.clientX - b.left) / b.width * 100); };
  pane.addEventListener('pointerdown', e => { if (e.button) return; hands = true; pane.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') { e.preventDefault(); pull(e); } });
  pane.addEventListener('pointermove', e => { if (pane.hasPointerCapture(e.pointerId)) pull(e); });
  pane.addEventListener('click', pull);
  range.addEventListener('input', () => { hands = true; put(+range.value); });
  // Another version of then: it comes in with the line
  box.querySelectorAll('[name]').forEach(r => r.addEventListener('change', async () => {
    const i = new Image(); i.src = r.dataset.src; try { await i.decode(); } catch {} if (!r.checked) return;
    old.src = i.src; old.alt = when.textContent = r.dataset.when; words.textContent = r.dataset.words;
    if (!still && at < 60) { hands = false; glide(82, 420).then(() => glide(50, 520)); }
  }));
  if (still) put(50); else { put(100); new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); setTimeout(() => glide(28, 1300).then(() => glide(50, 700)), 350); }, { threshold: .45 }).observe(pane); }
}
