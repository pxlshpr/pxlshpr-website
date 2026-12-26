// Worktrees against clones, played out: the same four things happen in both.
import { PX, INK, clamp, lerp, ease, part, box, critter, blinkAt, measure, along, text, tick, phone, folder, chip, laptop, bubble } from './draw.js';
import { scene, choose, still } from './scene.js';

const X = [62, 179, 296], FY = 152, SY = 196, SH = 68, KIND = ['branches', 'stash', 'settings'];
const SAY = {
  worktrees: {
    '': ['One repository with several folders. They share its branches, its stash and its settings.'],
    stash: ['42 put its half-done work in the stash. 43 took the top of the stash and got 42’s work instead.'],
    branch: ['Git keeps a branch open in one worktree at a time, unless you force it.', "fatal: 'main' is already used by worktree at '…/app'"],
    move: ['The folder holds only a path back to the main copy on this Mac. Anywhere else, it isn’t a repository.', 'fatal: not a git repository: …/.git/worktrees/app-43'],
    build: ['My build script kept one build folder for the whole project. So a build could say it succeeded and put another task’s app on my phone.'],
  },
  clones: {
    '': ['Several repositories. Each has everything of its own, and they meet on GitHub.'],
    stash: ['Every clone has its own stash. 43 can’t pick up 42’s work, because it can’t see it.'],
    branch: ['Clones don’t know about each other, so any of them can have any branch open.'],
    move: ['A clone is a whole repository, wherever it is. And its branch is on GitHub, so another Mac can fetch it and my phone can read it.'],
    build: ['Now every build folder is named after its clone. To be fair, that wasn’t git’s fault: name them after the worktree and you’re safe there too.'],
  },
};

export function initClone(root) {
  const host = root.querySelector('.play'), said = root.querySelector('.said');
  let mode = 'worktrees', act = '', m = 0, t = 99;

  function icon(g, kind, x, y, s, c) {
    g.strokeStyle = c; g.fillStyle = c; g.lineWidth = s * .13;
    if (kind === 0) { g.beginPath(); g.moveTo(x - s * .3, y + s * .32); g.lineTo(x - s * .3, y - s * .32); g.moveTo(x - s * .3, y + s * .1); g.lineTo(x + s * .28, y - s * .22); g.stroke(); for (const [a, b] of [[-.3, .34], [-.3, -.34], [.3, -.26]]) box(g, x + a * s - s * .13, y + b * s - s * .13, s * .26, s * .26, s * .05, c); }
    if (kind === 1) { box(g, x - s * .36, y - s * .4, s * .56, s * .62, s * .06, null, c, s * .12); box(g, x - s * .14, y - s * .2, s * .56, s * .62, s * .06, c); }
    if (kind === 2) for (let i = 0; i < 3; i++) { const yy = y + (i - 1) * s * .32; g.fillRect(x - s * .42, yy - s * .05, s * .84, s * .1); const q = [-.2, .22, -.05][i] * s; box(g, x + q - s * .11, yy - s * .13, s * .22, s * .26, s * .05, c); }
  }

  const s = scene(host, 358, 408, (g, { C, T, dt }) => {
    t += still.matches ? 99 : dt; m = still.matches ? +(mode === 'clones') : clamp(m + (mode === 'clones' ? dt : -dt) / .55);
    const e = ease.io(m), wt = mode === 'worktrees', A = PX.purple, B = PX.teal, col = [C.line, A, B];
    const name = i => i === 0 ? 'app' : 'app-' + (41 + i);

    // where the third folder goes when it is taken to another Mac
    const go = act === 'move' ? ease.io(part(t, .7, 1.6)) : 0, ox = lerp(0, -4, go), oy = lerp(0, 226, go), oz = lerp(1, .5, go);

    // the shared store, or one each
    for (let i = 0; i < 3; i++) {
      const w = lerp(114, 100, e), x = lerp(8 + i * 114, X[i] - 50, e), a = 10 * e;
      if (e < .5 && i === 0) text(g, 'one .git for all three', 12, SY + SH + 19, 12, C.soft, { f: 'JetBrains Mono', w: 500, alpha: 1 - e * 2 });
      g.save(); if (i === 2 && act === 'move' && e > .5) { g.globalAlpha = 1 - go; g.translate(X[2] + ox, SY + (oy - 40) * go); g.scale(oz, oz); g.translate(-X[2], -SY); }
      box(g, x, SY, w, SH, e < .02 ? [i === 0 ? 10 : 0, i === 2 ? 10 : 0, i === 2 ? 10 : 0, i === 0 ? 10 : 0] : a, C.ink);
      const hot = wt && ((act === 'stash' && i === 1 && t < 4) || (act === 'branch' && i === 0 && t < 4));
      if (e < .5) { g.globalAlpha = 1 - e * 2; icon(g, i, x + w / 2, SY + 25, 25, hot ? PX.gold : C.panel); text(g, KIND[i], x + w / 2, SY + 57, 13, hot ? PX.gold : C.panel, { f: 'Space Grotesk', w: 500, a: 'center' }); if (i) { g.fillStyle = C.panel; g.globalAlpha *= .22; g.fillRect(x - .75, SY + 10, 1.5, SH - 20); } }
      else { g.globalAlpha = e * 2 - 1; for (let j = 0; j < 3; j++) icon(g, j, x + 22 + j * 28, SY + 26, 18, act === 'stash' && i && j === 1 && t < 4 ? PX.gold : C.panel); text(g, 'its own .git', x + w / 2, SY + 57, 12, C.panel, { f: 'JetBrains Mono', w: 500, a: 'center' }); }
      g.restore();
      // the lead from folder to store
      const px = X[i] + (i === 2 ? ox : 0), py = FY + 4 + (i === 2 ? oy * .6 : 0), sx = X[i], snapped = wt && i === 2 && go > .75;
      if (!(i === 2 && act === 'move' && e > .5)) { const k = measure([[px, py], [sx, SY - 2]]), n = Math.max(2, Math.round(k.L / 8)); g.fillStyle = C.ink; for (let j = 0; j <= n; j++) { if (snapped && Math.abs(j / n - .5) < part(go, .75, 1) * .5) continue; const [a1, b1] = along(k, j / n); g.fillRect(a1 - 2, b1 - 2, 4, 4); } }
    }

    // GitHub, underneath
    const gx = lerp(179, 92, act === 'move' ? ease.io(part(t, .1, .5)) : 0), ga = act === 'build' ? 1 - part(t, 0, .3) : 1;
    if (ga > 0) {
      g.save(); g.globalAlpha = ga; g.fillStyle = C.line;
      for (let i = 0; i < 3; i++) { if (e < .5 && i !== 1) continue; if (i === 2 && act === 'move') continue; const k = measure([[X[i], SY + SH + 3], [X[i], 312], [gx + (i - 1) * 30, 312], [gx + (i - 1) * 30, 346]]); for (let d = (T * 12) % 9; d < k.L; d += 9) { const [a, b] = along(k, d / k.L); g.fillRect(a - 1.75, b - 1.75, 3.5, 3.5); } }
      box(g, gx - 62, 348, 124, 40, 10, C.line); text(g, 'GitHub', gx, 375, 23, C.ink, { a: 'center' }); g.restore();
    }

    // another Mac
    if (act === 'move') { const a = ease.back(part(t, .1, .5)); g.save(); g.translate(290, 384); g.scale(a, a); laptop(g, 0, 0, 104, 72, C.ink, { screen: C.panel }); text(g, 'another Mac', 0, 17, 12.5, C.soft, { f: 'Space Grotesk', w: 500, a: 'center' }); g.restore();
      if (!wt) { const k = measure([[156, 368], [234, 368]]); g.fillStyle = B; for (let d = (T * 20) % 9; d < k.L * part(t, 1.6, 2.2); d += 9) { const [a1, b1] = along(k, d / k.L); g.fillRect(a1 - 2, b1 - 2, 4, 4); } } }

    // the folders and who lives in them
    const mood = ['sleep', 'ok', 'ok'], jump = [0, 0, 0], look = [0, 0, 0], ly = [0, 0, 0];
    if (act === 'stash') { ly[1] = t < 1.4 ? 1 : 0; look[2] = t > 1.4 && t < 2.6 ? -.8 : 0; ly[2] = t > 1.4 && t < 2.6 ? 1 : 0; if (wt && t > 2.6) { mood[2] = 'wow'; mood[1] = 'worry'; look[1] = 1; look[2] = -.4; } if (!wt && t > 2.6) mood[1] = mood[2] = 'happy'; }
    if (act === 'branch' && t > 1.7) { mood[2] = wt ? 'worry' : 'happy'; mood[0] = wt ? 'ok' : 'happy'; }
    if (act === 'move' && t > 1.7) { mood[2] = wt ? 'worry' : 'happy'; }
    if (act === 'build' && t > 3) { mood[1] = wt ? 'worry' : 'happy'; mood[2] = wt ? 'ok' : 'happy'; look[1] = .8; ly[1] = 1; }
    for (let i = 0; i < 3; i++) {
      g.save(); if (i === 2) { g.translate(X[2] + ox, FY + oy * .98); g.scale(oz, oz); g.translate(-X[2], -FY); }
      const y = FY; folder(g, X[i], y, 98, 64, col[i], '', { tab: 12 }); text(g, name(i), X[i], y - 14, 13, i ? INK : C.ink, { f: 'JetBrains Mono', w: 500, a: 'center' });
      critter(g, X[i], y - 64 - 21 + jump[i], 42, i ? col[i] : C.soft, { mood: mood[i], blink: blinkAt(T, i), lx: look[i], ly: ly[i], eye: i ? INK : C.panel, rim: C.panel });
      g.restore();
    }

    // ---- the four things that happen ----
    const paper = (x, y, c, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); box(g, -13, -15, 26, 30, 4, C.panel); box(g, -11, -13, 22, 26, 3, c); g.fillStyle = INK; for (let i = 0; i < 3; i++) g.fillRect(-7, -7 + i * 6, i === 2 ? 8 : 14, 2.4); g.restore(); };
    if (act === 'stash') {
      const down = ease.io(part(t, .4, 1.1)), up = ease.io(part(t, 1.7, 2.5)), sx = wt ? 179 : X[1];
      if (down < 1) paper(lerp(X[1], sx, down), lerp(112, SY + 26, down), A, 0);
      else if (wt) { if (up < 1 || t > 0) paper(lerp(sx, X[2], up), lerp(SY + 26, 112, up), A, Math.sin(up * Math.PI) * .2); }
      else { paper(X[1], lerp(SY + 26, 112, up), A); }
      if (t > 2.7) wt ? bubble(g, X[2] + 6, 44, 'this isn’t mine', PX.gold, INK, { p: ease.back(part(t, 2.7, 3)), dx: -12 }) : bubble(g, X[2] + 6, 44, 'nothing here', C.line, C.ink, { p: ease.back(part(t, 2.7, 3)), dx: -10 });
    }
    if (act === 'branch') {
      const flag = (x, c, p, shake = 0, d = 1) => { if (p <= 0) return; g.save(); g.translate(x + shake, FY - 64); g.scale(1, p); g.fillStyle = C.ink; g.fillRect(-1.5, -52, 3, 54); g.fillStyle = c; g.beginPath(); g.moveTo(d, -52); g.lineTo(43 * d, -52); g.lineTo(37 * d, -42.5); g.lineTo(43 * d, -33); g.lineTo(d, -33); g.fill(); text(g, 'main', d > 0 ? 6 : -36, -36.5, 17, INK); g.restore(); };
      flag(X[0] + 26, PX.gold, ease.back(part(t, .2, .55)));
      const no = wt ? part(t, 1.7, 2.3) : 0, sh = wt && t > 1 && t < 1.7 ? Math.sin(t * 60) * 2 : 0; if (no < 1) flag(X[2] - 26, wt ? C.line : PX.gold, ease.back(part(t, .9, 1.25)) * (1 - ease.in(no)), sh, -1);
      if (wt && t > 1.9) bubble(g, X[2] + 6, 44, 'git says no', PX.gold, INK, { p: ease.back(part(t, 1.9, 2.2)), dx: -10 });
    }
    if (act === 'build') {
      const a = ease.out(part(t, .1, .5)), tray = (x, w, label, hot) => { g.save(); g.globalAlpha = a; box(g, x - w / 2, 354, w, 34, [3, 3, 9, 9], hot ? C.ink : C.line); text(g, label, x, 376, 12.5, hot ? C.panel : C.ink, { f: 'JetBrains Mono', w: 500, a: 'center' }); g.restore(); };
      const px = 296, tile = (x, y, c, z = 1) => { box(g, x - 15 * z - 2, y - 15 * z - 2, 30 * z + 4, 30 * z + 4, 7, C.panel); critter(g, x, y, 30 * z, c, { mood: 'ok' }); };
      const d1 = ease.io(part(t, .5, 1.1)), d2 = ease.io(part(t, wt ? 1 : .7, wt ? 1.6 : 1.3)), fly = ease.io(part(t, 2, 2.8)), T1 = wt ? 120 : 64, T2 = wt ? 120 : 170;
      phone(g, px - 29, 304, 58, 92, C.panel, C.ink); text(g, 'testing 42', px, 294, 12.5, C.soft, { f: 'Space Grotesk', w: 500, a: 'center', alpha: a });
      if (d1 > 0) tile(lerp(X[1], T1, d1), lerp(130, 338, d1), A);
      if (d2 > 0) tile(lerp(X[2], T2, d2), lerp(130, 338, d2), B);
      if (wt) tray(120, 128, 'build', true); else { tray(64, 104, 'app-42 build', true); tray(172, 104, 'app-43 build', true); }
      if (fly > 0) tile(lerp(wt ? T2 : T1, px, fly), lerp(338, 352, fly) - Math.sin(fly * Math.PI) * 34, wt ? B : A, lerp(1, 1.18, fly));
      if (t > 2.9) bubble(g, X[1] + 4, 44, wt ? 'that’s 43’s app' : 'that’s mine', PX.gold, INK, { p: ease.back(part(t, 2.9, 3.2)) });
    }
    if (act === 'move' && t > 1.8) bubble(g, 292, 302, wt ? 'where’s my repo?' : 'it’s all here', PX.gold, INK, { p: ease.back(part(t, 1.8, 2.1)), dx: wt ? -10 : 0 });
    void tick;
  }, { max: 1.55 });

  const tell = () => { const [line, err] = SAY[mode][act]; said.replaceChildren(...(err ? [Object.assign(document.createElement('code'), { textContent: err })] : []), Object.assign(document.createElement('p'), { textContent: line })); };
  const setAct = choose(root.querySelector('.picks'), v => { act = v; t = 0; tell(); s.paint(0); });
  choose(root.querySelector('.switch'), v => { mode = v; t = act ? -.45 : 99; tell(); s.paint(0); }, 'aria-checked');
  tell(); void setAct;
}
