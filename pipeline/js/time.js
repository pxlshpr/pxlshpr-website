// The sum: one task at a time, against a line that builds while you test.
import { PX, INK, lerp, box, text } from './draw.js';
import { scene, still } from './scene.js';

export const sum = ({ t, b, x, f }) => ({ one: t * (b + x) + f * (b + 5), line: b + t * x + (t - 1) * Math.max(0, b - x) + b + 15 });
const say = m => { m = Math.round(m / 5) * 5; return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) : ''}`; };

export function initTime(root) {
  const inputs = [...root.querySelectorAll('input')], v = {}, now = {}; const HUE = ['purple', 'pink', 'orange', 'teal'];
  const verdict = root.querySelector('.verdict');
  const s = scene(root.querySelector('.play'), 358, 262, (g, { C, dt }) => {
    for (const k of ['t', 'b', 'x', 'f']) now[k] = still.matches || now[k] == null ? v[k] : lerp(now[k], v[k], 1 - Math.exp(-dt * 14));
    const { t, b, x, f } = now, T = Math.round(v.t), F = Math.round(v.f), one = t * (b + x) + f * (b + 5), line = sum(now).line, k = 326 / Math.max(one, line), X = 16;
    const seg = (at, len, y, h, c, label) => { box(g, X + at * k + .75, y, Math.max(1.5, len * k - 1.5), h, 4, c); if (label && len * k > 17) text(g, label, X + (at + len / 2) * k, y + h / 2 + 6, 18, c === C.ink ? C.panel : INK, { a: 'center', w: 700 }); };
    text(g, 'One at a time', X, 26, 22, C.ink); text(g, say(sum(v).one), 342, 26, 22, C.ink, { a: 'right' });
    let at = 0; for (let i = 0; i < T; i++) { seg(at, b, 38, 30, C.ink); seg(at + b, x, 38, 30, PX[HUE[i % 4]], String(41 + i)); at += b + x; }
    for (let i = 0; i < F; i++) { seg(at, b, 38, 30, C.ink); seg(at + b, 5, 38, 30, PX.gold); at += b + 5; }
    text(g, 'On the line', X, 116, 22, C.ink); text(g, say(sum(v).line), 342, 116, 22, C.ink, { a: 'right' });
    let bs = 0, ts = b; for (let i = 0; i < T; i++) { seg(bs, b, 128, 30, C.ink); const st = Math.max(ts, bs + b); seg(st, x, 162, 30, PX[HUE[i % 4]], String(41 + i)); bs = Math.max(bs + b, st); ts = st + x; }
    seg(ts, b, 128, 30, C.ink); seg(ts + b, 15, 162, 30, PX.gold);
    const key = (x0, c, l) => { box(g, x0, 224, 14, 14, 3, c); text(g, l, x0 + 20, 236, 13, C.soft, { f: 'Space Grotesk', w: 500 }); }; key(16, C.ink, 'building'); key(104, PX.pink, 'me, testing'); key(212, PX.gold, 'fixes, last check');
  }, { max: 1.7 });
  const read = () => { for (const i of inputs) { v[i.name] = +i.value; i.closest('label').querySelector('output').textContent = i.value; i.style.setProperty('--at', (i.value - i.min) / (i.max - i.min)); } const d = sum(v); const save = d.one - d.line; verdict.textContent = save >= 5 ? `About ${say(save)} saved.` : 'No time saved here: with so little to build, just do them one by one.'; s.paint(0); };
  inputs.forEach(i => i.addEventListener('input', () => { read(); s.kick(); })); read();
}
