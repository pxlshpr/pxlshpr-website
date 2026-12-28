// A slider through all the days: every month is a small stack of its apps' colours, and the ship is what you hold.
import { apps, el, iso, date, record, said, isDark, onTheme, still, MONTHS } from './base.js';
const DAY = 864e5, utc = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
export async function slide(box, G) {
  if (!G.all.length) return;
  const first = new Date(+G.all[0].slice(0, 4), 0, 1), span = Math.round((utc(date(G.all.at(-1))) - utc(first)) / DAY), words = {};
  const day = n => { const d = new Date(first); d.setDate(d.getDate() + n); return iso(d); }, num = d => Math.round((utc(date(d)) - utc(first)) / DAY);
  const c = el('canvas'), ship = Object.assign(new Image(), { src: '/ship/ship.svg', alt: '', width: 45, height: 48, draggable: false }), held = el('div', 'held', ship), rail = el('div', 'rails', c, held);
  const range = Object.assign(el('input'), { type: 'range', min: 0, max: span, step: 1 }); range.ariaLabel = 'Slide through all the days';
  const play = el('button', 'go second tint', 'Fly through it'); play.type = 'button';
  const when = el('b', 'hj'), what = el('p'), say = el('div', 'saying', when, what), ends = el('div', 'ends soft', ...Array.from({ length: +G.all.at(-1).slice(0, 4) - first.getFullYear() + 1 }, (_, i) => { const e = el('span', '', String(first.getFullYear() + i)); e.style.left = num(`${first.getFullYear() + i}-01-01`) / span * 100 + '%'; return e; }));
  box.append(say, rail, ends, range, play); box.hidden = false;

  // the months, drawn in small square pixels
  const months = {}; let most = 1;
  const draw = () => {
    const w = rail.clientWidth, h = 60, r = Math.min(3, devicePixelRatio || 1), g = c.getContext('2d'), keys = Object.keys(months), W = w / keys.length, u = 3;
    c.width = w * r; c.height = h * r; c.style.height = h + 'px'; g.setTransform(r, 0, 0, r, 0, 0);
    keys.forEach((k, i) => {
      const x = Math.round(i * W * r) / r, x2 = Math.round((i + 1) * W * r) / r - Math.max(1, Math.round(r)) / r; let y = h;
      g.fillStyle = isDark() ? '#3D2B66' : '#45317A'; g.fillRect(x, h - u, x2 - x, u);
      const list = Object.entries(months[k]).sort((a, b) => b[1] - a[1]), sum = list.reduce((a, b) => a + b[1], 0), rows = sum ? Math.max(1, Math.round(Math.sqrt(sum / most) * (h / u))) : 0; let at = 0, done = 0;
      list.forEach(([a, m]) => { done += m; const to = Math.round(rows * done / sum); g.fillStyle = apps[a]?.c || '#888'; g.fillRect(x, y - (to - at) * u, x2 - x, (to - at) * u); y -= (to - at) * u; at = to; });
    });
  };
  for (const d = new Date(first); d <= date(G.all.at(-1)); d.setMonth(d.getMonth() + 1)) months[iso(d).slice(0, 7)] = {};
  for (const d of G.all) for (const [a, m] of Object.entries(G.days[d][0])) { const o = months[d.slice(0, 7)]; o[a] = (o[a] || 0) + m; }
  for (const o of Object.values(months)) most = Math.max(most, Object.values(o).reduce((a, b) => a + b, 0));
  draw(); onTheme(draw); new ResizeObserver(draw).observe(rail);

  let at = span, run = 0, spoke = 0;
  const rest = () => { when.textContent = 'Every day since 2020'; what.textContent = 'Pull the ship, or let it fly.'; };
  const speak = n => { // what got done that day, or the last one that has words
    const d = day(n), t = G.days[d]?.[0], w = words[d.slice(0, 4)]?.[d] || {}, a = t && Object.keys(t).filter(x => x !== 'other').sort((x, y) => t[y] - t[x])[0];
    when.textContent = said(d); what.textContent = !t ? 'A day off.' : !a ? 'On things that aren’t on this site.' : `${apps[a].n}: ${w[a] ? w[a] + '.' : 'at work.'}`;
  };
  const put = (n, mark = true) => { at = Math.max(0, Math.min(span, Math.round(n))); held.style.left = at / span * 100 + '%'; range.value = at; range.setAttribute('aria-valuetext', said(day(at))); if (mark) G.mark(day(at)); };
  const lands = n => { for (let i = 0; i <= span; i++) for (const k of [n - i, n + i]) if (k >= 0 && k <= span && G.days[day(k)]) return k; return span; };
  const land = () => { box.classList.remove('moving'); const n = lands(at); put(n, false); rest(); G.choose(day(n)); };
  const stop = () => { if (run) { run = 0; play.textContent = 'Fly through it'; } };
  const get = () => { for (let y = first.getFullYear(); y <= +G.all.at(-1).slice(0, 4); y++) record(`words-${y}.json`).then(v => { words[y] = v; }); };
  const pull = e => { const b = rail.getBoundingClientRect(); put((e.clientX - b.left) / b.width * span); speak(at); };
  let from; // a finger that goes sideways moves the ship; one that goes up or down scrolls the page
  rail.addEventListener('pointerdown', e => { if (e.button) return; stop(); from = e.clientX; rail.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') e.preventDefault(); });
  rail.addEventListener('pointermove', e => { if (from === undefined || !box.classList.contains('moving') && Math.abs(e.clientX - from) < 4) return; box.classList.add('moving'); pull(e); });
  rail.addEventListener('pointerup', e => { if (from === undefined) return; from = undefined; pull(e); land(); });
  rail.addEventListener('pointercancel', () => { const was = box.classList.contains('moving'); from = undefined; if (was) land(); });
  range.addEventListener('input', () => { stop(); box.classList.add('moving'); put(+range.value); speak(at); }); range.addEventListener('change', land);
  play.onclick = () => {
    if (run) { stop(); return land(); }
    const me = run = performance.now(), start = at > span - 30 ? 0 : at, ms = 34e3 * (span - start) / span; play.textContent = 'Stop here'; box.classList.add('moving'); spoke = 0;
    const f = t => { if (run !== me) return; const p = Math.min(1, Math.max(0, (t - me) / ms)); put(start + (span - start) * p);
      if (t - spoke > 1100) { spoke = t; speak(lands(at)); } p < 1 ? requestAnimationFrame(f) : (stop(), land()); };
    requestAnimationFrame(f);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden && run) { stop(); land(); } });
  G.onChoose(d => { if (from === undefined && !run) put(num(d), false); });
  rest();
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); get(); } }, { rootMargin: '400px' }).observe(box);
}
