// The face at the top. The ship flies along under it and shoots it into place, pixel by pixel; under a finger it falls apart again.
import { still } from './base.js';
const N = 22, C = 12, W = N * C, BRAND = [[31, 18, 53], [139, 79, 217], [244, 114, 182], [251, 146, 60], [251, 191, 36], [243, 239, 252]];
export function face(stage) {
  const cv = stage.querySelector('canvas'), img = stage.querySelector('img'), g = cv.getContext('2d'), ship = Object.assign(new Image(), { src: '/ship/ship.svg' });
  if (still) return;
  let w, h, r, ox, oy = 14, cells = [], shots = [], bits = [], t0 = 0, fine = 0, sx = 0, aim = null, phase = 'wait', seen = true, last = 0, photo = [], stars = [], touched = [];
  const size = () => { r = Math.min(3, devicePixelRatio || 1); w = stage.clientWidth; h = stage.clientHeight; cv.width = w * r; cv.height = h * r; ox = Math.round((w - W) / 2); stars = Array.from({ length: Math.round(w / 16) }, (_, i) => ({ x: (i * 97.3 % w), y: (i * 61.7 % (h - 30)), s: 3 + i % 3, c: ['#C084FC', '#F472B6', '#FB923C', '#2DD4BF', '#FBBF24'][i % 5], p: i * 1.7 })); };
  // the photo at four sizes: 22 squares wide, 44, 88 and as it is
  const cut = n => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 96, 34, 300, 300, 0, 0, n, n); return c; };
  const inside = (x, y) => Math.max(0, Math.abs(x - N / 2 + .5) - 3.5) ** 2 + Math.max(0, Math.abs(y - N / 2 + .5) - 3.5) ** 2 < 53; // a square with pixel corners
  const begin = t => {
    phase = 'build'; t0 = t; fine = 0; shots = []; const sweep = 760;
    for (const c of cells) { c.on = 0; const n = Math.floor(Math.random() * 3), p = c.x / (N - 1); c.at = 420 + n * sweep + (n % 2 ? 1 - p : p) * sweep * .92 + Math.random() * 60; }
  };
  const ready = () => {
    photo = [N, 44, 88, 300].map(cut); const d = photo[0].getContext('2d').getImageData(0, 0, N, N).data; cells = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (inside(x, y)) {
      const i = (y * N + x) * 4, l = (.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]) / 255, b = BRAND[Math.min(5, Math.floor((l - .12) * 6.6)) < 0 ? 0 : Math.min(5, Math.floor((l - .12) * 6.6))];
      cells.push({ x, y, c: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`, b: `rgb(${b})`, on: 0, at: 0 });
    }
    requestAnimationFrame(t => { begin(t); last = t; frame(t); });
  };
  const burst = (px, py) => { for (const c of cells) if (c.on) { const dx = ox + (c.x + .5) * C - px, dy = oy + (c.y + .5) * C - py, k = 520 / (40 + Math.hypot(dx, dy)); bits.push({ x: ox + c.x * C, y: oy + c.y * C, vx: dx * k * .055 + (Math.random() - .5) * 2, vy: dy * k * .05 - 2 - Math.random() * 2, c: c.c }); c.on = 0; } phase = 'gone'; t0 = last; };
  const frame = t => {
    if (!seen) return; const dt = Math.min(40, t - last), f = dt / 16.7; last = t;
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    for (const s of stars) { g.globalAlpha = .25 + .55 * Math.abs(Math.sin(t / 900 + s.p)); g.fillStyle = s.c; if (s.x < ox - 8 || s.x > ox + W + 8 || s.y > oy + W + 8) g.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s); }
    g.globalAlpha = 1; const e = t - t0;
    // where the ship is
    let to;
    if (phase === 'build') { const q = Math.max(0, e - 420) / 760, n = Math.floor(q), p = q % 1; to = q >= 3 ? ox + W / 2 : ox + (n % 2 ? 1 - p : p) * W; } else to = aim ?? ox + W / 2 + Math.sin(t / 1900) * W * .3;
    sx += (to - sx) * Math.min(1, (phase === 'build' ? .34 : .09) * f); const sy = oy + W + 26 + Math.max(0, 1 - e / 420) * (phase === 'build' && !fine ? 40 : 0) + Math.sin(t / 420) * 2;
    if (phase === 'build') {
      let left = 0;
      for (const c of cells) if (!c.on) { left++; if (e > c.at && !c.shot) { c.shot = 1; shots.push({ c, x: ox + c.x * C, y: sy, }); } }
      if (!left) { phase = 'fine'; t0 = t; }
    }
    shots = shots.filter(s => { const ty = oy + s.c.y * C; s.y -= 21 * f; if (s.y <= ty) { s.c.on = t; s.c.shot = 0; return false; } g.fillStyle = s.c.b; g.fillRect(s.x + 3, s.y, C - 6, C + 4); return true; });
    if (phase === 'fine') { fine = Math.min(4, 1 + Math.floor((t - t0) / 150)); if (fine === 4) phase = 'idle'; }
    if (phase === 'gone' && e > 900) { for (const c of cells) c.shot = 0; begin(t); }
    if (fine > 1 && phase !== 'gone' && phase !== 'build') {
      const im = photo[fine - 1]; g.save(); g.beginPath(); for (const c of cells) g.rect(ox + c.x * C, oy + c.y * C, C + .4, C + .4); g.clip(); g.imageSmoothingEnabled = fine === 4; g.drawImage(im, ox, oy, W, W); g.restore();
      touched = touched.filter(p => t - p.t < 900);
      for (const c of cells) { let a = 0; for (const p of touched) if (Math.hypot(ox + (c.x + .5) * C - p.x, oy + (c.y + .5) * C - p.y) < 34) a = Math.max(a, 1 - (t - p.t) / 900); if (a > .1) { g.fillStyle = a > .75 ? c.b : c.c; g.fillRect(ox + c.x * C, oy + c.y * C, C, C); } }
    } else for (const c of cells) if (c.on) { const a = Math.min(1, (t - c.on) / 130), z = C * (1 + .5 * Math.sin(a * Math.PI)); g.fillStyle = t - c.on < 460 ? c.b : c.c; g.fillRect(ox + (c.x + .5) * C - z / 2, oy + (c.y + .5) * C - z / 2, z, z); }
    bits = bits.filter(b => { b.vy += .34 * f; b.x += b.vx * f; b.y += b.vy * f; g.fillStyle = b.c; g.fillRect(b.x, b.y, C, C); return b.y < h + 20; });
    if (ship.complete && ship.naturalWidth) { g.imageSmoothingEnabled = false; g.save(); g.translate(Math.round(sx), Math.round(sy)); g.rotate(Math.max(-.3, Math.min(.3, (to - sx) * .006))); g.drawImage(ship, -26, 0, 52, 55); g.restore(); }
    requestAnimationFrame(frame);
  };
  const at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }; let down;
  stage.addEventListener('pointerdown', e => { down = at(e); aim = down[0]; });
  stage.addEventListener('pointermove', e => { const [x, y] = at(e); aim = x; if (phase === 'idle') touched.push({ x, y, t: last }); });
  stage.addEventListener('pointerleave', () => aim = null); addEventListener('pointerup', () => { if (matchMedia('(hover: none)').matches) aim = null; });
  stage.addEventListener('click', e => { if (phase === 'idle') burst(...at(e)); });
  size(); addEventListener('resize', () => { if (stage.clientWidth !== w) size(); });
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was && cells.length) { last = performance.now(); requestAnimationFrame(frame); } }).observe(stage);
  img.decode().then(ready, () => img.style.visibility = 'visible');
}
