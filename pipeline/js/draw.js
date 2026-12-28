// Everything on the page is drawn from a handful of parts: the pixels off the
// pxlshpr ship (with eyes), dither instead of gradients, dotted pipes, a phone,
// and the cursor, which is always you.

export const PX = { purple: '#C084FC', pink: '#F472B6', orange: '#FB923C', teal: '#2DD4BF', gold: '#FBBF24' };
export const DEEP = { purple: '#5B3799', pink: '#7E2C63', orange: '#7D4320', teal: '#18585A', gold: '#644B12' }; // to sit under pale words
export const INK = '#1F1235';
export const WHITE = '#FFFFFF';

// The ten pixels, lined up as a small ship: two engines a side, the wings, and the nose last.
export const LOGO = [
  { x: 29, y: 99, c: 'purple' }, { x: 56, y: 99, c: 'pink' }, { x: 110, y: 99, c: 'orange' }, { x: 137, y: 99, c: 'pink' },
  { x: 83, y: 72, c: 'teal' }, { x: 56, y: 72, c: 'purple' }, { x: 110, y: 72, c: 'pink' },
  { x: 29, y: 72, c: 'orange' }, { x: 137, y: 72, c: 'pink' }, { x: 83, y: 45, c: 'teal' },
];
export const LOGO_BOX = { x: 40, y: 45, w: 108, h: 116 }; // pixels and cursor together

// Theme colours come from the stylesheet, so light and dark live in one place.
export const theme = { ground: '#F3EFFC', panel: '#FFFFFF', line: '#D5CAEE', ink: INK, soft: '#6F6390' };
export function readTheme() {
  const c = getComputedStyle(document.documentElement);
  for (const k of Object.keys(theme)) { const v = c.getPropertyValue('--' + k).trim(); if (v) theme[k] = v; }
}

// The phone says light or dark. An extension that darkens every page changes the page but not what
// is drawn here, so words would be lost on it: when plain white no longer comes out white, all of it goes dark.
const night = matchMedia('(prefers-color-scheme: dark)'), white = document.createElement('i'), told = [];
export const onTheme = fn => told.push(fn);
let dark = night.matches, shade = false;
export const shaded = () => shade; // true: something has darkened the page, so its words are pale whatever we asked for
function look() {
  const [r = 255, g = 255, b = 255] = (getComputedStyle(white).backgroundColor.match(/[\d.]+/g) || []).map(Number);
  shade = r + g + b < 384; const now = night.matches || shade;
  document.documentElement.classList.toggle('dark', now);
  if (now !== dark) { dark = now; told.forEach(fn => fn()); }
}
white.className = 'white'; document.body.append(white); look();
night.addEventListener('change', look);
const watch = new MutationObserver(look); watch.observe(document.documentElement, { attributes: true }); watch.observe(document.head, { childList: true });
for (const s of [.3, 1, 2.5, 6]) setTimeout(look, s * 1000);

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  out: t => 1 - Math.pow(1 - clamp(t), 3),
  in: t => Math.pow(clamp(t), 3),
  io: t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  back: t => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
// part(t, a, b): where t sits between a and b, 0 to 1
export const part = (t, a, b) => clamp((t - a) / (b - a));

export function rr(g, x, y, w, h, r) {
  g.beginPath(); g.roundRect(x, y, w, h, Array.isArray(r) ? r : Math.max(0, Math.min(r, w / 2, h / 2)));
}
export function box(g, x, y, w, h, r, fill, stroke, lw = 2) {
  rr(g, x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}

// ---- Dither -----------------------------------------------------------------
// An 8 x 8 ordered pattern: level 0 is empty, 1 is solid, and everything in
// between is made of whole pixels.
const B8 = (() => {
  let m = [[0]];
  for (let n = 1; n < 8; n *= 2) {
    const r = Array.from({ length: n * 2 }, () => Array(n * 2));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = m[y][x] * 4; r[y][x] = v; r[y][x + n] = v + 2; r[y + n][x] = v + 3; r[y + n][x + n] = v + 1;
    }
    m = r;
  }
  return m.map(row => row.map(v => (v + .5) / 64));
})();

const tiles = new Map();
function tile(g, u, color, level) {
  const d = g.getTransform().a || 1, n = Math.max(1, Math.round(u * Math.min(d, 3))), step = Math.round(level * 32), key = `${color}|${n}|${step}`;
  let c = tiles.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = n * 8;
    const q = c.getContext('2d'); q.fillStyle = color;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (step / 32 > B8[j][i]) q.fillRect(i * n, j * n, n, n);
    tiles.set(key, c);
  }
  const p = g.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().scale(u / n)); return p;
}

// level: a number, or a function of (column 0..1, row 0..1)
export function dither(g, x, y, w, h, u, color, level, ox = 0, oy = 0) {
  const nx = Math.ceil(w / u), ny = Math.ceil(h / u), f = typeof level === 'function';
  if (!f && level <= 0) return;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = color;
  if (!f && level >= 1) { g.fillRect(x, y, w, h); g.restore(); return; }
  if (!f) { g.fillStyle = tile(g, u, color, level); g.translate(x, y); g.fillRect(0, 0, w, h); g.restore(); return; }
  g.beginPath();
  for (let j = 0; j < ny; j++) {
    let run = -1;
    for (let i = 0; i <= nx; i++) {
      const on = i < nx && (f ? level((i + .5) / nx, (j + .5) / ny) : level) > B8[(j + oy) & 7][(i + ox) & 7];
      if (on && run < 0) run = i;
      if (!on && run >= 0) { g.rect(x + run * u, y + j * u, (i - run) * u, u); run = -1; }
    }
  }
  g.fill(); g.restore();
}

// ---- A pixel with eyes ------------------------------------------------------
// x, y is its middle; s its side. mood: ok, happy, sleep, worry, read, focus, wow
export function critter(g, x, y, s, color, o = {}) {
  const { lx = 0, ly = 0, blink = 0, mood = 'ok', sq = 0, rot = 0, rim = null, eyes = 1, dead = false, eye = INK } = o;
  g.save();
  g.translate(x, y + s / 2);
  if (rot) { g.translate(0, -s / 2); g.rotate(rot); g.translate(0, s / 2); }
  g.scale(1 + sq * .6, 1 - sq);
  g.translate(0, -s / 2);
  if (rim) { box(g, -s / 2 - s * .09, -s / 2 - s * .09, s * 1.18, s * 1.18, s * .25, rim); }
  box(g, -s / 2, -s / 2, s, s, s * .185, color);
  if (eyes > 0 && !dead) {
    g.globalAlpha *= eyes;
    const ex = s * .175, ey = -s * .06 + ly * s * .11, dx = lx * s * .13;
    g.fillStyle = eye; g.strokeStyle = eye; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const side of [-1, 1]) {
      const cx = side * ex + dx;
      if (mood === 'happy') {
        g.lineWidth = s * .085; g.beginPath(); g.arc(cx, ey + s * .05, s * .085, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      } else if (mood === 'sleep') {
        g.lineWidth = s * .07; g.beginPath(); g.moveTo(cx - s * .08, ey + s * .05); g.lineTo(cx + s * .08, ey + s * .05); g.stroke();
      } else {
        let w = s * .115, h = s * .26;
        if (mood === 'read' || mood === 'focus') h = s * .17;
        if (mood === 'wow') { w = s * .14; h = s * .3; }
        h *= 1 - .88 * blink;
        rr(g, cx - w / 2, ey - h / 2 + (mood === 'focus' ? s * .04 : 0), w, h, w / 2); g.fill();
        if (mood === 'worry') { g.lineWidth = s * .055; g.beginPath(); g.moveTo(cx - side * s * .09, ey - s * .23); g.lineTo(cx + side * s * .08, ey - s * .175); g.stroke(); }
      }
    }
  }
  g.restore();
}
// A steady, natural blink: closed for a tenth of a second every few seconds.
export function blinkAt(t, seed = 0) {
  const p = 2.9 + (seed * 1.7) % 2.1, a = (t + seed * 1.37) % p;
  return a < .14 ? Math.sin(a / .14 * Math.PI) : 0;
}

// The body of a thing being shipped: the pixel without its eyes.
export function parcel(g, x, y, s, color, o = {}) {
  critter(g, x, y, s, color, { ...o, eyes: 0 });
  if (o.tape !== false) { g.save(); g.fillStyle = 'rgba(31,18,53,.22)'; g.fillRect(x - s * .07, y - s / 2, s * .14, s); g.restore(); }
}

// ---- You --------------------------------------------------------------------
const CURSOR = 'M147.123,133.034 L111.991,101.394 C111.03,100.529 109.491,101.178 109.451,102.464 L108.001,149.499 C107.933,151.674 110.397,152.997 112.196,151.749 L121.082,145.593 C121.956,144.989 123.17,145.333 123.585,146.307 L128.299,157.317 C129.494,160.106 132.672,161.72 135.546,160.684 C138.608,159.577 140.076,156.171 138.818,153.234 L133.98,141.932 C133.563,140.961 134.156,139.854 135.201,139.651 L145.841,137.588 C147.995,137.172 148.749,134.497 147.123,133.034 Z';
let cursorPath;
// tip of the arrow at x, y; s is its height
export function cursor(g, x, y, s, o = {}) {
  cursorPath ||= new Path2D(CURSOR);
  const k = s / 60 * (1 - (o.press || 0) * .16);
  g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(k, k); g.translate(-109.6, -100.8);
  g.lineJoin = 'round'; g.strokeStyle = o.rim || INK; g.lineWidth = 7; g.stroke(cursorPath);
  const gr = g.createLinearGradient(104, 101, 150, 160);
  gr.addColorStop(0, PX.purple); gr.addColorStop(.5, PX.pink); gr.addColorStop(1, PX.teal);
  g.fillStyle = gr; g.fill(cursorPath);
  g.restore();
}

// ---- Pipes ------------------------------------------------------------------
// A pipe is a list of points; `along` walks it.
export function measure(pts) {
  let L = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
  return { pts, seg, L };
}
export function along(m, t) {
  let d = clamp(t) * m.L;
  for (let i = 0; i < m.seg.length; i++) {
    if (d <= m.seg[i] || i === m.seg.length - 1) {
      const k = m.seg[i] ? d / m.seg[i] : 0, a = m.pts[i], b = m.pts[i + 1];
      return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
    }
    d -= m.seg[i];
  }
  return m.pts[0];
}
export function pipe(g, m, color, u = 3, step = 9, from = 0, to = 1) {
  g.fillStyle = color; g.beginPath();
  const n = Math.round(m.L / step);
  for (let i = 0; i <= n; i++) {
    const k = i / n; if (k < from || k > to) continue;
    const [x, y] = along(m, k); g.rect(x - u / 2, y - u / 2, u, u);
  }
  g.fill();
}

// ---- Words ------------------------------------------------------------------
export function text(g, str, x, y, size, color, o = {}) {
  g.save(); g.font = `${o.w || 600} ${size}px ${o.f || 'Handjet'}, sans-serif`;
  g.textAlign = o.a || 'left'; g.textBaseline = o.b || 'alphabetic'; g.fillStyle = color;
  if (o.alpha != null) g.globalAlpha *= o.alpha;
  // Safari remembers words first drawn at zero opacity and keeps them invisible, so never draw those.
  if (g.globalAlpha > .004) g.fillText(str, x, y); const w = o.measure ? g.measureText(str).width : 0; g.restore(); return w;
}

export function tick(g, x, y, s, color, p = 1) {
  g.save(); g.strokeStyle = color; g.lineWidth = s * .2; g.lineCap = 'round'; g.lineJoin = 'round';
  const m = measure([[x - s * .34, y + s * .02], [x - s * .08, y + s * .28], [x + s * .38, y - s * .28]]);
  g.beginPath(); g.moveTo(...m.pts[0]);
  for (let i = 1; i <= 8; i++) g.lineTo(...along(m, p * i / 8));
  g.stroke(); g.restore();
}
export function cross(g, x, y, s, color) {
  g.save(); g.strokeStyle = color; g.lineWidth = s * .2; g.lineCap = 'round'; const k = s * .28;
  g.beginPath(); g.moveTo(x - k, y - k); g.lineTo(x + k, y + k); g.moveTo(x + k, y - k); g.lineTo(x - k, y + k); g.stroke(); g.restore();
}

// ---- A phone ----------------------------------------------------------------
export function phone(g, x, y, w, h, screen, frame = INK) {
  box(g, x, y, w, h, w * .2, frame);
  const b = Math.max(2, w * .055);
  box(g, x + b, y + b, w - b * 2, h - b * 2, w * .15, screen);
  box(g, x + w / 2 - w * .13, y + b + h * .022, w * .26, Math.max(2, h * .028), 9, frame);
}

// A code or text line made of blocks, for anything too small to read.
export function lines(g, x, y, w, n, gap, color, seed = 1, p = 1, hgt = 4) {
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const k = clamp(p * n - i); if (k <= 0) break;
    const full = w * (.45 + .55 * Math.abs(Math.sin(seed * 7.3 + i * 2.1)));
    rr(g, x, y + i * gap, full * k, hgt, hgt / 2); g.fill();
  }
}

// ---- Canvas plumbing --------------------------------------------------------
export function fit(canvas, w, h, cap = 3) {
  const d = Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
  const W = Math.round(w * d), H = Math.round(h * d);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; }
  const g = canvas.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return g;
}

export const still = matchMedia('(prefers-reduced-motion: reduce)');

// Run `frame(dt, t)` only while `target` is on screen and the tab is visible.
export function loop(target, frame) {
  let on = false, id = 0, last = 0, t = 0;
  const tick = now => {
    id = 0; if (!on || document.hidden) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt;
    frame(dt, t); id = requestAnimationFrame(tick);
  };
  const go = () => { if (on && !document.hidden && !id) { last = performance.now(); id = requestAnimationFrame(tick); } };
  new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; go(); }, { rootMargin: '60px' }).observe(target);
  document.addEventListener('visibilitychange', go);
  return { kick: go };
}

// ---- Things that live in a cell, in design units: y is where it stands -------
export function folder(g, x, y, w, h, color, label, o = {}) {
  const t = o.tab || 15; g.save(); if (o.alpha != null) g.globalAlpha *= o.alpha;
  g.fillStyle = color; g.beginPath(); g.roundRect(x - w / 2, y - h - t, w * .56, t + 12, [7, 7, 0, 0]); g.fill();
  box(g, x - w / 2, y - h, w, h, [0, 8, 8, 8], color);
  if (label) text(g, label, x - w / 2 + 8, y - h - t + 12.5, 11.5, o.ink || INK, { f: 'JetBrains Mono', w: 500 });
  g.restore();
}
export function chip(g, x, y, str, fill, ink = INK, o = {}) { // x is its left edge (or right edge with a: 'right')
  g.save(); g.font = '500 12.5px "Space Grotesk", sans-serif'; const w = g.measureText(str).width + 16, l = o.a === 'right' ? x - w : o.a === 'center' ? x - w / 2 : x; g.restore();
  g.save(); g.translate(l + w / 2, y); g.scale(1, o.flip ?? 1); box(g, -w / 2, -11, w, 22, 6, fill); text(g, str, 0, 4.4, 12.5, ink, { f: 'Space Grotesk', w: 500, a: 'center' }); g.restore(); return w;
}
export function laptop(g, x, y, w, h, body, o = {}) {
  box(g, x - w / 2, y - h - 5, w, h, 6, body); box(g, x - w / 2 - w * .09, y - 6, w * 1.18, 6, 3, body);
  if (o.screen) box(g, x - w / 2 + 4, y - h - 1, w - 8, h - 8, 3, o.screen);
}
export function dots(g, pts, color, u = 8, line = 3) {
  g.strokeStyle = color; g.lineWidth = line; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
  g.fillStyle = color; for (const p of pts) if (p[2] !== 0) { const s = u * (p[2] ?? 1); box(g, p[0] - s / 2, p[1] - s / 2, s, s, s * .2, color); }
}
export function bubble(g, x, y, str, fill, ink, o = {}) { // a line of speech; its tail points down at x
  g.save(); g.translate(x, y); g.scale(o.p ?? 1, o.p ?? 1); g.font = '500 14px "Space Grotesk", sans-serif'; const w = g.measureText(str).width + 22, dx = o.dx || 0;
  g.fillStyle = fill; g.beginPath(); g.moveTo(-6, -9); g.lineTo(0, 0); g.lineTo(6, -9); g.fill();
  box(g, -w / 2 + dx, -39, w, 31, 8, fill); text(g, str, dx, -18.5, 14, ink, { f: 'Space Grotesk', w: 500, a: 'center' }); g.restore();
}
