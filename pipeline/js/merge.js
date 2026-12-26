// A clash, and how it gets settled: git finds it, Claude reads both tasks.
import { PX, INK, clamp, lerp, ease, part, box, critter, blinkAt, text, tick, bubble, chip } from './draw.js';
import { scene, choose, still } from './scene.js';

const CASES = {
  add: { file: 'menu', rows: ['Account', 'Alerts', null, 'Help'], a: ['41', 'Dark mode', '+ Dark mode'], b: ['42', 'Search by photo', '+ Photo search'], out: ['Dark mode', 'Photo search'],
    said: 'Two tasks each added a line in the same place. Git can’t tell which one you meant. Reading the tasks makes it plain that both were wanted, so it keeps both.' },
  number: { file: 'version', rows: ['name = app', null, 'icon = pixel'], a: ['41', 'Dark mode', 'build = 118'], b: ['42', 'Search by photo', 'build = 117'], out: ['build = 118'],
    said: 'Both tasks raised the build number before they landed. The higher one wins, since a phone won’t take a build older than the one it has.' },
  differ: { file: 'results', rows: ['sort = newest', null, 'show = grid'], a: ['41', 'Load faster', 'limit = 10'], b: ['42', 'Fewer taps', 'limit = 50'], out: null, ask: true,
    said: 'Here the two tasks want opposite things, and nothing in either says which matters more. So it stops and asks. You choose.' },
};

export function initMerge(root) {
  const host = root.querySelector('.play'), said = root.querySelector('.said'), ask = root.querySelector('.ask');
  let c = CASES.add, t = 0, on = false, picked = null, pt = 0;

  const s = scene(host, 358, 366, (g, { C, T, dt }) => {
    if (on) t += still.matches ? 99 : dt; if (picked) pt += still.matches ? 9 : dt;
    const out = c.ask ? (picked ? [picked === 'a' ? c.a[2] : c.b[2]] : null) : c.out, settle = c.ask ? (picked ? pt : -1) : t - 4.1, res = out ? clamp(settle / .5) : 0;
    const gap = c.rows.indexOf(null), y0 = 180, rh = 27, fx = 34, fw = 290;
    const extra = out ? (out.length - 1) * rh * ease.io(res) : 0;
    // the two tasks
    const card = (x, d, col, look) => { const a = ease.back(part(t, 0, .35)); g.save(); g.translate(x, 62); g.scale(a, a); if (look) box(g, -80, -50, 160, 100, 12, PX.gold); box(g, -76, -46, 152, 92, 9, col); text(g, d[0], -64, -14, 34, INK, { w: 700 }); g.font = '600 22px Handjet'; const w = g.measureText(d[1]).width; text(g, d[1], -64, 14, Math.min(22, 22 * 130 / w), INK); g.globalAlpha *= .35; box(g, -64, 25, 100, 5, 2.5, INK); box(g, -64, 34, 66, 5, 2.5, INK); g.restore(); };
    const r1 = t > 2.5 && t < 3.2, r2 = t > 3.25 && t < 3.95; card(86, c.a, PX.pink, r1); card(272, c.b, PX.purple, r2);
    // the file
    box(g, fx, y0 - 32, fw, 32 + 14 + c.rows.length * rh + rh * .4 + extra, 10, C.ink); text(g, c.file, fx + 14, y0 - 10, 20, C.panel, { alpha: .7 });
    let y = y0 + 18; const hit = part(t, .95, 1.1), clash = t > .95 && res <= 0, shake = t > .95 && t < 1.25 ? Math.sin(t * 80) * 3 : 0;
    c.rows.forEach((row, i) => {
      if (i === gap) {
        const inn = ease.in(part(t, .4, .95)), gy = y - 5;
        if (res <= 0) {
          if (clash) { g.globalAlpha = .9; box(g, fx + 8, gy - 13, fw - 16, 26, 5, PX.gold); g.globalAlpha = 1; }
          const half = (fw - 24) / 2, L = lerp(-10, fx + 12, inn) + shake, R = lerp(368 - half + 20, fx + fw - 10 - half, inn) - shake; g.save(); g.globalAlpha = part(t, .3, .5);
          const cell = (x, d, col, dim) => { g.save(); if (dim) g.globalAlpha *= .35; box(g, x, gy - 11, half, 22, 4, col); text(g, d[2], x + 7, gy + 5, 12.5, INK, { f: 'JetBrains Mono', w: 500 }); g.restore(); };
          cell(L, c.a, PX.pink); cell(R, c.b, PX.purple); g.restore();
        } else out.forEach((o, k) => { const yy = gy + k * rh * ease.io(res), col = c.ask ? (picked === 'a' ? PX.pink : PX.purple) : out.length === 1 ? PX.pink : k ? PX.purple : PX.pink; box(g, fx + 12, yy - 11, lerp((fw - 24) / 2, fw - 24, ease.io(res)), 22, 4, col); text(g, o, fx + 20, yy + 5, 12.5, INK, { f: 'JetBrains Mono', w: 500 }); tick(g, fx + fw - 26, yy, 13 * ease.back(clamp((settle - .4) / .3)), INK); });
        y += rh + extra; return;
      }
      text(g, row, fx + 20, y, 12.5, C.panel, { f: 'JetBrains Mono', w: 500, alpha: .75 }); y += rh;
    });
    if (hit > 0 && t < 2.2) bubble(g, 179 + shake, y0 + 6 + gap * rh, 'CONFLICT', C.ink, PX.gold, { p: ease.back(part(t, 1, 1.25)) * (1 - ease.in(part(t, 2, 2.2))) });
    // Claude walks in, reads one, reads the other, settles it
    const inn = part(t, 1.7, 2.4); if (inn > 0) {
      const X = lerp(-40, 179, ease.io(inn)), jump = inn < 1 ? Math.abs(Math.sin(inn * Math.PI * 4)) * 12 : 0, ok = res >= 1, wait = c.ask && !picked && t > 4;
      critter(g, X, 340 - jump, 44, PX.gold, { mood: ok ? 'happy' : wait ? 'ok' : r1 || r2 ? 'read' : t > 3.95 && !c.ask ? 'focus' : 'ok', lx: r1 ? -.9 : r2 ? .9 : 0, ly: r1 || r2 ? -1 : wait ? .1 : -.6, blink: blinkAt(T, 2), rim: C.panel });
      if (r1 || r2) bubble(g, X + (r1 ? -8 : 8), 312, r1 ? 'what was 41 for?' : 'and 42?', C.line, C.ink, { p: 1, dx: r1 ? -24 : 24 });
      if (wait) bubble(g, X, 312, 'which one do you want?', PX.gold, INK, { p: ease.back(part(t, 4, 4.3)) });
      if (ok && t > 0) chip(g, X + 34, 338, c.ask ? 'done, as you said' : c.out.length > 1 ? 'kept both' : 'kept the higher', C.line, C.ink);
    }
    const w = c.ask && !picked && t > 4.2; if (ask.hidden === w) ask.hidden = !w;
  }, { max: 1.5, seen: () => { on = true; } });

  const start = v => { c = CASES[v]; t = 0; picked = null; pt = 0; on = true; ask.hidden = true; if (c.ask) [...ask.children].forEach((b, i) => { b.textContent = `${(i ? c.b : c.a)[2]}`; }); said.textContent = c.said; s.paint(0); };
  choose(root.querySelector('.picks'), start); said.textContent = c.said;
  [...ask.children].forEach((b, i) => b.addEventListener('click', () => { picked = i ? 'b' : 'a'; pt = 0; }));
}
