// The grid: a square a day, a canvas a year. A square is five small pixels by five, shared out between the day's apps.
import { apps, chip, el, iso, date, isDark, onTheme, record, still } from './base.js';
const S = 15, G = 3, P = S + G, U = S / 5;
export const minutes = d => d ? Object.values(d[0]).reduce((a, b) => a + b, 0) : 0;
const light = m => m <= 0 ? 0 : m < 45 ? .42 : m < 120 ? .62 : m < 300 ? .82 : 1;

export async function grid(box, { only, pick, legend } = {}) {
  const told = []; let days = await record('days.json'), chosen, focus = only || null;
  const all = Object.keys(days).filter(d => !only || days[d][0][only]), today = iso(new Date());
  if (!all.length) return { days, all };
  const years = [], first = +all[0].slice(0, 4);
  for (let y = first; y <= +today.slice(0, 4); y++) {
    const jan = new Date(y, 0, 1), lead = (jan.getDay() + 6) % 7, c = el('canvas');
    const end = y === +today.slice(0, 4) ? date(today) : new Date(y, 11, 31);
    const start = y === first && only ? new Date(Math.max(jan, date(all[0]) - 21 * 864e5)) : jan;
    const day = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(y, 0, 1)) / 864e5) + lead;
    const col0 = Math.floor(day(start) / 7), cols = Math.max(Math.floor(day(end) / 7) - col0 + 1, 4);
    const w = cols * P, h = 7 * P, r = Math.min(3, devicePixelRatio || 1);
    c.width = w * r; c.height = h * r; c.style.cssText = `width:${w}px;height:${h}px`;
    const e = el('div', 'year', el('b', '', String(y)), c); box.append(e);
    years.push({ y, c, r, w, h, lead, col0, day, end, start, e });
  }
  const paint = (Y, upTo = 1) => {
    const g = Y.c.getContext('2d'); g.setTransform(Y.r, 0, 0, Y.r, 0, 0); g.clearRect(0, 0, Y.w, Y.h);
    for (const d = new Date(Y.start); d <= Y.end; d.setDate(d.getDate() + 1)) {
      const k = Y.day(d), x = (Math.floor(k / 7) - Y.col0) * P, y = k % 7 * P, key = iso(d), v = days[key];
      if (x / Y.w > upTo) break;
      let list = v ? Object.entries(v[0]).filter(([a]) => !focus || a === focus).sort((a, b) => b[1] - a[1]) : [];
      const sum = list.reduce((a, b) => a + b[1], 0);
      g.globalAlpha = 1; g.fillStyle = isDark() ? '#1E1138' : '#2C1D4B'; g.fillRect(x, y, S, S);
      if (sum > 0) {
        g.globalAlpha = light(sum);
        let at = 0; // the small pixels are filled column by column, so a share ends in a stair and not a straight cut
        list.forEach(([a, m], i) => { const to = i === list.length - 1 ? 25 : Math.min(25, at + Math.max(i ? 2 : 1, Math.round(25 * m / sum))); g.fillStyle = apps[a]?.c || '#888'; for (; at < to; at++) g.fillRect(x + Math.floor(at / 5) * U, y + (4 - at % 5) * U, U, U); });
      }
      if (key === chosen) { g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x - 1, y - 1, S + 2, S + 2); }
    }
  };
  const all_ = () => years.forEach(y => paint(y)); all_(); onTheme(all_);
  // While the slider moves: only the years it touches are drawn again, and the squares glide along with it
  const mark = d => { const was = chosen; chosen = d; for (const Y of years) if (Y.y === +d.slice(0, 4) || (was && Y.y === +was.slice(0, 4))) paint(Y); const Y = years.find(y => y.y === +d.slice(0, 4)); if (Y) box.scrollLeft = Y.e.offsetLeft - box.offsetLeft + (Y.day(date(d)) / 7 - Y.col0) * P - box.clientWidth / 2; };
  const choose = (d, tell = true) => { chosen = d; all_(); reveal(d); if (tell) pick?.(d); told.forEach(f => f(d)); };
  for (const Y of years) Y.c.addEventListener('click', e => {
    const b = Y.c.getBoundingClientRect(), k = (Math.floor((e.clientX - b.left) / P) + Y.col0) * 7 + Math.floor((e.clientY - b.top) / P) - Y.lead, d = new Date(Y.y, 0, 1 + k);
    if (d.getFullYear() === Y.y && d <= Y.end) choose(iso(d));
  });
  const reveal = d => { const Y = years.find(y => y.y === +d.slice(0, 4)); if (!Y) return; const x = Y.e.offsetLeft - box.offsetLeft + (Math.floor(Y.day(date(d)) / 7) - Y.col0) * P - box.scrollLeft; if (x < 20 || x > box.clientWidth - 40) box.scrollLeft += x - box.clientWidth / 2; };
  box.scrollLeft = 1e6;
  if (legend) {
    const total = {}; for (const d of all) for (const [a, m] of Object.entries(days[d][0])) total[a] = (total[a] || 0) + m;
    for (const a of Object.keys(apps)) if (total[a]) {
      const i = el('i', '', chip(apps[a].c)); const b = el('button', '', i, apps[a].n); b.type = 'button';
      b.onclick = () => { focus = focus === a ? null : a; [...legend.children].forEach(x => focus ? x.setAttribute('aria-pressed', x === b) : x.removeAttribute('aria-pressed')); all_(); };
      legend.append(b);
    }
  }
  // It fills up from the left the first time it is seen
  if (!still) { const Y = years.at(-1); paint(Y, 0); new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); let t0; const f = t => { t0 ??= t; const p = Math.min(1, (t - t0) / 900); paint(Y, p); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }, { threshold: .4 }).observe(box); }
  return { days, all, choose, mark, onChoose: f => told.push(f), refresh: async () => { days = await record('days.json', true); all_(); } };
}
