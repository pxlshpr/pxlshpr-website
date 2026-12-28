// Hidden at the foot of every page: the ship against the bugs. One bug for each crash and freeze in the record, oldest first.
import { apps, record, el, date, MONTHS, still } from './base.js';
const P = 3, HELP = ['#2DD4BF', '#FBBF24'], INK = '#1F1235';
const ART = [
  ['..#.....#..', '...#...#...', '..#######..', '.##o###o##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...'],
  ['...#####...', '.#########.', '##oo###oo##', '###########', '..##...##..', '.##.###.##.', '##.......##'],
  ['.#.......#.', '#..#####..#', '#.#o###o#.#', '###########', '.#########.', '..#.#.#.#..', '.#..#.#..#.', '#...#.#...#'],
];
const WALK = [ // the legs, on the other foot
  { 5: '###########', 6: '..#.....#..', 7: '.#.......#.' }, { 5: '..##.#.##..', 6: '..#.....#..' }, { 0: '...#...#...', 1: '.#.#####.#.', 6: '..#.#.#.#..', 7: '.#..#.#..#.' },
];
const draw = (rows, c) => { const v = Object.assign(document.createElement('canvas'), { width: 11, height: rows.length }), g = v.getContext('2d'); rows.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') { g.fillStyle = k === 'o' ? INK : c; g.fillRect(x, y, 1, 1); } })); return v; };
const made = {}, sprite = (k, c) => made[k + c] ??= [draw(ART[k], c), draw(ART[k].map((r, y) => WALK[k][y] ?? r), c)];
const best = { get: () => { try { return +localStorage.bugs || 0; } catch { return 0; } }, set: n => { try { if (n > best.get()) localStorage.bugs = n; } catch {} } };
const X = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M2 2l14 14M16 2L2 16"/></svg>';

let open = false;
export async function play() {
  if (open) return; open = true;
  const list = (await record('bugs.json')).bugs || [];
  if (!list.length) for (let i = 0; i < 48; i++) list.push(['', Object.keys(apps)[i % 6]]);
  const box = el('dialog', 'game'), count = el('b', '', '0'), lives = el('span', 'lives'), shut = el('button'), loud = el('button', 'loud', 'Sound off'), said = el('p', 'last'), cv = el('canvas'), card = el('div', 'card');
  shut.type = loud.type = 'button'; shut.innerHTML = X; shut.ariaLabel = 'Close the game'; box.ariaLabel = 'A game: fix the bugs';
  box.append(el('header', '', el('span', 'score', count, ` of ${list.length} fixed`), lives, shut), el('div', 'field', cv, card), el('footer', '', said, loud));
  document.body.append(box); box.showModal();
  const g = cv.getContext('2d'), ship = Object.assign(new Image(), { src: '/ship/ship.svg' });
  let w, h, r, on = false, live = true, t = 0, last = 0, wave = -1, next = 0, title = '', titled = -9, fixed = 0, left = 3, safe = 0, me, bugs = [], shots = [], drops = [], bits = [], stars = [], fire = 0, sway = 0, dive = 0;
  const size = () => { r = Math.min(3, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * r; cv.height = h * r; if (me) { me.x = me.tx = Math.min(me.tx, w - 24); me.y = me.ty = Math.min(me.ty, h - 34); } stars = Array.from({ length: Math.round(w * h / 5200) }, (_, i) => ({ x: i * 97.3 % w, y: i * 61.7 % h, z: 1 + i % 3 })); };

  let ear; const beep = (f, to, ms, vol = .05, type = 'square') => { if (!ear) return; const o = ear.createOscillator(), v = ear.createGain(), n = ear.currentTime; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + ms / 1e3); v.gain.setValueAtTime(vol, n); v.gain.exponentialRampToValueAtTime(.0001, n + ms / 1e3); o.connect(v).connect(ear.destination); o.start(); o.stop(n + ms / 1e3); };
  loud.onclick = () => { if (ear) { ear.close(); ear = null; } else { ear = new (window.AudioContext || window.webkitAudioContext)(); beep(440, 880, 120); } loud.textContent = ear ? 'Sound on' : 'Sound off'; };

  // a wave is a month of the record, or a few thin ones together: five bugs to eleven. Later on the round ones take two shots
  const month = d => d ? `${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : 'More bugs';
  const send = () => {
    if (next >= list.length) return over(true);
    const from = month(list[next][0]), some = []; while (next < list.length && some.length < 11 && (some.length < 5 || month(list[next][0]) === month(some.at(-1)[0]))) some.push(list[next++]);
    const to = month(some.at(-1)[0]); wave++; title = from === to ? to : from.slice(-4) === to.slice(-4) ? `${from.slice(0, -5)} to ${to}` : `${from.slice(-4)} to ${to.slice(-4)}`; titled = t; dive = t + 2.6; const per = Math.min(some.length, Math.max(4, Math.min(6, Math.floor(w / 62)))), gap = Math.min(64, (w - 30) / per);
    some.forEach(([d, a], i) => { const row = Math.floor(i / per), n = Math.min(per, some.length - row * per), sx = w / 2 + (i % per - (n - 1) / 2) * gap, sy = 74 + row * 46, side = (wave + row) % 2 ? 1 : -1; bugs.push({ d, a, k: (i + wave) % 3, c: apps[a]?.c || '#C084FC', sx, sy, x: w / 2 + side * (w / 2 + 40), y: -30 - i * 14, in: t + .5 + i * .09, mode: 'in', p: i * .7, hp: wave > 4 && (i + wave) % 3 === 1 ? 2 : 1 }); });
    if (wave) beep(220, 660, 260);
  };
  const start = again => {
    if (!again) { wave = -1; next = fixed = 0; bugs = []; } else for (const b of bugs) if (b.mode === 'dive') b.mode = 'back';
    left = 3; shots = []; drops = []; safe = t + 2; me = { x: w / 2, y: h - 60, tx: w / 2, ty: h - 60 }; card.hidden = true; on = true; tell(); cv.focus?.(); if (!bugs.length) send();
  };
  const tell = () => { count.textContent = fixed; lives.replaceChildren(...[0, 1, 2].map(i => Object.assign(el('img', i < left ? '' : 'lost'), { src: '/ship/ship.svg', alt: '', width: 22, height: 23 }))); lives.ariaLabel = `${left} ships left`; };
  const say = (head, words, ...b) => { card.replaceChildren(el('h2', '', head), ...words.map(x => el('p', '', x)), el('div', 'gos', ...b.map(([n, f], i) => { const x = el('button', i ? 'go second tint' : 'go', n); x.type = 'button'; x.onclick = f; return x; }))); card.hidden = false; card.querySelector('button').focus({ preventScroll: true }); };
  const over = won => {
    on = false; best.set(fixed); drops = [];
    if (won) { beep(330, 1320, 700, .06, 'triangle'); say(`All ${list.length} fixed`, [`Every one of them was real. It took you ${Math.max(1, Math.round((t - began) / 60))} minute${Math.round((t - began) / 60) > 1 ? 's' : ''}. It took me ${new Date().getFullYear() - 2020} years.`], ['Once more', () => { began = t; start(); }], ['Back to the site', () => box.close()]); }
    else say(`${fixed} fixed`, [`${list.length - fixed} still crawling. That is how it goes some days.`], ['Carry on', () => start(true)], ['From the start', () => { began = t; start(); }]);
  };
  let began = 0;
  const pop = (x, y, c, n = 14) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(), v = 40 + Math.random() * 130; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, c, t: .55 + Math.random() * .3 }); } };
  const hurt = () => { if (t < safe) return; left--; safe = t + 2.2; pop(me.x, me.y, '#C084FC', 24); pop(me.x, me.y, '#FBBF24', 10); beep(300, 50, 420, .08, 'sawtooth'); tell(); if (left < 1) over(false); };

  const step = s => {
    t += s; for (const a of stars) { a.y += a.z * 14 * s; if (a.y > h) a.y = -4; }
    for (const b of bits) { b.t -= s; b.vy += 260 * s; b.x += b.vx * s; b.y += b.vy * s; } bits = bits.filter(b => b.t > 0);
    if (!on) return;
    const kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
    me.tx = Math.max(22, Math.min(w - 22, me.tx + kx * 380 * s)); me.ty = Math.max(h * .5, Math.min(h - 30, me.ty + ky * 320 * s));
    const e = Math.min(1, s * 18); me.x += (me.tx - me.x) * e; me.y += (me.ty - me.y) * e;
    const mates = wave > 8 ? [-36, 36] : wave > 3 ? [-36] : [];
    if ((fire -= s) <= 0) { fire = .19; shots.push({ x: me.x, y: me.y - 26, c: '#FBBF24' }); if (Math.round(t * 5) % 2) mates.forEach((m, i) => shots.push({ x: me.x + m, y: me.y - 4, c: HELP[i] })); beep(880, 320, 60, .012); }
    for (const a of shots) a.y -= 620 * s; for (const a of drops) { a.y += a.v * s; a.x += a.vx * s; }
    const push = Math.sin(t * .9) * Math.min(20, w * .04), hard = Math.min(1, wave / 14);
    if (t > dive && bugs.length) { dive = t + (bugs.length < 4 ? .6 : 1.6 - hard * .9); const rest = bugs.filter(b => b.mode === 'sit'), b = rest[Math.floor(Math.random() * rest.length)]; if (b) { b.mode = 'dive'; b.vx = 0; b.vy = -70; } }
    for (const b of bugs) {
      const hx = b.sx + push, hy = b.sy + Math.sin(t * 2 + b.p) * 4;
      if (b.mode === 'in' || b.mode === 'back') { if (t > b.in) { const k = Math.min(1, s * 4.2); b.x += (hx - b.x) * k; b.y += (hy - b.y) * k; if (Math.hypot(hx - b.x, hy - b.y) < 5) b.mode = 'sit'; } }
      else if (b.mode === 'sit') { b.x = hx; b.y = hy; }
      else { b.vy = Math.min(b.vy + 260 * s, 150 + hard * 90); b.vx += Math.sign(me.x - b.x) * 210 * s; b.vx = Math.max(-120, Math.min(120, b.vx)); b.x += b.vx * s; b.y += b.vy * s; if (b.y > h + 24) { b.y = -30; b.mode = 'back'; b.in = 0; } }
      if (b.y > 20 && b.y < h * .55 && Math.random() < s * (.05 + hard * .07) * (b.mode === 'dive' ? 3 : 1)) drops.push({ x: b.x, y: b.y + 14, v: 150 + hard * 80, vx: (Math.random() - .5) * 40, c: b.c });
      if (Math.abs(b.x - me.x) < 26 && Math.abs(b.y - me.y) < 26 && t > safe) { b.mode = 'back'; b.in = t + .4; b.y = -30; hurt(); }
      const hit = shots.find(a => Math.abs(a.x - b.x) < 19 && Math.abs(a.y - b.y) < 15);
      if (hit && b.y > -8 && --b.hp > 0) { hit.y = -99; b.lit = t + .09; b.y -= 5; pop(b.x, b.y + 8, b.c, 4); beep(240, 120, 60, .03); }
      else if (hit && b.y > -8) { hit.y = -99; b.dead = true; fixed++; pop(b.x, b.y, b.c); beep(180 + fixed * 3, 900, 90, .035); count.textContent = fixed; if (b.d) said.textContent = `${apps[b.a]?.n}, ${+b.d.slice(8)} ${MONTHS[+b.d.slice(5, 7) - 1].slice(0, 3)} ${b.d.slice(0, 4)}`; }
    }
    for (const a of drops) if (Math.abs(a.x - me.x) < 13 && Math.abs(a.y - me.y) < 17) { a.y = h + 99; hurt(); }
    bugs = bugs.filter(b => !b.dead); shots = shots.filter(a => a.y > -20); drops = drops.filter(a => a.y < h + 10);
    if (on && !bugs.length) send();
  };
  const put = (im, x, y, W, H) => g.drawImage(im, Math.round(x - W / 2), Math.round(y - H / 2), W, H);
  const paint = () => {
    g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = '#0E0620'; g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = false;
    for (const a of stars) { g.globalAlpha = .2 + a.z * .17; g.fillStyle = ['#C084FC', '#F472B6', '#A99BCF'][a.z - 1]; g.fillRect(a.x | 0, a.y | 0, a.z + 1, a.z + 1); } g.globalAlpha = 1;
    const age = t - titled; if (on && age < 2.4) { g.globalAlpha = Math.max(.02, Math.min(1, age * 5, (2.4 - age) * 3)); g.fillStyle = '#F3EEFF'; g.textAlign = 'center'; g.font = '620 46px Handjet'; g.fillText(title, w / 2, h * .46, w - 24); g.globalAlpha = 1; }
    for (const a of shots) { g.fillStyle = a.c; g.fillRect(a.x - 2 | 0, a.y - 8 | 0, 4, 13); }
    for (const a of drops) { g.fillStyle = a.c; g.fillRect(a.x - 3 | 0, a.y - 3 | 0, 7, 7); g.fillStyle = '#fff'; g.fillRect(a.x - 1 | 0, a.y - 1 | 0, 3, 3); }
    for (const b of bugs) { const im = sprite(b.k, b.c)[Math.floor(t * (b.mode === 'dive' ? 9 : 3) + b.p) % 2]; put(t < b.lit ? sprite(b.k, '#FFFFFF')[0] : im, b.x, b.y, 11 * P, im.height * P); }
    if (me && left > 0 && (t > safe || Math.floor(t * 12) % 2)) {
      if (on) { g.fillStyle = Math.floor(t * 20) % 2 ? '#FB923C' : '#FBBF24'; g.fillRect(me.x - 3 | 0, me.y + 23 | 0, 6, 6 + Math.floor(t * 20) % 2 * 5); }
      if (ship.complete && ship.naturalWidth) put(ship, me.x, me.y, 45, 48);
      if (on) (wave > 8 ? [-36, 36] : wave > 3 ? [-36] : []).forEach((m, i) => { const y = me.y + 10 + Math.sin(t * 5 + i) * 3; g.fillStyle = HELP[i]; g.fillRect(me.x + m - 9 | 0, y - 9 | 0, 18, 18); g.fillStyle = INK; g.fillRect(me.x + m - 5 | 0, y - 4 | 0, 3, 7); g.fillRect(me.x + m + 2 | 0, y - 4 | 0, 3, 7); });
    }
    for (const b of bits) { g.fillStyle = b.c; const z = b.t > .35 ? 6 : 3; g.fillRect(b.x | 0, b.y | 0, z, z); }
  };
  const frame = n => { if (!live) return; const s = Math.min(.034, (n - last) / 1e3); last = n; if (!document.hidden) { step(s); paint(); } requestAnimationFrame(frame); };

  // a finger drags the ship along with it, from wherever it is put down; a mouse takes it straight there
  const keys = {}; let grip;
  cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY]; };
  cv.onpointermove = e => { if (!on) return; const b = cv.getBoundingClientRect(); if (e.pointerType === 'mouse') { me.tx = e.clientX - b.left; me.ty = Math.max(h * .5, Math.min(h - 30, e.clientY - b.top)); } else if (grip) { me.tx += (e.clientX - grip[0]) * 1.35; me.ty = Math.max(h * .5, Math.min(h - 30, me.ty + (e.clientY - grip[1]) * 1.2)); grip = [e.clientX, e.clientY]; } me.tx = Math.max(22, Math.min(w - 22, me.tx)); };
  cv.onpointerup = cv.onpointercancel = () => grip = null; cv.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  const key = e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = e.type === 'keydown'; if (on && /^Arrow| /.test(e.key)) e.preventDefault(); };
  addEventListener('keydown', key); addEventListener('keyup', key); addEventListener('resize', size);
  shut.onclick = () => box.close();
  box.addEventListener('close', () => { live = open = false; best.set(fixed); ear?.close(); removeEventListener('keydown', key); removeEventListener('keyup', key); removeEventListener('resize', size); box.remove(); });
  size(); tell(); me = { x: w / 2, y: h - 60, tx: w / 2, ty: h - 60 };
  const b = best.get();
  say('You found a bug', [`There were ${list.length} more: every crash and freeze I have worked on, by the month it happened. Fly the ship and fix them.`, b ? `Your best so far is ${b}.` : matchMedia('(hover: none)').matches ? 'Drag anywhere to fly. It shoots by itself.' : 'Move the mouse, or use the arrow keys. It shoots by itself.'], [`Start`, () => { began = t; start(); }]);
  if (location.hash === '#play-test') window.game = { get s() { return { on, wave, fixed, left, bugs, w, h, me, t, drops, shots }; }, step, paint, hurt, start };
  last = performance.now(); requestAnimationFrame(frame);
}
