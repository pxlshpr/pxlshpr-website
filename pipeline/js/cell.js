// Inside one cell. The cell you tapped grows until it fills the screen, and its
// pixel walks you through a task's whole life: seven stops on one long floor.
// Swiping is native scrolling; the canvas behind only follows it.
import {
  PX, DEEP, INK, LOGO, shaded, theme, clamp, lerp, ease, part, box, rr, dither, critter, blinkAt, cursor, measure, along,
  text, tick, phone, fit, still, folder, chip, laptop, dots, bubble,
} from './draw.js';

const word = st => ({ clone: 'cloning', work: 'working', ready: 'done', landing: 'merged' })[st] || st;
const hop = (t, h = 16, f = 5) => Math.abs(Math.sin(t * f)) * h;
const arc = (a, b, p, h) => ({ x: lerp(a.x, b.x, ease.io(p)), y: lerp(a.y, b.y, ease.io(p)) - Math.sin(clamp(p) * Math.PI) * h });
function fitted(g, str, x, y, size, max, color, o = {}) { g.save(); g.font = `600 ${size}px Handjet, sans-serif`; const w = g.measureText(str).width; g.restore(); text(g, str, x, y, Math.min(size, size * max / w), color, o); }
const rowsOf = (g, x, y, w, n, gap, h, color, seed, p = n) => { for (let i = 0; i < n; i++) { const k = clamp(p - i); if (k > 0) box(g, x, y + i * gap, w * (.5 + .5 * Math.abs(Math.sin(seed + i * 2.1))) * k, h, h / 2, color); } };

// Each stop is drawn in its own box, 340 wide and 300 high, standing on y = 0.
// `t` is how long someone has been looking at it, `T` never stops.
const STOPS = [
  { // the task is read
    pose: t => t < 3.5 ? { x: -98, y: 0, mood: t < .85 ? 'ok' : 'read', lx: .55 + Math.sin(t * 5) * .45, ly: lerp(-.9, .5, part(t, 1.6, 3.2)) } : { x: -98, y: -hop(t - 3.5, 14) * (t < 5 ? 1 : 0), mood: 'happy' },
    draw(g, t, c, k) {
      const cmd = `/cw ${k.id}`, n = Math.floor(clamp(t / .7) * cmd.length);
      box(g, -148, -168, 104, 36, 9, theme.ink); g.fillStyle = theme.ink; g.beginPath(); g.moveTo(-106, -134); g.lineTo(-98, -122); g.lineTo(-90, -134); g.fill();
      const w = text(g, cmd.slice(0, n), -136, -144, 17, theme.panel, { f: 'JetBrains Mono', w: 500, measure: true });
      if (t < 1 && t % .5 < .3) { g.fillStyle = PX.gold; g.fillRect(-134 + w, -158, 8, 17); }
      const d = ease.back(part(t, .8, 1.3)); if (d <= 0) return;
      const x = -26, W = 184, H = 236, y = lerp(-H - 260, -H - 18, d);
      g.fillStyle = theme.ink; g.fillRect(x + 26, y + H - 4, 7, 24); g.fillRect(x + W - 33, y + H - 4, 7, 24);
      box(g, x, y, W, H, 10, theme.ground); box(g, x, y, W, 8, [10, 10, 0, 0], c);
      text(g, String(k.id), x + 14, y + 48, 42, theme.ink, { w: 700 });
      const f = part(t, 3.2, 3.5), doing = f > .5; chip(g, x + W - 12, y + 34, doing ? 'Doing' : 'To do', doing ? PX.gold : theme.line, doing ? INK : theme.ink, { a: 'right', flip: Math.abs(Math.cos(f * Math.PI)) });
      fitted(g, k.name, x + 14, y + 78, 25, W - 28, theme.ink);
      for (let i = 0; i < 4; i++) { const on = part(t, 1.6 + i * .32, 1.85 + i * .32), bw = (W - 28) * [.98, .86, .94, .5][i]; box(g, x + 14, y + 94 + i * 15, bw, 6, 3, theme.line); box(g, x + 14, y + 94 + i * 15, bw * on, 6, 3, c); }
      for (let i = 0; i < 2; i++) { // two pictures came with it
        const px = x + 14 + i * 80, py = y + 162; g.save(); rr(g, px, py, 74, 58, 6); g.clip(); g.fillStyle = theme.line; g.fillRect(px, py, 74, 58);
        dither(g, px, py, 74, 58, 4, i ? PX.teal : PX.purple, (u, v) => v * 1.1 - .1); g.fillStyle = PX.gold; g.fillRect(px + 48 - i * 32, py + 10, 12, 12);
        g.fillStyle = theme.ink; for (let j = 0; j < 9; j++) { const hh = 8 + Math.round(Math.abs(Math.sin(j * .9 + i * 2)) * 4) * 4; g.fillRect(px + j * 8.4, py + 58 - hh, 8.6, hh); } g.restore();
      }
    },
  },
  { // the clone
    pose: t => { const p = part(t, 2.7, 3.3); if (p <= 0) return { x: -84, y: -121, mood: 'wow', lx: t > .4 ? .9 : 0, ly: .8 }; const q = arc({ x: -84, y: -121 }, { x: 84, y: -121 }, p, 54); return { x: q.x, y: q.y - (p >= 1 && t < 5 ? hop(t - 3.3, 10) : 0), mood: 'happy' }; },
    draw(g, t, c, k, T) {
      const p = ease.io(part(t, .5, 1.8)), x = lerp(-84, 84, p), base = [-44, -22, 0, 22];
      folder(g, -84, 0, 134, 106, theme.line, 'app', { ink: theme.ink });
      dots(g, base.map(v => [-84 + v, -40]), theme.soft, 10);
      if (p > 0) {
        if (p < 1) for (let i = 1; i < 4; i++) { const q = x - i * 26 * (1 - p) - 12; if (q > -84) folder(g, q, 0, 134, 106, c, '', { alpha: .18 }); }
        folder(g, x, 0, 134, 106, c, `app-${k.id}`); dots(g, base.map(v => [x + v, -40]), INK, 10);
        const b = part(t, 3.2, 3.9); if (b > 0) { const m = measure([[x + 22, -40], [x + 36, -66], [x + 54, -66]]), e = along(m, b); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 22, -40); if (b > .5) g.lineTo(x + 36, -66); g.lineTo(...e); g.stroke(); box(g, e[0] - 5, e[1] - 5, 10, 10, 2, '#fff'); }
        text(g, 'branch ' + k.id, x - 54, -78, 19, INK, { alpha: part(t, 3.3, 3.7) });
      }
      for (const [i, s] of ['.env', 'artwork'].entries()) { const q = part(t, 1.9 + i * .22, 2.6 + i * .22); if (q > 0 && q < 1) { const a = arc({ x: -84, y: -60 }, { x: 84, y: -60 }, q, 118); chip(g, a.x, a.y, s, theme.ink, theme.panel, { a: 'center' }); } }
      const sec = Math.round(p * 5); chip(g, 0, -226, t < .5 ? 'copying' : `${sec} second${sec === 1 ? '' : 's'}`, PX.gold, INK, { a: 'center' });
      void T;
    },
  },
  { // the plan
    pose: t => ({ x: -108, y: 0, mood: t < 1.9 ? 'focus' : t < 3.2 ? 'ok' : 'focus', lx: t < 1.9 ? .5 : .9, ly: t < 1.9 ? -.9 : t < 3.2 ? -.3 : .6, sq: t > 3.4 ? Math.max(0, Math.sin(t * 13)) * .05 : 0 }),
    draw(g, t, c, k, T) {
      for (let i = 0; i < 3; i++) { const q = (t * .9 + i * .33) % 1; if (t < 1.9) box(g, -94 + q * 22 + i * 5, -72 - q * 54, 8 + i, 8 + i, 2, c); }
      const buzz = t > 2.6 && t < 3 ? Math.sin(t * 90) * 2.4 : 0, px = 62 + buzz, py = -212, pw = 104, ph = 206;
      phone(g, px, py, pw, ph, theme.ground, theme.ink);
      const got = part(t, 2.55, 2.75), rowsAt = (x, y, w, n, z, p) => { for (let i = 0; i < 4; i++) { const q = clamp(p * 4 - i); if (q <= 0) continue; box(g, x, y + i * 21 * z, 10 * z, 10 * z, 2, i === n ? PX.gold : c); box(g, x + 16 * z, y + (i * 21 + 2) * z, (w - 16 * z) * [.9, .7, .82, .5][i] * q, 6 * z, 3 * z, theme.ink); } };
      if (got > 0) {
        g.save(); g.globalAlpha = got; text(g, 'The plan', px + 15, py + 48, 21, theme.ink); rowsAt(px + 15, py + 62, 76, 2, .86, 1);
        box(g, px + 14, py + 164, 76, 26, 7, theme.line); text(g, 'Stop', px + 52, py + 182, 14, theme.ink, { f: 'Space Grotesk', w: 500, a: 'center' }); g.restore();
        box(g, px + 14, py + 148, 76, 5, 2.5, theme.line); box(g, px + 14, py + 148, 76 * part(t, 3, 5.4), 5, 2.5, c);
      }
      const fly = part(t, 1.95, 2.6); if (t > .3 && fly < 1) {
        const a = ease.back(part(t, .3, .7)), q = arc({ x: -14, y: -190 }, { x: px + pw / 2, y: py + 92 }, fly, 26), z = lerp(1, .62, ease.io(fly)) * a;
        g.save(); g.translate(q.x, q.y); g.rotate(-.05 * (1 - fly)); g.scale(z, z); box(g, -58, -58, 116, 112, 8, theme.ground); rowsAt(-44, -42, 90, 2, 1, part(t, .6, 1.8)); g.restore();
      }
      const near = ease.io(part(t, 3, 3.6)) * (1 - ease.io(part(t, 4.5, 5.1))); if (t > 2.7 && t < 5.1) { g.save(); g.globalAlpha = Math.min(part(t, 2.7, 3), 1 - part(t, 4.8, 5.1)); cursor(g, lerp(150, px + 74, near), lerp(-30, py + 180, near), 34, { rim: theme.panel }); g.restore(); }
      void T;
    },
  },
  { // the work, commit by commit
    pose: (t, T) => ({ x: -114, y: 0, mood: 'focus', lx: .9, ly: .1 + Math.sin(T * 3) * .5, sq: Math.max(0, Math.sin(T * 14)) * .06 }),
    draw(g, t, c, k, T) {
      laptop(g, -10, 0, 118, 80, theme.ink); const roll = (T * 1.7) % 1, base = Math.floor(T * 1.7);
      g.save(); g.beginPath(); g.rect(-62, -80, 104, 68); g.clip(); for (let i = 0; i < 6; i++) box(g, -58 + ((base + i) % 3) * 8, -78 + (i - roll) * 12.5 + 6, 74 * (.35 + .6 * Math.abs(Math.sin((base + i) * 2.3))) * (i === 5 ? roll : 1), 5, 2.5, (base + i) % 4 === 1 ? c : theme.panel); g.restore();
      // main above, this task's branch below it, and GitHub at the end of the line
      const Y = -252, B = -208, at = [1, 2.1, 3.2];
      text(g, 'main', -166, Y - 10, 19, theme.soft); dots(g, [[-160, Y], [-126, Y], [-92, Y], [66, Y, 0]], theme.soft, 9);
      const reach = [-64, -24, 16], end = t < at[0] ? -78 : t < at[1] ? reach[0] : t < at[2] ? reach[1] : 66;
      g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(-126, Y + 4); g.lineTo(-104, B); g.lineTo(end, B); g.stroke(); text(g, String(k.id), -118, B + 20, 21, theme.ink, { w: 700 });
      reach.forEach((x, i) => { const p = ease.back(part(t, at[i], at[i] + .25)), f = part(t, at[i] - .55, at[i]); if (f > 0 && f < 1) { const q = arc({ x: -10, y: -74 }, { x, y: B }, f, 20); box(g, q.x - 6, q.y - 6, 12, 12, 3, c); } if (p > 0) box(g, x - 7 * p, B - 7 * p, 14 * p, 14 * p, 3, c, theme.panel, 2.5); });
      box(g, 66, -272, 96, 84, 9, theme.ground); text(g, 'GitHub', 114, -248, 21, theme.ink, { a: 'center' });
      const have = at.filter(a => t > a + .35).length; for (let i = 0; i < 3; i++) box(g, 86 + i * 20, -228, 14, 14, 3, i < have ? c : theme.line);
      // any other device can see it
      const ends = [[86, -86], [139, -56]]; for (const [x, y] of ends) { const m = measure([[114, -188], [114, -150], [x, -150], [x, y - 6]]); g.fillStyle = theme.line; for (let d = 4; d < m.L; d += 9) { const [a, b] = along(m, d / m.L); g.fillRect(a - 1.75, b - 1.75, 3.5, 3.5); } for (const a of at) { const f = part(t, a + .4, a + 1); if (f > 0 && f < 1) { const [u, v] = along(m, f); box(g, u - 5, v - 5, 10, 10, 2.5, c); } } }
      const seen = at.filter(a => t > a + .95).length;
      phone(g, 66, -84, 40, 78, theme.ground, theme.ink); for (let i = 0; i < seen; i++) box(g, 79, -66 + i * 17, 14, 12, 3, c);
      laptop(g, 139, 0, 52, 40, theme.ink, { screen: theme.ground }); for (let i = 0; i < seen; i++) box(g, 121 + i * 13, -34, 10, 14, 2.5, c);
    },
  },
  { // the build queue
    pose: t => ({ x: -126, y: -52, mood: t > 4.2 ? 'happy' : 'ok', lx: .9, ly: t < 1.7 ? .2 : -.2, sq: t > 4.2 && t < 5.4 ? hop(t, .1, 8) : 0 }),
    draw(g, t, c, k, T) {
      const roll = (t > .9 && t < 1.7) || (t > 3.5 && t < 4.1), sh = roll ? (t * 60) % 14 : 0;
      box(g, -172, -52, 252, 13, 6, theme.ink); g.fillStyle = theme.panel; for (let x = -164 + sh; x < 74; x += 14) g.fillRect(x, -47.5, 5, 4); g.fillStyle = theme.ink; for (const x of [-150, 50]) g.fillRect(x, -40, 7, 40);
      const px = 98, py = -168, pw = 74, ph = 150, u = 9, S = u * 8, bx = -36;
      const tile = (cx, p, col, alpha = 1, s = 1) => { const n = 8, rows = p * n, done = Math.floor(rows), f = rows - done, L = done % 2 === 0; g.save(); g.globalAlpha *= alpha; g.translate(cx, -52); g.scale(s, s); g.strokeStyle = theme.line; g.lineWidth = 2; g.setLineDash([4, 5]); if (p < 1) g.strokeRect(-S / 2 + 1, -S + 1, S - 2, S - 2); g.setLineDash([]); g.fillStyle = col; if (done) g.fillRect(-S / 2, -done * u, S, done * u); if (p < 1 && f) g.fillRect(L ? -S / 2 : S / 2 - S * f, -(done + 1) * u, S * f, u); if (p >= 1) { rr(g, -S / 2, -S, S, S, 10); } g.restore(); return [cx + (L ? -S / 2 + S * f : S / 2 - S * f), -52 - (done + 1) * u]; };
      const move = ease.io(part(t, .9, 1.6)), mine = part(t, 1.75, 3.45), out = ease.io(part(t, 3.5, 4.2)), other = PX[k.color === 'teal' ? 'pink' : 'teal'];
      let head = null; if (move < 1) head = tile(lerp(bx, 130, move), clamp(.45 + t * .62), other, 1 - part(move, .6, 1)); if (t > .9) { const q = tile(lerp(lerp(-150, bx, move), px + pw / 2, out), mine, c, 1 - part(out, .8, 1), lerp(1, .7, out)); if (t > 1.7) head = q; }
      // the printer
      g.fillStyle = theme.ink; g.fillRect(bx - 62, -178, 7, 128); g.fillRect(bx + 55, -178, 7, 128); g.fillRect(bx - 62, -178, 124, 9);
      const busy = (t < .9 && head) || (t > 1.7 && t < 3.45), hx = busy ? head[0] : bx, hy = busy ? head[1] - 3 : -150; g.fillRect(hx - 2, -172, 4, hy + 160); g.beginPath(); g.moveTo(hx - 11, hy - 18); g.lineTo(hx + 11, hy - 18); g.lineTo(hx + 11, hy - 8); g.lineTo(hx + 3, hy); g.lineTo(hx - 3, hy); g.lineTo(hx - 11, hy - 8); g.fill();
      chip(g, bx, -206, t < .9 ? 'one ahead' : t < 3.5 ? 'your turn' : 'sent', t < .9 ? theme.line : PX.gold, t < .9 ? theme.ink : INK, { a: 'center' });
      phone(g, px, py + (t > 4.1 && t < 4.35 ? Math.sin(t * 90) * 2 : 0), pw, ph, theme.ground, theme.ink);
      const on = ease.back(part(t, 4.05, 4.5)); if (on > 0) { critter(g, px + pw / 2, py + ph * .45, 46 * on, c, { mood: 'happy' }); } void T;
    },
  },
  { // my test
    pose: t => ({ x: -112, y: t > 3.3 && t < 5.2 ? -hop(t - 3.3, 15) : 0, mood: t < 3.2 ? 'worry' : 'happy', lx: .9, ly: -.5 }),
    draw(g, t, c, k, T) {
      const x = -52, y = -262, w = 132, h = 256; phone(g, x, y, w, h, theme.ground, theme.ink);
      fitted(g, k.name, x + 17, y + 50, 21, w - 34, theme.ink); box(g, x + 17, y + 62, w - 34, 26, 7, theme.line); box(g, x + 24, y + 71, 44, 7, 3.5, theme.soft);
      const go = part(t, 1.05, 1.2); box(g, x + w - 43, y + 65, 23, 20, 5, go > 0 ? c : theme.soft);
      const cols = ['purple', 'pink', 'orange', 'teal', 'gold', 'pink']; for (let i = 0; i < 6; i++) { const p = ease.back(part(t, 1.25 + i * .09, 1.55 + i * .09)), cx = x + 17 + (i % 2) * 51 + 23, cy = y + 121 + Math.floor(i / 2) * 47; box(g, cx - 23, cy - 21, 46, 42, 6, theme.line); if (p > 0) { box(g, cx - 23 * p, cy - 21 * p, 46 * p, 42 * p, 6, PX[cols[i]]); if (i === 3) { const v = part(t, 2.55, 2.8); if (v > 0) tick(g, cx, cy, 24, INK, v); } } }
      const pts = [[150, 10], [x + w - 30, y + 80], [x + 93, y + 175], [x + w - 6, y + h - 60]], a = ease.io(part(t, .4, 1)), b = ease.io(part(t, 1.9, 2.4)), d = ease.io(part(t, 2.8, 3.2)); let cx = lerp(pts[0][0], pts[1][0], a), cy = lerp(pts[0][1], pts[1][1], a); cx = lerp(cx, pts[2][0], b); cy = lerp(cy, pts[2][1], b); cx = lerp(cx, pts[3][0], d); cy = lerp(cy, pts[3][1], d);
      const press = Math.max(Math.sin(part(t, 1, 1.25) * Math.PI), Math.sin(part(t, 2.4, 2.65) * Math.PI));
      text(g, 'tests', 98, -196, 13, theme.soft, { f: 'Space Grotesk', w: 500 }); for (let i = 0; i < 10; i++) { const on = t > .5 + i * .22, qx = 98 + (i % 2) * 25, qy = -186 + Math.floor(i / 2) * 25; box(g, qx, qy, 19, 19, 4, on ? PX.teal : theme.line); if (on) tick(g, qx + 9.5, qy + 10, 12, INK); }
      cursor(g, cx, cy, 46, { press, rim: theme.panel });
      const sp = ease.back(part(t, 3.15, 3.45)); if (sp > 0) bubble(g, cx + 14, cy - 8, 'It works', PX.gold, INK, { p: sp, dx: 14 }); void T;
    },
  },
  { // the merge, and the tidying up
    pose(t, T, k) {
      const L = slotAt(k.i), a = part(t, .5, 1.5), b = part(t, 1.6, 2.25); if (b <= 0) { const m = measure([[-116, -96], [-116, -62], [-76, -26], [-30, -26]]), [x, y] = along(m, ease.io(a)); return { x, y: y + 4, mood: a > 0 ? 'happy' : 'ok', lx: .8, ly: a > 0 ? .3 : .8, s: 44 }; }
      const q = arc({ x: -30, y: -22 }, { x: L.x, y: L.y + L.s / 2 }, b, 60); return { x: q.x, y: q.y, s: lerp(44, L.s, ease.io(b)), mood: 'happy', rot: Math.sin(b * Math.PI) * .3 };
    },
    draw(g, t, c, k, T, done) {
      dots(g, [[-172, -26, 0], [-140, -26], [-100, -26], [-30, -26], [36, -26], [96, -26], [172, -26, 0]], theme.soft, 11, 4); text(g, 'main', 134, -40, 20, theme.soft);
      g.strokeStyle = c; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); { const up = part(t, 2.6, 3.5); g.moveTo(lerp(-116, -76, up), lerp(-118, -26, up)); if (up < .6) g.lineTo(-116, -62); g.lineTo(-76, -26); } g.lineTo(-30, -26); g.stroke();
      if (t > 1.5) { const p = ease.back(part(t, 1.5, 1.8)); box(g, -30 - 9 * p, -26 - 9 * p, 18 * p, 18 * p, 4, c, theme.panel, 3); }
      const away = part(t, 2.6, 3.5); folder(g, -110, -118, 104, 72, c, `app-${k.id}`); if (away > 0) dither(g, -166, -212, 114, 96, 6, theme.panel, (u, v) => away * 2.1 - v);
      if (away >= 1) text(g, 'clone gone', -110, -150, 20, theme.soft, { a: 'center', alpha: part(t, 3.5, 3.8) });
      for (let i = 0; i < 10; i++) { const s = slotAt(i); box(g, s.x - s.s / 2 + 1, s.y - s.s / 2 + 1, s.s - 2, s.s - 2, 5, null, theme.line, 2); if (done[i] && i !== k.i) critter(g, s.x, s.y, s.s, PX[LOGO[i].c], { blink: blinkAt(T, i) }); }
      const f = part(t, 2.4, 2.7), ok = f > .5; chip(g, 74, -86, ok ? 'Done' : 'Testing', ok ? PX.teal : theme.line, ok ? INK : theme.ink, { a: 'center', flip: Math.abs(Math.cos(f * Math.PI)) });
    },
  },
];
function slotAt(i) { const k = 1.36; return { x: 70 + (LOGO[i].x + 11 - 91.5) * k, y: -186 + (LOGO[i].y + 11 - 83) * k, s: 22 * k }; }

export function createInside(dialog, stage) {
  const canvas = dialog.querySelector('canvas'), track = dialog.querySelector('.track'), slides = [...track.children], walk = dialog.querySelector('.walk');
  const num = dialog.querySelector('.num'), name = dialog.querySelector('.name'), top = dialog.querySelector('.tab'), N = STOPS.length;
  let g, W, H, S, floor, k, cell, from, state = 'shut', p = 0, T = 0, last = 0, raf = 0, time = [], near = 0, back = null, wasPaused = false, start = null;

  const pix = slides.map((sl, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', sl.querySelector('h3').textContent); b.addEventListener('click', () => go(i)); walk.append(b); return b; });
  function go(i) { track.scrollTo({ left: clamp(i, 0, N - 1) * S, behavior: still.matches ? 'auto' : 'smooth' }); }

  function size() {
    W = innerWidth; H = dialog.clientHeight || innerHeight; g = fit(canvas, W, H); S = slides[0].offsetWidth;
    dialog.style.removeProperty('--floor'); const words = Math.max(...slides.map(s => s.firstElementChild.offsetHeight)), tabH = top.offsetHeight, wide = Math.min((W < 760 ? W : S) / 352, 1.7) * 292;
    const low = H - words, high = Math.min(low, tabH + wide + 22); floor = Math.round(lerp(high, low, .42)); dialog.style.setProperty('--floor', floor + 'px');
  }

  function open(i, origin) {
    const c = stage.cell(i); if (!c.task || state !== 'shut') return;
    k = c.task; cell = i; back = document.activeElement; wasPaused = stage.paused; stage.paused = true;
    dialog.style.setProperty('--hue', PX[k.color]); num.textContent = k.id; name.textContent = k.name;
    for (const el of dialog.querySelectorAll('[data-id]')) el.textContent = el.dataset.id.replace('#', k.id);
    dialog.showModal(); track.focus({ preventScroll: true }); document.documentElement.classList.add('held'); size(); track.scrollLeft = 0;
    from = origin || rectOf(i); time = STOPS.map(() => 0); near = 0; mark();
    state = 'in'; p = still.matches ? 1 : 0; last = performance.now(); start = stage.spot(k.i);
    history.pushState({ inside: 1 }, ''); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  }
  function rectOf(i) { const r = stage.canvas.getBoundingClientRect(), c = stage.cell(i).rect; return { x: r.left + c.x, y: r.top + c.y, w: c.w, h: c.h }; }
  function shut(viaBack) {
    if (state === 'shut' || state === 'out') return; state = 'out'; stage.canvas.style.transform = ''; from = rectOf(cell); dialog.classList.remove('ready');
    if (!viaBack && history.state?.inside) history.back();
    if (still.matches) p = 0;
  }
  function gone() {
    state = 'shut'; dialog.close(); document.documentElement.classList.remove('held'); stage.canvas.style.transform = ''; stage.canvas.parentElement.classList.remove('zooming'); stage.paused = wasPaused; back?.focus?.({ preventScroll: true });
  }
  function mark() { pix.forEach((b, i) => { b.className = i < near ? 'past' : i === near ? 'now' : ''; b.setAttribute('aria-current', i === near ? 'step' : 'false'); }); }

  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
    if (state === 'in') { p = Math.min(1, p + dt / .66); if (p >= 1) { state = 'open'; dialog.classList.add('ready'); } }
    if (state === 'out') { p = Math.max(0, p - dt / .46); if (p <= 0) { gone(); return; } }
    paint(dt); raf = requestAnimationFrame(tick);
  }

  function paint(dt) {
    const e = ease.io(p), tabH = top.offsetHeight, c = PX[k.color], sl = track.scrollLeft, pos = sl / S, n = clamp(Math.round(pos), 0, N - 1);
    if (n !== near) { near = n; mark(); }
    if (state === 'open' && Math.abs(pos - near) < .3) time[near] += still.matches ? 99 : dt;
    g.clearRect(0, 0, W, H);
    const r = { x: lerp(from.x, 0, e), y: lerp(from.y, 0, e), w: lerp(from.w, W, e), h: lerp(from.h, H, e) }, tab = lerp(23, tabH, e), rad = lerp(9, 0, e);
    // the stage behind leans in towards the same cell
    if (p < 1) { const cr = stage.cell(cell).rect; stage.canvas.style.transformOrigin = `${cr.x + cr.w / 2}px ${cr.y + cr.h / 2}px`; stage.canvas.style.transform = `scale(${1 + e * 1.1})`; stage.canvas.parentElement.classList.toggle('zooming', e > .01); }
    g.save(); rr(g, r.x, r.y, r.w, r.h, rad); g.clip();
    g.fillStyle = theme.panel; g.fillRect(r.x, r.y, r.w, r.h);
    const fill = k.st === 'work' ? k.p : k.st === 'clone' ? 0 : 1, f0 = from.y + 23 + (from.h - 23) * (1 - fill), fy = lerp(f0, floor, e), u = lerp(6, 12, e);
    const ground = () => { g.fillRect(r.x, fy + u * 1.5, r.w, H); g.fillRect(r.x, r.y, r.w, tab); }, soil = shaded() ? DEEP[k.color] : c;
    g.fillStyle = c; ground(); if (soil !== c) { g.globalAlpha = e; g.fillStyle = soil; ground(); g.globalAlpha = 1; }
    if (p < 1) { const fade = clamp(1 - e * 2.4); text(g, String(k.id), r.x + lerp(9, 16, e), r.y + lerp(18, tabH - 17, e), lerp(20, 32, e), INK, { w: 700 }); if (fade) text(g, word(k.st), r.x + 31, r.y + 16, 12, INK, { f: 'Space Grotesk', w: 500, alpha: fade }); }
    // the floor's edge is pixels, and it moves with the ground
    const off = -(sl % (u * 8)); dither(g, off - u * 8, fy - u * .5, W + u * 24, u * 2, u, e > .6 ? soil : c, (x, y) => y > .5 ? .8 : .18);
    const z = Math.min((W < 760 ? W : S) / 352, (floor - tabH - 18) / 292, 1.7), show = clamp((e - .55) / .45);
    const at = i => W / 2 + i * S - sl;
    if (show > 0) {
      const done = stage.sim.s.tasks.map(q => q.st === 'done');
      for (let i = 0; i < N; i++) {
        const x = at(i); if (x < -S * .6 || x > W + S * .6) continue;
        g.save(); g.globalAlpha = show; g.translate(x, floor); g.scale(z, z); STOPS[i].draw(g, i < near && time[i] < 9 ? 99 : time[i], c, k, T, done); g.restore();
      }
    }
    // its pixel, hopping along with the scroll
    const i0 = clamp(Math.floor(pos), 0, N - 1), i1 = Math.min(N - 1, i0 + 1), f = clamp(pos - i0), tm = i => i < near && time[i] < 9 ? 99 : time[i];
    const A = STOPS[i0].pose(tm(i0), T, k), B = STOPS[i1].pose(tm(i1), T, k), m = ease.io(f), hopping = f > .02 && f < .98;
    let x = lerp(at(i0) + A.x * z, at(i1) + B.x * z, m), s = lerp((A.s || 58), (B.s || 58), m) * z, y = floor + lerp(A.y, B.y, m) * z - s / 2 - (hopping ? Math.abs(Math.sin(f * Math.PI * 3)) * 30 * z : 0);
    const P = f < .5 ? A : B; let rim = theme.panel;
    if (p < 1 && start) { const sx = from.x + (start.x - stage.cell(cell).rect.x), sy = from.y + (start.y - stage.cell(cell).rect.y); x = lerp(sx, x, e); y = lerp(sy, y, e); s = lerp(start.s, s, e); }
    critter(g, x, y, s, c, { mood: hopping ? 'happy' : P.mood || 'ok', lx: P.lx || 0, ly: P.ly || 0, sq: hopping ? 0 : P.sq || 0, rot: P.rot || 0, blink: P.mood === 'ok' || P.mood === 'focus' ? blinkAt(T, 3) : 0, rim });
    g.restore();
  }

  track.addEventListener('click', e => { if (state === 'open' && !e.target.closest('button,a')) { if (time[near] > 2.5) time[near] = 0; } });
  dialog.querySelector('.x').addEventListener('click', () => shut());
  dialog.querySelectorAll('[data-shut]').forEach(b => b.addEventListener('click', () => shut()));
  dialog.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  dialog.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(near + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(near - 1); } });
  addEventListener('popstate', () => { if (state === 'open' || state === 'in') shut(true); });
  addEventListener('resize', () => { if (state !== 'shut') { const i = near; size(); track.scrollLeft = i * S; } });
  return { open, shut, get state() { return state; } };
}
