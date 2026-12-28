// One day: a lane for each app over twenty-four hours, and the same in words.
import { apps, chip, el, record, said, and, KIND } from './base.js';
const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, 0)}:${String(m % 60).padStart(2, 0)}`;
export const kinds = k => and(k.map(x => KIND[x]));

export async function day(box, d, { days, words, only, step } = {}) {
  const spans = ((await record(d.slice(0, 7) + '.json'))[d] || []).filter(s => !only || s[0] === only), t = (days[d] || [{}])[0];
  const order = Object.keys(t).filter(a => !only || a === only).sort((a, b) => (a === 'other') - (b === 'other') || t[b] - t[a]);
  const names = order.filter(a => a !== 'other').map(a => apps[a].n), count = {};
  for (const s of spans) if (s[0] !== 'other') s[3].forEach((k, i) => count[k] = (count[k] || 0) + (s[2] - s[1]) / (i + 1));
  const top = Object.keys(count).sort((a, b) => count[b] - count[a]).slice(0, 3).filter(k => k !== 'merge');
  if (count.crash && !top.includes('crash')) top[Math.min(2, top.length)] = 'crash';
  const line = !spans.length ? 'A day off.' : !names.length ? 'On things that aren’t on this site.' : only ? kinds(top).replace(/^./, c => c.toUpperCase()) + '.'
    : (names.length === 1 ? `All ${names[0]}.` : t[order[0]] > t[order[1]] * 1.6 || !t[order[1]] ? `Mostly ${names[0]}, with some ${and(names.slice(1, 4))}.` : `${and(names.slice(0, 4))}.`) + ' ' + kinds(top).replace(/^./, c => c.toUpperCase()) + '.';
  const head = el('header', '', el('h3', '', said(d)));
  if (step) { const b = n => { const x = el('button', 'tint'); x.type = 'button'; x.ariaLabel = n < 0 ? 'The day before' : 'The day after'; const to = step(d, n); x.disabled = !to; x.onclick = () => to && step.go(to); return x; }; head.append(el('div', '', b(-1), b(1))); }
  const clock = el('div', 'clock');
  for (const a of order) {
    const tr = el('div', 'track'), pic = apps[a].i ? Object.assign(el('img'), { src: apps[a].i, alt: apps[a].n, width: 30, height: 30 }) : Object.assign(el('i'), { title: apps[a].n });
    if (!apps[a].i && a !== 'other') { pic.style.cssText = `border:0;opacity:1;background:${apps[a].c}`; }
    for (const [x, b, e, , mine] of spans) if (x === a) {
      const bar = el('b', '', chip(apps[a].c)); bar.style.cssText = `left:${b / 14.4}%;width:${(e - b) / 14.4}%`; tr.append(bar);
      for (const m of mine) { const u = el('u'); u.style.left = Math.min(Math.max(m, b + 3), e) / 14.4 + '%'; tr.append(u); }
    }
    clock.append(el('div', 'lane', pic, tr));
  }
  const kids = [head, el('p', '', line)];
  if (spans.length) kids.push(clock, el('div', 'hours', ...['00', '06', '12', '18', '24'].map(h => el('span', '', h))));
  if (words && spans.length) kids.push(el('ol', 'spans', ...spans.map(([a, b, e, k]) => { const i = el('i', '', chip(apps[a].c)); return el('li', '', el('time', '', `${hm(b)}–${e === 1440 ? '24:00' : hm(e)}`), el('div', '', el('b', '', i, apps[a].n), el('span', '', a === 'other' ? 'not on this site' : kinds(k)))); })));
  box.replaceChildren(...kids); box.hidden = false;
}
