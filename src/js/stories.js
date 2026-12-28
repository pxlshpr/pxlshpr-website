// A story for each month, a year at a time, the newest first. Its title opens the days it was made from.
import { apps, chip, el, record, iso, date, MONTHS } from './base.js';
export async function stories(box, G) {
  const all = await record('stories.json'), now = iso(new Date()).slice(0, 7), days = {};
  for (const d of G.all) (days[d.slice(0, 7)] ??= []).push(d);
  const months = Object.keys(days).filter(m => all[m] || m === now).sort().reverse(), years = [...new Set(months.map(m => m.slice(0, 4)))];
  if (!Object.keys(all).length) return;
  const list = el('div', 'months'), picks = el('div', 'picks');
  const open = async (m, body) => {
    const words = await record(`words-${m.slice(0, 4)}.json`);
    body.replaceChildren(...days[m].map(d => {
      const t = G.days[d][0], w = words[d] || {}, mine = Object.keys(t).filter(a => a !== 'other').sort((a, b) => t[b] - t[a]), some = mine.filter(a => w[a]);
      const lines = some.length ? some.map(a => el('span', '', el('i', '', chip(apps[a].c)), `${w[a]}.`)) : [el('span', '', mine.length ? `At work on ${apps[mine[0]].n}.` : 'On things that aren’t on this site.')];
      const b = el('button', '', el('time', '', `${date(d).toLocaleDateString('en', { weekday: 'short' })} ${+d.slice(8)}`), el('div', '', ...lines)); b.type = 'button';
      b.onclick = () => { G.choose(d); document.getElementById('day').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
      return el('li', '', b);
    }));
  };
  const show = y => {
    [...picks.children].forEach(b => b.setAttribute('aria-pressed', b.textContent === y));
    list.replaceChildren(...months.filter(m => m.startsWith(y)).map(m => {
      const [title, words, pic] = all[m] || ['Still going', 'This one gets its story when the month is over.'], body = el('ol', 'its'), n = days[m].length;
      const b = el('button', '', el('time', '', `${MONTHS[+m.slice(5) - 1]} ${y}`), el('span', 'hj', title)), art = el('article', '', el('h3', '', b), el('p', '', words)); b.type = 'button'; b.ariaExpanded = false; body.hidden = true;
      if (pic) art.append(Object.assign(new Image(), { src: pic, alt: '', loading: 'lazy', className: /icon/.test(pic) ? 'icon' : /then-|design/.test(pic) ? 'screen' : '' }));
      const more = el('button', 'more', `${n} day${n === 1 ? '' : 's'} of work`); more.type = 'button';
      const flip = async () => { const is = body.hidden; if (is && !body.childElementCount) await open(m, body); body.hidden = !is; b.ariaExpanded = is; more.classList.toggle('open', is); };
      b.onclick = more.onclick = flip; art.id = m; art.append(more, body); return art;
    }));
  };
  picks.append(...years.map(y => { const b = el('button', 'tint', y); b.type = 'button'; b.onclick = () => show(y); return b; }));
  box.querySelector('.wrap').append(picks, list); box.hidden = false; show(years[0]);
}
