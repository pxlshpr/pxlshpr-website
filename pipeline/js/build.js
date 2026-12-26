// The receipt: what one short word does for you, and what it does when things go wrong.
import { choose, still } from './scene.js';

const PLAN = {
  b: ['msg', 'main', 'push', 'mac', 'art', 'proj', 'queue', 'build', 'keep'],
  r: ['find', 'reach', 'install', 'open'],
  br: ['msg', 'main', 'push', 'mac', 'art', 'proj', 'queue', 'build', 'install', 'open'],
};
const LINE = {
  msg: ['Messages from me', 'none new'], main: ['Latest main', 'already in'], push: ['My changes', 'committed, pushed'], mac: ['Build Mac', 'awake, has room'],
  art: ['Files git ignores', 'copied over'], proj: ['Project file', 'made again'], queue: ['Queue', 'our turn'], build: ['Build', 'done'], keep: ['Kept as', 'app-42 build'],
  find: ['Last build of 42', 'found'], reach: ['Phone', 'in reach'], install: ['Phone', 'installed'], open: ['App', 'open'],
};
// what each kind of trouble changes: which line, what it says instead, and why
const TROUBLE = {
  busy: { id: 'queue', put: 'two ahead, waiting', why: 'One build at a time, first come first served. If a chat dies while it holds the turn, the turn passes on.' },
  asleep: { id: 'mac', put: 'asleep, using the other', why: 'It checks that the usual Mac is awake, plugged in and has room. If not, the other one builds.' },
  full: { id: 'mac', put: 'full, cleared old builds', why: 'It only clears what can be made again: old builds, spare simulators, stale caches.' },
  cache: { id: 'build', put: 'broken cache, wiped, built again', why: 'It wipes the one cache named in the error and tries once more. A real compile error is shown to me instead.' },
  moved: { id: 'main', put: '3 new changes, merged in', why: 'So I never test an app that is missing what landed this morning. If they clash, it stops and asks.' },
  late: { id: 'msg', put: 'one, done first', why: 'Something I send while it works goes into this build, not the next one.' },
  out: { id: 'install', alt: 'reach', put: 'away, sent over the air', why: 'At home it goes straight on. When I’m out it sends me a link, and I tap to install.' },
  none: { id: 'stop', put: '', why: 'If only the notes or the website changed, there is nothing new to put on the phone, so it says so and stops.' },
};

export function initBuild(root) {
  const slip = root.querySelector('.slip'), why = root.querySelector('.why'); let cmd = 'br', bad = '', timer = 0;
  const el = (cls, ...kids) => { const d = document.createElement('div'); d.className = cls; d.append(...kids); return d; };
  const span = t => Object.assign(document.createElement('span'), { textContent: t });
  function print() {
    clearInterval(timer); const x = TROUBLE[bad], stop = bad === 'none' && cmd !== 'r';
    const rows = stop ? [['Code changed', 'none', true]] : PLAN[cmd].map(id => { const hit = x && (x.id === id || x.alt === id); return [LINE[id][0], hit ? x.put : LINE[id][1], hit]; });
    const used = rows.some(r => r[2]);
    const head = el('row top', span('/' + cmd), span('app-42')), foot = el('row sum', span(stop ? 'Nothing to build' : 'I typed'), span(stop ? '' : `${cmd.length + 1} characters`));
    const all = [head, ...rows.map(([a, b, h]) => el('row' + (h ? ' hit' : ''), span(a), span(b))), foot];
    slip.replaceChildren(...all); why.textContent = !x ? 'Pick something that goes wrong.' : used ? x.why : `/${cmd} doesn’t reach that step, so nothing changes.`;
    if (still.matches) { all.forEach(r => r.classList.add('in')); return; }
    let i = 0; const next = () => { all[i]?.classList.add('in'); if (++i >= all.length) clearInterval(timer); }; next(); timer = setInterval(next, 95);
  }
  choose(root.querySelector('.switch'), v => { cmd = v; print(); }, 'aria-checked');
  const picks = root.querySelector('.picks'); picks.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { bad = bad === b.value ? '' : b.value; picks.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', String(q.value === bad))); print(); }));
  let seen = false; new IntersectionObserver(e => { if (!seen && e.some(q => q.isIntersecting)) { seen = true; print(); } }, { threshold: .3 }).observe(slip);
}
