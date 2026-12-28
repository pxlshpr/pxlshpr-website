import { ago, still, record, said, el, MONTHS } from './base.js'; import { grid } from './days.js'; import { day } from './day.js';
const main = document.querySelector('main'), app = main.dataset.app;
document.querySelectorAll('[data-ago]').forEach(e => e.textContent = ago(e.dataset.ago));

/* The ride: the ship flies the line from the first day to now, once, and then waits to be sent somewhere */
const ride = document.querySelector('.ride'), flyer = ride.querySelector('.flyer'), stops = [...ride.querySelectorAll('li')], here = ride.querySelector('.here') || stops.at(-1);
const x = li => li.offsetLeft + (li.classList.contains('big') ? 12 : 12); let at = x(stops[0]), run = 0, hands = false;
const put = (v, follow) => { at = v; flyer.style.setProperty('--x', v + 'px'); if (follow) ride.scrollLeft = v - ride.clientWidth * .42; };
const fly = (to, ms, follow) => { const from = at, me = ++run, t0 = performance.now(); flyer.firstChild.style.rotate = to < from ? '180deg' : ''; const f = t => { if (me !== run) return; const p = Math.min(1, (t - t0) / ms), e = p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2; put(from + (to - from) * e, follow && !hands); if (p < 1) requestAnimationFrame(f); else flyer.firstChild.style.rotate = ''; }; requestAnimationFrame(f); };
if (still) put(x(here), true); else {
  put(at); new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); setTimeout(() => fly(x(here), Math.min(5200, 900 + stops.indexOf(here) * 260), true), 350); }, { threshold: .5 }).observe(ride);
  for (const n of ['pointerdown', 'wheel', 'touchstart']) ride.addEventListener(n, () => hands = true, { passive: true });
}
stops.forEach(s => s.addEventListener('click', () => { hands = true; still ? put(x(s)) : fly(x(s), 700); }));

/* Pictures, large, and colours, copied */
const box = document.querySelector('dialog'), big = box.querySelector('img');
document.querySelectorAll('[data-big]').forEach(b => b.onclick = () => { const i = b.querySelector('img'); big.src = b.dataset.big; big.alt = i.alt; big.width = i.getAttribute('width'); big.height = i.getAttribute('height'); box.showModal(); box.scrollTop = 0; });
box.onclick = () => box.close();
document.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); const w = b.textContent; b.textContent = 'copied'; setTimeout(() => b.textContent = w, 1100); } catch {} });

/* Its own days */
const days = document.getElementById('day');
const step = (d, n) => G.all[G.all.indexOf(d) + n]; step.go = d => G.choose(d);
const G = await grid(document.getElementById('years'), { only: app, pick: d => day(days, d, { days: G.days, only: app, step: G.all.includes(d) ? step : null }) });
if (G.all.length) {
  const [y, m, d] = G.all[0].split('-').map(Number);
  document.getElementById('tally').textContent = `${G.all.length.toLocaleString('en')} day${G.all.length === 1 ? '' : 's'} of work since ${d} ${MONTHS[m - 1]} ${y}.`; G.choose(G.all.at(-1));
}
