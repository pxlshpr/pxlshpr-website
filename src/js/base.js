// What every page needs: dark or light, the apps, and the record.
const night = matchMedia('(prefers-color-scheme: dark)'), told = [];
// An extension that darkens every page can't reach a canvas: when plain white is no longer white, all of it goes dark.
const white = document.createElement('i'); let dark = night.matches;
export const isDark = () => dark, onTheme = fn => told.push(fn);
const look = () => {
  const [r = 255, g = 255, b = 255] = (getComputedStyle(white).backgroundColor.match(/[\d.]+/g) || []).map(Number);
  const now = night.matches || r + g + b < 384;
  document.documentElement.classList.toggle('dark', now); if (now !== dark) { dark = now; told.forEach(f => f()); }
};
white.className = 'white'; document.body.append(white); look();
night.addEventListener('change', look); [100, 500, 1500, 4000].forEach(ms => setTimeout(look, ms));

export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const apps = JSON.parse(document.getElementById('apps').textContent);
// A plain square of one colour, as a picture: a page darkener changes a background, but not a picture, and this has to match the grid.
export const chip = c => Object.assign(new Image(), { alt: '', src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" preserveAspectRatio="none" viewBox="0 0 8 8"><rect width="8" height="8" fill="${c}"/></svg>`)}` });
export const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e; };

// The record: a fresh copy from where the Mac puts it, or the one that came with the site.
const BASES = [document.querySelector('meta[name=record]')?.content, '/record/'].filter(Boolean), kept = {};
export const record = (file, again) => (again || !kept[file]) ? kept[file] = (async () => {
  for (const b of BASES) try { const r = await fetch(b + file, { cache: 'no-cache' }); if (r.ok) return await r.json(); } catch {}
  return {};
})() : kept[file];

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`;
export const date = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const said = s => { const d = date(s); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}${d.getFullYear() === new Date().getFullYear() ? '' : ' ' + d.getFullYear()}`; };
export const ago = t => { const m = (Date.now() - new Date(t)) / 6e4, n = (v, w) => { v = Math.round(v); return `${v} ${w}${v === 1 ? '' : 's'} ago`; }; return m < 1.5 ? 'just now' : m < 90 ? n(m, 'minute') : m < 2160 ? n(m / 60, 'hour') : m < 86400 ? n(m / 1440, 'day') : n(m / 43800, 'month'); };
export const and = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
export const KIND = { crash: 'fixing a crash', start: 'starting something new', ship: 'getting a build out', fix: 'fixing', test: 'testing', fast: 'making it faster', look: 'design', words: 'words and pages', merge: 'putting work together', plan: 'planning', add: 'new features' };

// At the foot of each page a bug goes about its business. Touch it, or the ship, or type "bug".
const foot = document.querySelector('.end');
if (foot) {
  const bug = el('button', 'crawler'); bug.type = 'button'; bug.ariaLabel = 'A bug'; bug.append(Object.assign(new Image(), { alt: '', src: '/ship/bug.svg', width: 33, height: 24 })); foot.append(bug);
  const go = () => import('./game.js').then(m => m.play()); let typed = '';
  bug.onclick = go; foot.querySelector('.tow')?.addEventListener('click', go);
  addEventListener('keydown', e => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.key.length > 1) return; typed = (typed + e.key.toLowerCase()).slice(-3); if (typed === 'bug') go(); });
}
