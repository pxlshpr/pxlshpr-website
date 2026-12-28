import { apps, record, iso, el, ago, date, said } from './base.js'; import { grid } from './days.js'; import { slide } from './slide.js'; import { day } from './day.js'; import { stories } from './stories.js';
const box = document.getElementById('day'), today = iso(new Date());
const step = (d, n) => { const x = date(d); x.setDate(x.getDate() + n); const k = iso(x); return k >= G.all[0] && k <= G.all.at(-1) ? k : null; }; step.go = d => G.choose(d);
const show = d => { history.replaceState(null, '', '#' + d); return day(box, d, { days: G.days, words: true, step }); };
const G = await grid(document.getElementById('years'), { legend: document.getElementById('legend'), pick: show });
slide(document.getElementById('slide'), G); stories(document.getElementById('stories'), G);
if (G.all.length) {
  const ask = location.hash.slice(1); G.choose(G.days[ask] ? ask : G.days[today] ? today : G.all.at(-1));
  let run = 0, best = 0, prev; for (const d of G.all) { run = prev && date(d) - date(prev) < 1.6 * 864e5 ? run + 1 : 1; if (run > best) best = run; prev = d; }
  const year = G.all.filter(d => d.startsWith(today.slice(0, 4))).length, most = Object.entries(G.days).map(([d, v]) => [Object.keys(v[0]).filter(a => a !== 'other').length, d]).sort((a, b) => b[0] - a[0])[0];
  const tile = (b, s) => el('div', 'tint', el('b', '', String(b)), el('span', '', s));
  document.getElementById('tally').append(tile(G.all.length.toLocaleString('en'), 'days of work since January 2020'), tile(year, `of them in ${today.slice(0, 4)}`), tile(best, 'days in a row, the longest run'), tile(most[0], `projects in one day, on ${said(most[1])}`));
}
const fresh = async () => { const n = await record('now.json', true); if (n.at) document.getElementById('fresh').textContent = `Last written ${ago(n.at)}.`; };
fresh(); setInterval(async () => { if (document.hidden) return; await G.refresh?.(); fresh(); }, 3e5);
