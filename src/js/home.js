import { apps, record, iso, el, KIND, ago } from './base.js'; import { grid } from './days.js'; import { slide } from './slide.js'; import { day, kinds } from './day.js'; import { face } from './face.js';
face(document.getElementById('stage'));
const box = document.getElementById('day'), today = iso(new Date());
const G = await grid(document.getElementById('years'), { legend: document.getElementById('legend'), pick: d => day(box, d, { days: G.days }) });
const wake = () => { const t = G.days[iso(new Date())]?.[0] || {}; document.querySelectorAll('[data-app]').forEach(a => { const c = a.querySelector('.crew'); c.dataset.awake ??= c.src; c.src = t[a.dataset.app] ? c.dataset.awake : c.dataset.asleep; }); };
slide(document.getElementById('slide'), G);
if (G.all.length) G.choose(G.days[today] ? today : G.all.at(-1));
wake();
// What is going on right now: said only while something is
const now = async () => {
  const n = await record('now.json', true), chip = document.getElementById('now'), on = (n.on || []).filter(x => apps[x[0]] && x[0] !== 'other');
  if (!on.length || Date.now() - n.at > 18 * 6e4) return chip.hidden = true;
  chip.querySelector('span').textContent = `Right now: ${on.slice(0, 2).map(([a, k]) => `${apps[a].n}, ${KIND[k[0]]}`).join('. ')}`;
  const a = document.querySelector(`[data-app="${on[0][0]}"] .crew`); chip.querySelector('img').src = a ? a.dataset.awake : '/ship/ship.svg'; chip.hidden = false;
};
now(); setInterval(async () => { if (document.hidden) return; await G.refresh?.(); wake(); now(); }, 3e5);
