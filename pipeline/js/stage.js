// The live pipeline. sim.js decides what happens; this paints it, plays the
// opening, and lets people pause it, speed it up, test for me, or tap a cell.
import { createSim, CELLS } from './sim.js';
import {
  PX, INK, LOGO, theme, clamp, lerp, ease, part, box, rr, dither, critter, blinkAt, parcel, cursor,
  measure, along, pipe, text, tick, cross, phone, fit, still, loop,
} from './draw.js';

const WORD = { clone: 'cloning', work: 'working', ready: 'done', building: 'building', testing: 'testing', landing: 'merged' };
const TAB = 23, LABEL = 21;

// ---- Where everything sits --------------------------------------------------
function layout(W) {
  const wide = W >= 960, L = { W, wide, pipes: {} };
  if (!wide) {
    const iw = Math.min(W - 32, 560), x0 = (W - iw) / 2, g = 8, cw = (iw - g * 2) / 3, ch = 84, gap = 24;
    L.shelf = { x: x0, y: 4, w: iw, s: 17, step: 25 };
    L.cells = Array.from({ length: CELLS }, (_, i) => ({ x: x0 + (i % 3) * (cw + g), y: 38 + Math.floor(i / 3) * (ch + g), w: cw, h: ch }));
    const cb = 38 + ch * 2 + g;
    L.chatC = { x: x0 + 26, y: cb + gap + 40, s: 46 };
    L.bubble = { x: x0 + 66, y: cb + gap, w: iw - 66, h: 82 };
    const pw = (iw - gap) / 2, ph = 134, y1 = cb + gap + 82 + gap, y2 = y1 + ph + gap;
    L.build = { x: x0, y: y1, w: pw, h: ph }; L.phone = { x: x0 + pw + gap, y: y1, w: pw, h: ph };
    L.ledger = { x: x0, y: y2, w: pw, h: ph }; L.main = { x: x0 + pw + gap, y: y2, w: pw, h: ph };
    L.H = y2 + ph + 4;
    const P = L.pipes, bot = L.bubble.y;
    for (let i = 0; i < CELLS; i++) {
      const c = L.cells[i], cx = c.x + c.w / 2, tx = i % 3 === 0 ? L.chatC.x : cx;
      P['cell' + i] = measure([[tx, c.y + c.h], [tx, (i % 3 === 0 ? L.chatC.y - 26 : bot)]]);
      P['cell' + i].from = i < 3 ? cb : c.y + c.h;
    }
    P.order = measure([[L.chatC.x, L.bubble.y + 82 - 12], [L.chatC.x, y1]]);
    P.build = measure([[L.build.x + pw, y1 + 74], [L.phone.x, y1 + 74]]);
    P.pass = measure([[L.phone.x + pw * .62, y1 + ph], [L.phone.x + pw * .62, y2]]);
    P.find = measure([[L.phone.x + 16, y1 + ph], [L.phone.x + 16, y1 + ph + gap / 2], [L.ledger.x + pw - 16, y1 + ph + gap / 2], [L.ledger.x + pw - 16, y2]]);
    P.fix = measure([[L.ledger.x + pw * .3, y2], [L.ledger.x + pw * .3, y1 + ph]]);
  } else {
    const gut = Math.max(32, (W - 1240) / 2), iw = W - gut * 2, x0 = gut, g = 10, gap = 36, ch = 128;
    const cw = Math.round((iw * .35 - g * 2) / 3), cx1 = x0 + cw * 3 + g * 2, bw = Math.round(iw * .2), bx = cx1 + 50, rx = bx + bw + 50, pw = (x0 + iw - rx - gap) / 2, ph = 154, y1 = 6, y2 = y1 + ph + gap;
    L.shelf = { x: x0, y: 38, w: cw * 3 + g * 2, s: 20, step: 30 };
    L.cells = Array.from({ length: CELLS }, (_, i) => ({ x: x0 + (i % 3) * (cw + g), y: 78 + Math.floor(i / 3) * (ch + g), w: cw, h: ch }));
    L.bubble = { x: bx, y: 58, w: bw, h: 112 };
    L.chatC = { x: bx + bw / 2, y: 234, s: 78 };
    L.build = { x: rx, y: y1, w: pw, h: ph }; L.phone = { x: rx + pw + gap, y: y1, w: pw, h: ph };
    L.ledger = { x: rx, y: y2, w: pw, h: ph }; L.main = { x: rx + pw + gap, y: y2, w: pw, h: ph };
    L.H = Math.max(y2 + ph, 78 + ch * 2 + g) + 6;
    const P = L.pipes;
    for (let i = 0; i < CELLS; i++) {
      const c = L.cells[i], y = c.y + c.h / 2;
      P['cell' + i] = measure([[c.x + c.w, y], [cx1 + 24, y], [cx1 + 24, L.chatC.y], [L.chatC.x - 46, L.chatC.y]]);
      P['cell' + i].from = cx1;
    }
    P.order = measure([[L.chatC.x + 46, L.chatC.y], [rx - 24, L.chatC.y], [rx - 24, y1 + 84], [rx, y1 + 84]]);
    P.build = measure([[rx + pw, y1 + 84], [L.phone.x, y1 + 84]]);
    P.pass = measure([[L.phone.x + pw * .62, y1 + ph], [L.phone.x + pw * .62, y2]]);
    P.find = measure([[L.phone.x + 22, y1 + ph], [L.phone.x + 22, y1 + ph + gap / 2], [L.ledger.x + pw - 22, y1 + ph + gap / 2], [L.ledger.x + pw - 22, y2]]);
    P.fix = measure([[rx + pw * .3, y2], [rx + pw * .3, y1 + ph]]);
  }
  const m = L.main, k = Math.min((m.h - 36) / 116, (m.w - 24) / 112);
  L.slot = i => ({ x: m.x + m.w / 2 + (LOGO[i].x + 11 - 94) * k, y: m.y + 27 + (LOGO[i].y + 11 - 45) * k, s: 22 * k });
  L.tip = { x: m.x + m.w / 2 + (109.6 - 94) * k, y: m.y + 27 + (100.8 - 45) * k, s: 60 * k };
  return L;
}

export function createStage(root, { onCell, onNode } = {}) {
  const canvas = root.querySelector('canvas'), sayEl = root.querySelector('.say'), judge = root.querySelector('.judge');
  const sim = createSim(), s = sim.s;
  let L, g, T = 0, speed = 1, paused = false, snap = true;
  let intro = null, wipe = null, spot = null, bits = [], shook = 0;
  const vis = Array.from({ length: 10 }, () => ({ x: 0, y: 0, s: 0, a: 1 }));
  const ghost = Array(CELLS).fill(null), look = { x: 0, y: 0 }, you = { x: 0, y: 0, s: 26, press: 0 };
  let lastPhase = '', lastSprint = 1, handSeen = 0, sprintAt = -9;

  // ---- Buttons over the things you can tap ----
  const nodes = root.querySelector('.nodes'), btn = {};
  const add = (id, label, act) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', label); b.addEventListener('click', act); nodes.append(b); btn[id] = b; };
  for (let i = 0; i < CELLS; i++) add('cell' + i, `Cell ${i + 1}`, () => s.cells[i] != null && !intro && onCell?.(i));
  for (const [id, label] of [['chat', 'The chat that runs the line'], ['build', 'The build'], ['phone', 'The phone'], ['ledger', 'The ledger'], ['main', 'The main branch']]) add(id, label, () => onNode?.(id));

  function resize() {
    const w = root.clientWidth; if (!w) return;
    L = layout(w); g = fit(canvas, L.W, L.H); snap = true;
    root.style.height = L.H + 'px';
    const put = (el, r, p = 0) => Object.assign(el.style, { left: r.x - p + 'px', top: r.y - p + 'px', width: r.w + p * 2 + 'px', height: r.h + p * 2 + 'px' });
    L.cells.forEach((r, i) => put(btn['cell' + i], r));
    const cr = { x: L.chatC.x - L.chatC.s * .6, y: L.chatC.y - L.chatC.s * .6, w: L.chatC.s * 1.2, h: L.chatC.s * 1.2 };
    put(btn.chat, cr); for (const id of ['build', 'phone', 'ledger', 'main']) put(btn[id], L[id]);
    put(sayEl, { x: L.bubble.x + 13, y: L.bubble.y + 9, w: L.bubble.w - 22, h: L.bubble.h - 32 });
    judge.style.left = L.phone.x + 'px'; judge.style.top = L.phone.y + L.phone.h + 4 + 'px'; judge.style.width = L.phone.w + 'px';
    if (paused || still.matches) paint(0);
  }

  // ---- Little helpers ----
  const pop = (a, b = a + .34) => intro ? ease.back(part(intro.t, a, b)) : 1;
  const colorOf = i => PX[s.tasks[i].color];
  function panel(r, label, a = 1, right) {
    if (a <= 0) return false;
    g.save(); g.translate(r.x + r.w / 2, r.y + r.h / 2); g.scale(lerp(.6, 1, a), lerp(.6, 1, a)); g.translate(-r.x - r.w / 2, -r.y - r.h / 2); g.globalAlpha = clamp(a);
    box(g, r.x, r.y, r.w, r.h, 9, theme.panel);
    text(g, label, r.x + 11, r.y + 20, LABEL, theme.ink);
    if (right) text(g, right, r.x + r.w - 11, r.y + 19.5, 12.5, theme.soft, { a: 'right', f: 'Space Grotesk', w: 500 });
    return true;
  }
  const small = (str, x, y, color = theme.soft, o = {}) => text(g, str, x, y, 12.5, color, { f: 'Space Grotesk', w: 500, ...o });

  // ---- Cells: each one is a clone, filling with its colour as the work goes on ----
  function drawCell(i) {
    const r = L.cells[i], a = pop(1.62 + i * .06); if (a <= 0) return;
    const k = s.cells[i] == null ? null : s.tasks[s.cells[i]];
    g.save(); g.translate(r.x + r.w / 2, r.y + r.h / 2); g.scale(lerp(.5, 1, a), lerp(.5, 1, a)); g.translate(-r.x - r.w / 2, -r.y - r.h / 2);
    if (!k || k.st === 'hop' || k.st === 'landing') {
      const gh = ghost[i];
      if (gh && T - gh.at < .5) dither(g, r.x, r.y, r.w, r.h, 6, gh.color, (x, y) => 1.15 - (T - gh.at) * 2.3 - y * .15);
      rr(g, r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3, 9); g.strokeStyle = theme.line; g.lineWidth = 3; g.setLineDash([3, 6]); g.stroke(); g.restore(); return;
    }
    const c = PX[k.color], open = k.st === 'clone' ? ease.out(part(k.p, .1, .7)) : 1;
    g.save(); rr(g, r.x, r.y, r.w, r.h, 9); g.clip();
    g.fillStyle = theme.panel; g.fillRect(r.x, r.y, r.w, r.h);
    const ry = r.y + TAB, rh = r.h - TAB, u = L.wide ? 7 : 6;
    if (k.st === 'work') { const p = k.p; dither(g, r.x, ry, r.w, rh, u, c, (x, y) => (p * 1.32 - (1 - y)) * 3.2 + Math.sin(x * 9 + k.i) * .12); }
    else if (k.st !== 'clone') { g.fillStyle = c; g.fillRect(r.x, ry, r.w, rh); }
    g.fillStyle = c; g.fillRect(r.x, r.y, r.w * open, TAB);
    if (k.st !== 'clone' && k.st !== 'work') { g.fillStyle = 'rgba(31,18,53,.13)'; g.fillRect(r.x, ry - 1.5, r.w, 1.5); }
    g.restore();
    text(g, String(k.id), r.x + 9, r.y + 18, 20, INK, { w: 700, alpha: open });
    text(g, WORD[k.st] || '', r.x + 31, r.y + 16, 12, INK, { f: 'Space Grotesk', w: 500, alpha: open });
    // corner marks: this opens
    const ex = r.x + r.w - 16, ey = r.y + 7.5, q = 8; g.strokeStyle = INK; g.lineWidth = 1.5; g.lineCap = 'square'; g.globalAlpha = .75 * open;
    g.beginPath(); g.moveTo(ex + q - 3, ey); g.lineTo(ex + q, ey); g.lineTo(ex + q, ey + 3); g.moveTo(ex + 3, ey + q); g.lineTo(ex, ey + q); g.lineTo(ex, ey + q - 3); g.stroke(); g.globalAlpha = 1;
    // the desk
    if (k.st === 'work') {
      const z = L.wide ? 1.35 : 1, lw = 40 * z, lh = 26 * z, lx = r.x + r.w * .66 - lw / 2, ly = r.y + r.h - 16 * z - lh;
      box(g, lx, ly, lw, lh, 4, theme.ink); box(g, lx - 5 * z, ly + lh, lw + 10 * z, 4 * z, 2, theme.ink);
      const roll = (T * 1.6 + k.i) % 4;
      for (let n = 0; n < 3; n++) {
        const wv = .35 + .55 * Math.abs(Math.sin((Math.floor(roll) + n) * 2.3 + k.i)), full = n < 2 ? 1 : roll % 1;
        box(g, lx + 5 * z, ly + (6 + n * 6.4) * z, (lw - 10 * z) * wv * full, 3 * z, 1.5, n === 1 ? c : theme.panel);
      }
    }
    g.restore();
  }

  // Where a task's pixel belongs right now.
  function home(k) {
    if (k.st === 'shelf') { const j = s.shelf.indexOf(k.i), h = L.shelf; return { x: h.x + h.w - h.s / 2 - (s.shelf.length - 1 - j) * h.step, y: h.y + h.s / 2 + 2, s: h.s }; }
    if (k.st === 'done') return L.slot(k.i);
    const r = L.cells[Math.max(0, k.cell)], big = L.wide ? 44 : 32, mid = r.y + TAB + (r.h - TAB) / 2 + 1;
    if (k.st === 'landing') return L.slot(k.i);
    return { x: r.x + r.w * (k.st === 'work' ? .27 : .5), y: mid, s: big };
  }

  function drawTask(k, dt) {
    const v = vis[k.i], h = home(k), age = s.t - k.at;
    let mood = 'ok', sq = 0, rot = 0, y = 0, lx = 0, ly = 0, rim = null, eyes = 1;
    if (k.st === 'hop' || k.st === 'landing') {
      if (!v.fly || v.fly.st !== k.st) v.fly = { st: k.st, x: v.x, y: v.y, s: v.s };
      const p = clamp(age / (k.st === 'hop' ? .8 : 1.1)), e = ease.io(p), f = v.fly;
      v.x = lerp(f.x, h.x, e); v.y = lerp(f.y, h.y, e) - Math.sin(p * Math.PI) * (k.st === 'hop' ? 26 : 34); v.s = lerp(f.s, h.s, e) * (1 + Math.sin(p * Math.PI) * .18); v.y = Math.max(v.y, v.s * .62); // never out of the top of the picture
      mood = k.st === 'hop' ? 'wow' : 'happy'; rot = k.st === 'landing' ? Math.sin(p * Math.PI * 2) * .16 : 0; rim = theme.ground;
    } else {
      v.fly = null; const e = snap ? 1 : 1 - Math.exp(-dt * 11);
      v.x = lerp(v.x, h.x, e); v.y = lerp(v.y, h.y, e); v.s = lerp(v.s, h.s, e);
      if (k.st === 'shelf') { mood = 'sleep'; sq = .03 + Math.sin(T * 2 + k.i) * .03; }
      else if (k.st === 'clone') { mood = 'wow'; rim = theme.panel; }
      else if (k.st === 'work') { mood = 'focus'; sq = Math.max(0, Math.sin(T * 13 + k.i * 2)) * .055; lx = .9; ly = .5 + Math.sin(T * 3 + k.i) * .4; rim = theme.panel; }
      else if (k.st === 'ready') { mood = 'happy'; const b = Math.abs(Math.sin(age * 5.2)) * Math.max(.25, 1 - age * .45); y = -b * 9; sq = b < .16 ? .12 : 0; rim = theme.panel; }
      else if (k.st === 'building') { const t = L.build; lx = clamp((t.x + t.w / 2 - v.x) / 160, -1, 1); ly = 1; rim = theme.panel; }
      else if (k.st === 'testing') { const t = L.phone; lx = clamp((t.x + t.w / 2 - v.x) / 160, -1, 1); ly = 1; rim = theme.panel; mood = age > 1 && (T + k.i) % 3 < .4 ? 'worry' : 'ok'; }
      else if (k.st === 'done') { mood = s.phase === 'ship' ? 'happy' : s.phase === 'break' ? 'sleep' : 'ok'; if (age < .3) sq = Math.sin(age / .3 * Math.PI) * .22; if (s.phase === 'ship') y = -Math.abs(Math.sin(T * 5 + k.i * .7)) * 5; }
    }
    if (k.st === 'clone') { // one becomes two: the project, then a copy of it to work in
      const p = ease.io(part(k.p, .15, .8)), off = p * v.s * .62, gone = part(k.p, .72, 1);
      if (gone < 1) { g.save(); g.globalAlpha = 1 - gone; critter(g, v.x - off, v.y, v.s, theme.line, { eyes: 0 }); g.restore(); }
      critter(g, v.x + off * (1 - gone), v.y, v.s, PX[k.color], { mood, rim, blink: 0 }); return;
    }
    const b = mood === 'ok' || mood === 'focus' ? blinkAt(T, k.i) : 0;
    critter(g, v.x, v.y + y, v.s, PX[k.color], { mood, sq, rot, lx, ly, blink: b, rim, eyes });
  }

  // ---- The chat that runs the line ----
  function drawChat(dt) {
    const a = pop(1.95); if (a <= 0) return;
    const c = L.chatC, b = L.bubble, ch = s.chat, p = s.packets.find(q => q.to === 'chat' || q.from === 'chat');
    const src = p ? L.pipes[p.kind === 'report' ? p.from : 'order'] : null, tx = src ? clamp((src.pts[0][0] - c.x) / 120, -1, 1) : .5 + Math.sin(T * .7) * .4, ty = src ? clamp((src.pts[0][1] - c.y) / 90, -1, 1) : 0;
    look.x = lerp(look.x, tx, 1 - Math.exp(-dt * 8)); look.y = lerp(look.y, ty, 1 - Math.exp(-dt * 8));
    // the bubble and its memory gauge
    const ba = pop(2.15);
    if (ba > 0) {
      g.save(); g.globalAlpha = clamp(ba); const ox = L.wide ? b.x + b.w / 2 : b.x, oy = L.wide ? b.y + b.h : c.y; g.translate(ox, oy); g.scale(lerp(.4, 1, ba), lerp(.4, 1, ba)); g.translate(-ox, -oy);
      g.fillStyle = theme.panel; g.beginPath();
      if (L.wide) { g.moveTo(ox - 13, oy - 2); g.lineTo(ox, oy + 13); g.lineTo(ox + 13, oy - 2); } else { g.moveTo(ox + 2, oy - 10); g.lineTo(ox - 10, oy); g.lineTo(ox + 2, oy + 10); }
      g.fill(); box(g, b.x, b.y, b.w, b.h, 9, theme.panel);
      const n = Math.floor((b.w - (L.wide ? 88 : 100)) / 9.6), gx = b.x + 13, gy = b.y + b.h - 18, col = ch.ctx > .82 ? PX.pink : ch.ctx > .6 ? PX.orange : PX.gold;
      for (let i = 0; i < n; i++) { const on = i < Math.round(ch.ctx * n), fresh = on && i === Math.round(ch.ctx * n) - 1; g.fillStyle = on ? col : theme.line; const q = fresh ? 6.5 + Math.sin(T * 6) * .8 : 6; g.fillRect(gx + i * 9.6 + 3 - q / 2, gy + 3 - q / 2, q, q); }
      small('memory', b.x + b.w - 12, gy + 7.5, theme.soft, { a: 'right' });
      g.restore();
    }
    const h = ch.hand, sz = c.s * lerp(.2, 1, a);
    if (!h) { critter(g, c.x, c.y, sz, PX.gold, { mood: ch.mood === 'happy' ? 'happy' : ch.mood === 'sleep' ? 'sleep' : 'ok', lx: look.x, ly: look.y, blink: blinkAt(T, 4), sq: Math.max(0, .12 - (s.t - ch.sayAt)) * .8 }); return; }
    // the hand-over: write the run down, a fresh chat reads it
    const w = part(h.p, .05, .4), out = ease.in(part(h.p, .38, .55)), inn = ease.back(part(h.p, .42, .62)), read = part(h.p, .6, .98);
    if (out < 1) { g.save(); g.globalAlpha = 1 - out; critter(g, c.x - out * 40, c.y, sz, PX.gold, { mood: 'sleep', sq: .05 + Math.sin(T * 9) * .02 }); g.restore(); }
    if (inn > 0) critter(g, c.x, c.y - (1 - Math.min(1, inn)) * 40, sz * clamp(inn, 0, 1.1), PX.gold, { mood: read < 1 ? 'read' : 'wow', lx: Math.sin(T * 7) * .8, ly: .8, blink: 0 });
    const py = c.y + c.s * .3, pa = part(h.p, .02, .1) * (1 - part(h.p, .92, 1));
    if (pa > 0) {
      const pw = c.s * .62, phh = c.s * .5; g.save(); g.globalAlpha = pa; g.translate(c.x + c.s * .34, py); g.rotate(.08);
      box(g, -pw / 2, -phh / 2, pw, phh, 3, theme.ground === '#F3EFFC' ? INK : '#F3EEFF');
      for (let i = 0; i < 4; i++) { const on = clamp(w * 4 - i) - clamp(read * 4 - i); box(g, -pw / 2 + 4, -phh / 2 + 4 + i * (phh - 6) / 4, (pw - 8) * (.55 + .45 * Math.abs(Math.sin(i * 2.4))) * clamp(w * 4 - i), 2.4, 1, on > .02 ? PX.gold : PX.teal); }
      g.restore();
    }
  }

  // ---- The build: printed row by row, one at a time ----
  function drawBuild() {
    const r = L.build, a = pop(2.02), b = s.building || s.staged;
    if (!panel(r, b ? `Build ${b.no}` : 'Build', a, s.queue.length ? `${s.queue.length} waiting` : '')) return;
    const n = 8, u = L.wide ? 9 : 8, S = n * u, x = r.x + r.w / 2 - S / 2, y = r.y + r.h - S - 17;
    g.fillStyle = theme.line; for (let i = -1; i <= n; i++) g.fillRect(x + i * u + u * .28, y + S + 4, u * .44, 3);
    if (b) {
      const rows = b.p * n, done = Math.floor(rows), f = rows - done, col = b.task == null ? null : colorOf(b.task), left = done % 2 === 0;
      const paintRow = (j, k) => { for (let i = 0; i < n; i++) { const on = left ? (i + 1) / n <= k : 1 - i / n <= k; if (k < 1 && !on) continue; g.fillStyle = col || PX[LOGO[(i + (n - 1 - j) * 3) % 10].c]; g.fillRect(x + i * u, y + (n - 1 - j) * u, u + .4, u + .4); } };
      for (let j = 0; j < done; j++) paintRow(j, 1);
      if (b.p < 1) {
        paintRow(done, f);
        const hx = x + (left ? f : 1 - f) * S, hy = y + (n - 1 - done) * u;
        g.fillStyle = theme.ink; g.beginPath(); g.moveTo(hx - 8, hy - 15); g.lineTo(hx + 8, hy - 15); g.lineTo(hx + 8, hy - 7); g.lineTo(hx + 2, hy - 1); g.lineTo(hx - 2, hy - 1); g.lineTo(hx - 8, hy - 7); g.fill();
        g.fillRect(x - 12, hy - 13, S + 24, 2);
      } else critter(g, x + S / 2, y + S / 2, S, 'transparent', { mood: 'ok', blink: blinkAt(T, 7), lx: .8 });
      b.rides.forEach((q, i) => { const t = clamp((s.t - q.at - .6 - i * .12) * 4); if (t <= 0) return; const qx = x + S + 9, qy = y + S - 9 - i * 19; box(g, qx - 0, qy - 7, 15 * t, 15 * t, 3, PX.gold); if (t >= 1) tick(g, qx + 7.5, qy + .5, 10, INK); });
      if (!s.building && s.staged) small('ready, waiting', r.x + 11, r.y + 34);
    }
    s.queue.slice(0, 5).forEach((i, j) => box(g, r.x + 11, r.y + r.h - 22 - j * 13, 10, 10, 2, colorOf(i)));
    g.restore();
  }

  // ---- The phone: me by hand, the automated tests beside me ----
  const faceOf = f => ({ pw: L.wide ? 60 : 50, ph: L.wide ? 108 : 94, x: L.phone.x + (L.wide ? 18 : 13), y: L.phone.y + (L.wide ? 32 : 30) });
  function drawPhone() {
    const r = L.phone, a = pop(2.1), f = s.phone;
    if (!panel(r, 'Phone', a, f ? `build ${f.no}` : '')) return;
    const q = faceOf(f), col = f ? (f.task == null ? PX.gold : colorOf(f.task)) : theme.ground, inn = f ? ease.out(clamp((f.p + .12) / .1)) : 0;
    phone(g, q.x, q.y, q.pw, q.ph, theme.ground, theme.ink);
    if (f && inn > 0) {
      const m = 3.5; g.save(); rr(g, q.x + m, q.y + m, q.pw - m * 2, q.ph - m * 2, 7); g.clip();
      if (f.task == null) { const u = (q.pw - m * 2) / 5; for (let j = 0; j < 12; j++) for (let i = 0; i < 5; i++) { if (j / 12 > inn) continue; g.fillStyle = PX[LOGO[(i + j * 3) % 10].c]; g.fillRect(q.x + m + i * u, q.y + m + j * u, u + .5, u + .5); } }
      else { g.fillStyle = col; g.fillRect(q.x, q.y + q.ph * (1 - inn), q.pw, q.ph); }
      const bad = f.found && s.ledger.length && s.t - s.ledger[s.ledger.length - 1].at < 1.4;
      critter(g, q.x + q.pw / 2, q.y + q.ph * .42, q.pw * .74, 'transparent', { mood: bad ? 'worry' : f.p > .92 ? 'happy' : 'ok', blink: blinkAt(T, 2) });
      g.restore(); box(g, q.x + q.pw * .37, q.y + 5.5, q.pw * .26, 3, 2, theme.ink);
    }
    const tx = q.x + q.pw + (L.wide ? 17 : 14), y1 = r.y + (L.wide ? 50 : 43), st = Math.min(18, (r.x + r.w - 12 - tx - 11) / 4);
    small('by hand', tx, y1);
    for (let i = 0; i < 3; i++) { const on = f && f.hand[i]; box(g, tx + i * st, y1 + 7, 11, 11, 2.5, on ? PX.teal : theme.line); if (on) tick(g, tx + i * st + 5.5, y1 + 12.8, 7.5, INK); }
    small('tests', tx, y1 + 41);
    for (let i = 0; i < 10; i++) { const v = f ? f.auto[i] : 0, xx = tx + (i % 5) * st, yy = y1 + 48 + Math.floor(i / 5) * st; box(g, xx, yy, 11, 11, 2.5, v === 1 ? PX.teal : v === 2 ? PX.pink : theme.line); if (v === 2) cross(g, xx + 5.5, yy + 5.5, 8, INK); }
    g.restore();
  }

  // ---- The ledger ----
  function drawLedger() {
    const r = L.ledger, a = pop(2.18), live = s.ledger.filter(l => l.st !== 'coming');
    const open = live.filter(l => l.st === 'open' || l.st === 'fixing').length;
    if (!panel(r, 'Ledger', a, open ? `${open} to fix` : live.length ? 'all fixed' : '')) return;
    const rows = live.filter(l => !((l.st === 'riding' || l.st === 'done') && s.t - l.at > .8)).slice(-4), rh = L.wide ? 25 : 23.5, y0 = r.y + 46;
    if (!rows.length) for (let i = 0; i < 4; i++) { g.fillStyle = theme.line; for (let x = r.x + 12; x < r.x + r.w - 12; x += 9) g.fillRect(x, y0 + i * rh + 1, 4, 2); }
    rows.forEach((l, i) => {
      const y = y0 + i * rh, inn = ease.out(clamp((s.t - l.at) * 4)), gone = l.st === 'riding' ? ease.in(clamp((s.t - l.at) / .7)) : 0, x = r.x + 12;
      g.save(); g.globalAlpha = (l.st === 'open' ? inn : 1) * (1 - gone); g.translate(l.st === 'open' ? (1 - inn) * 18 : 0, -gone * 26);
      const fx = l.st === 'fixing', ok = l.st === 'fixed' || l.st === 'riding';
      if (ok) { box(g, x, y - 9, 13, 13, 3, PX.gold); tick(g, x + 6.5, y - 2, 9, INK, ease.out(clamp((s.t - l.at) * 4))); }
      else if (fx) critter(g, x + 6.5, y - 2.5 - Math.abs(Math.sin(T * 9)) * 2.5, 14, PX.gold, { mood: 'focus', lx: 1 });
      else { rr(g, x + 1, y - 8, 11, 11, 2.5); g.strokeStyle = PX[l.color]; g.lineWidth = 2.4; g.stroke(); }
      g.save(); g.beginPath(); g.rect(x, y - 14, r.w - 22, 20); g.clip(); small(l.text, x + 20, y + 1.5, ok ? theme.soft : theme.ink, { w: 500 }); g.restore();
      g.restore();
    });
    g.restore();
  }

  // ---- main: the logo, filling up one merge at a time ----
  function drawMain() {
    const r = L.main, a = pop(2.26);
    if (!panel(r, 'main', a, `${s.merged} of 10`)) return;
    for (let i = 0; i < 10; i++) { const q = L.slot(i); rr(g, q.x - q.s / 2 + 1, q.y - q.s / 2 + 1, q.s - 2, q.s - 2, q.s * .18); g.strokeStyle = theme.line; g.lineWidth = 2; g.stroke(); }
    g.restore();
  }

  // ---- Things on the move ----
  function drawPackets() {
    for (const p of s.packets) {
      const q = clamp((s.t - p.t0 - (p.delay || 0)) / p.dur); if (q <= 0) continue; const e = ease.io(q);
      if (p.kind === 'report') { const [x, y] = along(L.pipes[p.from], e); g.save(); g.translate(x, y); g.rotate(Math.sin(q * 9) * .12); box(g, -8, -10, 16, 20, 3, theme.ground); box(g, -6.5, -8.5, 13, 17, 2, PX[p.color]); g.fillStyle = INK; for (let i = 0; i < 3; i++) g.fillRect(-4, -5 + i * 4, i === 2 ? 4 : 8, 1.6); g.restore(); }
      if (p.kind === 'order') { const [x, y] = along(L.pipes.order, e); box(g, x - 6, y - 6, 12, 12, 3, PX[p.color]); }
      if (p.kind === 'build') { const [x, y] = along(L.pipes.build, lerp(-1.2, 1.4, e)), m = L.pipes.build, yy = m.pts[0][1], xx = lerp(L.build.x + L.build.w / 2, faceOf().x + faceOf().pw / 2, e); critter(g, xx, yy - Math.sin(q * Math.PI) * 14, lerp(L.wide ? 72 : 64, 34, e), PX[p.color], { rim: theme.ground, mood: 'wow' }); void x; void y; }
      if (p.kind === 'find') { const [x, y] = along(L.pipes.find, e); g.save(); g.translate(x, y); g.rotate(Math.sin(q * 12) * .14); box(g, -11, -9, 22, 18, 3, theme.ground); box(g, -9.5, -7.5, 19, 15, 2, PX.pink); cross(g, 0, 0, 10, INK); g.restore(); }
      if (p.kind === 'fix') { const [x, y] = along(L.pipes.fix, e); box(g, x - 8, y - 8, 16, 16, 4, theme.ground); box(g, x - 6.5, y - 6.5, 13, 13, 3, PX.gold); tick(g, x, y + .5, 9, INK); }
    }
  }
  function drawPipes() {
    const a = intro ? part(intro.t, 2.0, 2.7) : 1; if (a <= 0) return;
    const hot = k => s.packets.find(p => k === (p.kind === 'report' ? p.from : p.kind));
    const line = (m, k, head = true) => {
      const h = hot(k), c = h ? PX[h.color || 'gold'] : theme.line; g.fillStyle = c;
      const st = 9, n = Math.floor(m.L / st), sh = paused ? 0 : (T * 14 % st);
      for (let i = 0; i <= n; i++) { const d = i * st + sh; if (d > m.L * a || d < 2 || d > m.L - (head ? 7 : 2)) continue; const [x, y] = along(m, d / m.L); if (m.from && k.startsWith('cell') && (L.wide ? x < m.from : y < m.from)) continue; g.fillRect(x - 1.75, y - 1.75, 3.5, 3.5); }
      if (!head || a < 1) return;
      const [x1, y1] = along(m, 1), [x0, y0] = along(m, 1 - 6 / m.L), dx = Math.sign(Math.round(x1 - x0)), dy = Math.sign(Math.round(y1 - y0));
      for (let i = 0; i < 3; i++) for (const sd of i ? [-1, 1] : [0]) g.fillRect(x1 - dx * (3 + i * 3) + dy * sd * i * 3 - 1.5, y1 - dy * (3 + i * 3) + dx * sd * i * 3 - 1.5, 3, 3);
    };
    for (let i = 0; i < CELLS; i++) if (L.wide || i > 2) line(L.pipes['cell' + i], 'cell' + i, L.wide ? i === 4 : true);
    for (const k of ['order', 'build', 'find', 'fix']) line(L.pipes[k], k);
    line(L.pipes.pass, 'land');
  }

  function drawYou(dt) {
    if (intro) return;
    const f = s.phone, q = faceOf(), end = s.phase === 'ship' || s.phase === 'break', taps = f ? f.hand.reduce((x, y) => x + y, 0) : 0;
    let tx, ty, sz = L.wide ? 34 : 29;
    if (end) { tx = L.tip.x; ty = L.tip.y; sz = L.tip.s; }
    else if (f && f.p > 0) { const k = Math.floor(f.p * 4.2), a = [.34, .62, .3, .58, .45][k % 5], b = [.62, .74, .84, .56, .7][k % 5]; tx = q.x + q.pw * a; ty = q.y + q.ph * b; }
    else { tx = q.x + q.pw * .86; ty = q.y + q.ph * .72 + Math.sin(T * 1.8) * 3; }
    const e = snap ? 1 : 1 - Math.exp(-dt * (end ? 5 : 9));
    you.x = lerp(you.x, tx, e); you.y = lerp(you.y, ty, e); you.s = lerp(you.s, sz, e);
    if (taps !== handSeen) { if (taps > handSeen) you.press = 1; handSeen = taps; }
    you.press = Math.max(0, you.press - dt * 3.4);
    if (you.press > 0) { const z = (1 - you.press) * 17; g.save(); g.globalAlpha = you.press; g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(you.x - z / 2, you.y - z / 2, z, z); g.restore(); }
    cursor(g, you.x, you.y, you.s, { press: Math.sin(you.press * Math.PI), rim: theme.ground });
  }

  function burst() { const c = L.slot(4); bits = Array.from({ length: 46 }, (_, i) => { const a = i * 2.399, v = 90 + (i * 37) % 150; return { x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, c: PX[LOGO[i % 10].c], s: 5 + (i * 7) % 6, t: 0 }; }); }
  function drawBits(dt) { bits = bits.filter(b => b.t < 1.6); for (const b of bits) { b.t += dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.fillStyle = b.c; g.globalAlpha = clamp((1.6 - b.t) * 2); g.fillRect(b.x, b.y, b.s, b.s); } g.globalAlpha = 1; }

  // Everything but the parts a moment is about steps back behind a screen of dots.
  function drawSpot(dt) {
    if (!spot) return; spot.t += dt; if (spot.t > spot.hold) { spot = null; return; }
    const a = Math.min(part(spot.t, 0, .3), part(spot.hold - spot.t, 0, .5)) * .68;
    const cover = r => dither(g, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 3, theme.ground, a);
    const all = { shelf: { x: L.shelf.x, y: 0, w: L.shelf.w, h: L.shelf.s + 12 }, build: L.build, phone: L.phone, ledger: L.ledger, main: L.main, chat: L.wide ? { x: L.bubble.x, y: 0, w: L.bubble.w, h: L.H } : { x: L.shelf.x, y: L.bubble.y, w: L.shelf.w, h: L.bubble.h } };
    const cells = L.cells.reduce((q, c) => ({ x: Math.min(q.x, c.x), y: Math.min(q.y, c.y), w: Math.max(q.w, c.x + c.w - L.cells[0].x), h: Math.max(q.h, c.y + c.h - L.cells[0].y) }), { ...L.cells[0] }); all.cells = cells;
    for (const [k, r] of Object.entries(all)) if (!spot.on.includes(k)) cover(r);
    if (spot.scan) { // the audit: read every clone in turn
      const n = Math.floor((spot.t - .5) / .42); for (let i = 0; i < CELLS; i++) { const r = L.cells[i]; if (i === n) { rr(g, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 11); g.strokeStyle = PX.gold; g.lineWidth = 4; g.stroke(); } if (i < n || (i === n && (spot.t - .5) % .42 > .3)) { box(g, r.x + r.w - 23, r.y + r.h - 23, 18, 18, 4, PX.gold); tick(g, r.x + r.w - 14, r.y + r.h - 13.5, 11, INK); } }
    }
  }

  // ---- The opening: the logo, a click, and it goes to work ----
  function drawIntro(dt) {
    intro.t += dt; const t = intro.t, R = Math.min(L.W * .5, 230), k = R / 108, cx = L.W / 2, cy = Math.min(L.H * .36, 210);
    for (let i = 0; i < 10; i++) {
      const p = LOGO[i], a = ease.back(part(t, .12 + i * .05, .46 + i * .05)); if (a <= 0) continue;
      const x = cx + (p.x + 11 - 94) * k, y = cy + (p.y + 11 - 103) * k, z = 22 * k, h = home(s.tasks[i]);
      const go = part(t, 1.72 + i * .045, 2.34 + i * .045), e = ease.io(go), hit = part(t, 1.28, 1.42), squash = Math.sin(hit * Math.PI) * .2;
      const open = part(t, 1.36 + i * .012, 1.5 + i * .012), X = lerp(x, h.x, e), Y = lerp(y, h.y, e) - Math.sin(go * Math.PI) * 46, Z = lerp(z, h.s, e) * a;
      critter(g, X, Math.max(Y, Z * .56), Z, PX[p.c], { eyes: open, blink: open < 1 ? 1 - open : 0, mood: go > 0 ? (go >= 1 ? 'sleep' : 'wow') : t < 1.6 ? 'wow' : 'happy', sq: squash + (go >= 1 ? 0 : 0), lx: go > 0 ? 0 : Math.sin(t * 6 + i) * .4, rot: Math.sin(go * Math.PI) * (i % 2 ? .2 : -.2) });
      Object.assign(vis[i], { x: X, y: Y, s: Z });
    }
    const inn = ease.out(part(t, .72, 1.12)), out = ease.io(part(t, 1.62, 2.3)), pr = Math.sin(part(t, 1.2, 1.42) * Math.PI), q = faceOf();
    if (inn > 0) { const x = cx + (109.6 - 94) * k, y = cy + (100.8 - 103) * k; you.x = lerp(lerp(x + 120, x, inn), q.x + q.pw * .8, out); you.y = lerp(lerp(y + 160, y, inn), q.y + q.ph * .7, out); you.s = lerp(60 * k, L.wide ? 34 : 29, out); cursor(g, you.x, you.y, you.s, { press: pr, rim: theme.ground }); }
    if (t >= 1.3 && !intro.told) { intro.told = true; intro.onClick?.(); }
    if (t >= 2.85) { const done = intro.onDone; intro = null; done?.(); sim.say('Ten tasks today. Six can start now.'); }
  }

  // ---- One frame ----
  function paint(dt) {
    if (!L) return;
    g.clearRect(0, 0, L.W, L.H);
    drawPipes();
    const sa = intro ? part(intro.t, 1.7, 2) : 1; if (sa > 0) { g.save(); g.globalAlpha = sa; text(g, 'To do', L.shelf.x, L.shelf.y + 17, LABEL, theme.ink); if (!s.shelf.length && !intro) small(s.phase === 'break' ? 'empty' : 'nothing left', L.shelf.x + L.shelf.w, L.shelf.y + 15, theme.soft, { a: 'right' }); g.restore(); }
    for (let i = 0; i < CELLS; i++) drawCell(i);
    drawBuild(); drawPhone(); drawLedger(); drawMain(); drawChat(dt);
    if (intro) drawIntro(dt);
    else {
      drawPackets();
      const top = k => k.st === 'hop' || k.st === 'landing';
      for (const k of s.tasks) if (!top(k)) drawTask(k, dt);
      for (const k of s.tasks) if (top(k)) drawTask(k, dt);
      drawYou(dt); drawBits(dt); drawSpot(dt);
    }
    if (wipe) { wipe.t += dt; const p = wipe.t / .22; if (p >= 1 && !wipe.did) { wipe.did = true; wipe.mid(); snap = true; } const lv = p < 1 ? p : 2 - p; if (p >= 2) wipe = null; else dither(g, 0, 0, L.W, L.H, 8, theme.ground, clamp(lv * 1.1)); }
    snap = false;
  }

  let said = '';
  function frame(dt) {
    T += dt;
    if (!intro && !paused) {
      const before = s.cells.slice();
      sim.step(dt * speed);
      before.forEach((c, i) => { if (c != null && s.cells[i] == null) ghost[i] = { at: T, color: colorOf(c) }; });
      if (s.phase !== lastPhase) { if (s.phase === 'ship') burst(); lastPhase = s.phase; }
      if (s.sprint !== lastSprint) { lastSprint = s.sprint; snap = true; sprintAt = T; }
    }
    sync(); paint(dt);
  }
  function sync() {
    const line = intro ? '' : s.chat.say;
    if (line !== said) { said = line; sayEl.textContent = line; }
    for (let i = 0; i < CELLS; i++) { const k = s.cells[i] == null ? null : s.tasks[s.cells[i]], lab = k ? `Task ${k.id}, ${k.name}, ${WORD[k.st] || 'starting'}. Look inside` : 'An empty cell'; if (btn['cell' + i].ariaLabel !== lab) btn['cell' + i].ariaLabel = lab; btn['cell' + i].disabled = !k; }
    const show = s.manual && !!s.phone && s.phone.p > .04 && !paused; if (judge.hidden === show) judge.hidden = !show;
  }

  // ---- Moments people can jump to ----
  function until(cond, max = 5000) { for (let i = 0; i < max; i++) { if (cond()) return true; sim.step(.05); } return false; }
  const MOMENTS = {
    audit: { on: ['cells', 'chat'], hold: 4.4, scan: true, go: () => { until(() => s.phase === 'run' && s.cells.every(c => c != null && s.tasks[c].st === 'work')); sim.say('Reading every clone before I plan.'); } },
    ahead: { on: ['build', 'phone', 'chat'], hold: 5, go: () => until(() => s.building && s.phone && s.phone.task != null && s.phone.p > .02 && s.phone.p < .3 && s.building.p < .3) },
    pass: { on: ['phone', 'main', 'cells', 'chat'], hold: 5, go: () => until(() => s.phone && s.phone.task != null && s.phone.p > .72 && s.phone.p < .9 && !s.phone.finds.length && !s.chat.hand) },
    find: { on: ['phone', 'ledger', 'chat'], hold: 6.5, go: () => until(() => s.phone && s.phone.finds.length && s.phone.finds[0][1] === 'you' && s.phone.p > s.phone.finds[0][0] - .14) },
    last: { on: ['build', 'phone', 'main', 'chat'], hold: 6.5, go: () => { until(() => s.phase === 'final' && s.building && s.building.final && s.building.p > .04); } },
    full: { on: ['chat'], hold: 6, go: () => { until(() => s.phase === 'run' && !s.chat.hand && s.cells.some(c => c != null)); s.chat.ctx = .97; s.phase = 'run'; } },
    rest: { on: ['main', 'chat'], hold: 8, go: () => { until(() => s.phase === 'final' && s.phone && s.phone.final && s.phone.p > .8); } },
  };
  function play(id) {
    const m = MOMENTS[id]; if (!m || intro) return;
    sim.setManual(false); setPaused(false);
    wipe = { t: 0, mid() { m.go(); ghost.fill(null); bits = []; lastPhase = s.phase; lastSprint = s.sprint; handSeen = s.phone ? s.phone.hand.reduce((x, y) => x + y, 0) : 0; spot = { on: m.on, hold: m.hold, scan: m.scan, t: 0 }; } };
  }
  const watchers = [];
  function setPaused(v) { paused = v; if (!v) run.kick(); watchers.forEach(f => f()); }

  judge.querySelector('[data-v=pass]').addEventListener('click', () => sim.verdict('pass'));
  judge.querySelector('[data-v=found]').addEventListener('click', () => sim.verdict('found'));

  new ResizeObserver(resize).observe(root); resize();
  const run = loop(root, frame);
  return {
    sim, play, resize, onChange: f => watchers.push(f),
    open(onClick, onDone) { intro = { t: 0, onClick, onDone }; },
    settle() { until(() => s.t > 27); snap = true; setPaused(true); sync(); paint(0); },
    get paused() { return paused; }, set paused(v) { setPaused(v); },
    get speed() { return speed; }, set speed(v) { speed = v; watchers.forEach(f => f()); },
    get manual() { return s.manual; }, set manual(v) { sim.setManual(v); setPaused(false); watchers.forEach(f => f()); },
    // where the lit part of a moment starts, in the picture's own pixels
    top: id => Math.min(...MOMENTS[id].on.map(n => n === 'cells' ? L.shelf.y : n === 'chat' ? (L.wide ? 0 : L.bubble.y) : L[n].y)),
    cell: i => ({ rect: L.cells[i], task: s.cells[i] == null ? null : s.tasks[s.cells[i]] }),
    spot: i => ({ ...vis[i] }),
    canvas, repaint: () => { snap = true; paint(0); },
  };
}
