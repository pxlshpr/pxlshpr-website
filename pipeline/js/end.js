// The ending: the ten come home, make a ship and light its engines. Tap one and it jumps.
import { PX, LOGO, INK, clamp, lerp, ease, part, critter, blinkAt } from './draw.js';
import { scene, still } from './scene.js';

export function initEnd(host) {
  const K = 1.95, CX = 179, TOP = 26, spot = i => [CX + (LOGO[i].x + 11 - 94) * K, TOP + (LOGO[i].y + 11 - 45) * K];
  const hop = Array(10).fill(9); let t = still.matches ? 9 : -1, eye = null, zoom = 1, left = 0;
  const s = scene(host, 358, 286, (g, { C, T, dt }) => {
    if (t >= 0) t += dt; zoom = Math.min(host.clientWidth / 358, 1.6); left = (host.clientWidth - 358 * zoom) / 2;
    const press = Math.sin(part(t, 2.05, 2.3) * Math.PI);
    for (let i = 0; i < 10; i++) {
      hop[i] += dt; const [x, y] = spot(i), go = part(t, .2 + i * .1, .78 + i * .1), e = ease.io(go), up = hop[i] < .5 ? Math.sin(hop[i] / .5 * Math.PI) * 24 : 0, land = part(hop[i], .5, .66);
      const X = lerp(20 + i * 35.3, x, e), Y = lerp(262, y, e) - Math.sin(go * Math.PI) * 34 - up, S = lerp(27, 22 * K, e);
      let lx = Math.sin(T * .6 + i) * .3, ly = 0; if (eye) { const dx = eye[0] - X, dy = eye[1] - Y, d = Math.hypot(dx, dy) || 1, k = clamp(d / 40); lx = dx / d * k; ly = dy / d * k; } else if (go > 0 && go < 1) ly = -1;
      critter(g, X, Y, S, PX[LOGO[i].c], { mood: go <= 0 ? 'sleep' : go < 1 || up ? 'wow' : t > 2.1 && t < 4 ? 'happy' : 'ok', lx, ly, blink: go <= 0 ? 0 : blinkAt(T, i), sq: press * .2 + (land > 0 && land < 1 ? Math.sin(land * Math.PI) * .18 : 0), rot: Math.sin(go * Math.PI) * (i % 2 ? .22 : -.22) });
    }
    // the engines: small squares of fire under the four at the bottom
    const lit = part(t, 1.7, 2.3); if (lit > 0) for (let i = 0; i < 4; i++) { const [x, y] = spot(i), w = 22 * K, n = 2 + Math.floor((Math.sin(T * 13 + i * 2.1) + 1) * 1.4); for (let j = 0; j < n; j++) { const u = w * (.62 - j * .15) * lit; g.fillStyle = j % 2 ? PX.orange : PX.gold; g.fillRect(x - u / 2, y + w / 2 + 5 + j * 9, u, 7); } }
  }, { max: 1.6, seen: () => { if (t < 0) t = 0; } });
  const where = e => { const b = host.getBoundingClientRect(); return [(e.clientX - b.left - left) / zoom, (e.clientY - b.top) / zoom]; };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') eye = where(e); }, { passive: true });
  host.addEventListener('pointerdown', e => { eye = where(e); if (t < 2.3 || still.matches) return; const i = LOGO.findIndex((_, j) => { const [x, y] = spot(j); return Math.abs(eye[0] - x) < 25 && Math.abs(eye[1] - y) < 25; }); if (i >= 0) hop[i] = 0; });
  void INK; void s;
}
