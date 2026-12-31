// What is drawn on somebody over the camera's picture: the lines, the mouse in the muscle that works, and the one number that matters on its dial. It is the
// app's own (Packages/MotionUI/PoseOverlay.swift, App/Live/LivePicture.swift) over again: change it there first. What each is worth comes from the app.
import { mouseIn, mix, clamp, ease, INK, CREAM, YELLOW, GREEN } from '../figure.js';
import { BODY, joint } from './wire.js';

const { abs, cos, sin, hypot, max, min, PI } = Math, TAU = PI * 2, RED = '#FF5C54', cream = a => `rgba(255,245,220,${a})`, stage = a => `rgba(26,19,16,${a})`;
const LIGHT = { '+': GREEN, '~': YELLOW, '-': RED, '?': cream(.55) }, NAMED = { green: GREEN, amber: YELLOW, red: RED, unsure: cream(.55) };

/** Each line by the name the app has for it: two joints of the body, or a row of a hand's. */
const BONES = { shoulders: { ends: ['shoulderL', 'shoulderR'] }, trunk: { ends: ['neck', 'root'] }, hips: { ends: ['hipL', 'hipR'] }, neck: { ends: ['neck', 'nose'] } };
for (const [side, s] of [['left', 'L'], ['right', 'R']]) {
  for (const [n, a, b] of [['upperArm', 'shoulder', 'elbow'], ['forearm', 'elbow', 'wrist'], ['thigh', 'hip', 'knee'], ['shin', 'knee', 'ankle']]) BONES[`${n}.${side}`] = { ends: [a + s, b + s] };
  BONES[`hand.${side}`] = { side: s, chain: [0, 5, 9, 13, 17, 0] };
  ['thumb', 'index', 'middle', 'ring', 'little'].forEach((f, i) => BONES[`finger.${side}.${f}`] = { side: s, chain: i ? [1, 2, 3, 4].map(n => i * 4 + n) : [0, 1, 2, 3, 4] });
}
const listed = t => new Set((t ?? '').split(' ').filter(Boolean));
const lights = lit => new Map([...listed(lit)].map(l => [l.slice(0, -1), l.at(-1)]));

/** It covers its place as long as that cuts off no more than a part of it: somebody at its edge would seem to be out of it when they aren't. */
export function covering(w, h, aspect) {
  const fit = min(h, w / aspect), high = min(max(h, w / aspect), fit / .72), wide = high * aspect;
  return { x: (w - wide) / 2, y: (h - high) / 2, w: wide, h: high };
}
/** The joints as places on the page. The app has them in picture heights, with up as up. */
function placed(f, r, mirrored) {
  const at = l => l && ({ x: r.x + (mirrored ? 1 - l.x / f.aspect : l.x / f.aspect) * r.w, y: r.y + (1 - l.y) * r.h, c: l.c }), J = {}, H = {};
  for (const n of BODY) if (f.J[n]) J[n] = at(f.J[n]);
  for (const s of ['L', 'R']) H[s] = f.H[s]?.map(at) ?? null;
  return { J, H };
}
/** How big they are: a body height in picture heights, from whichever limbs show. */
const SHARES = [['neck', 'root', .29], ...['L', 'R'].flatMap(s => [['shoulder' + s, 'elbow' + s, .18], ['elbow' + s, 'wrist' + s, .146], ['hip' + s, 'knee' + s, .245]])];
const height = ({ J }) => SHARES.reduce((m, [a, b, s]) => J[a] && J[b] ? max(m, hypot(J[a].x - J[b].x, J[a].y - J[b].y) / s) : m, 0);

// The lines -----------------------------------------------------------------------------------------------------------------------------------
function lines(g, seen, tall, bones, lit) {
  const wide = clamp(tall * .021, 2.5, 9), thin = clamp(tall * .0095, 1.4, 4), all = [], dots = new Map(), { J, H } = seen;
  for (const name of bones) {
    const b = BONES[name], l = lit.get(name);
    if (!b) continue;
    if (b.ends) {
      const [p, q] = b.ends.map(n => J[n]);
      if (!p || !q || min(p.c, q.c) <= .15) continue;
      all.push({ at: [p, q], l, wide, sure: min(p.c, q.c) });
      for (const n of b.ends) if (!/^(eye|ear)/.test(n)) dots.set(n, { ...J[n], r: wide * .62, l: worse(dots.get(n)?.l, l) });
    } else if (H[b.side]) {
      const p = b.chain.map(i => H[b.side][i]).filter(Boolean);
      if (p.length < 2) continue;
      all.push({ at: p, l, wide: thin, sure: min(...p.map(p => p.c)) });
      for (const i of b.chain) if (i > 1 && H[b.side][i]) dots.set(b.side + i, { ...H[b.side][i], r: thin * .62 });
    }
  }
  g.lineCap = g.lineJoin = 'round';
  const stroke = (l, w, c) => { g.beginPath(); for (const p of l.at) g.lineTo(p.x, p.y); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  // A soft dark edge keeps them readable over a white wall.
  for (const l of all) { stroke(l, l.wide + 4, 'rgba(0,0,0,.14)'); stroke(l, l.wide + 1.5, 'rgba(0,0,0,.3)'); }
  // Judged lines glow, and lie over plain ones.
  for (const l of all.sort((a, b) => !!a.l - !!b.l)) {
    if (l.l && l.l !== '?') { g.globalAlpha *= .28; stroke(l, l.wide * 2.6, LIGHT[l.l]); g.globalAlpha /= .28; }
    stroke(l, l.wide, l.l ? LIGHT[l.l] : cream(.85 * (.35 + l.sure * .65)));
  }
  for (const d of dots.values()) {
    if (d.c <= .15) continue;
    g.beginPath(); g.arc(d.x, d.y, d.r, 0, TAU); g.fillStyle = CREAM; g.fill();
    if (d.l) { g.beginPath(); g.arc(d.x, d.y, d.r * .85, 0, TAU); g.lineWidth = d.r * .42; g.strokeStyle = LIGHT[d.l]; g.stroke(); }
  }
}
const RANK = ['+', '~', '?', '-'], worse = (a, b) => !a ? b : !b ? a : RANK.indexOf(a) > RANK.indexOf(b) ? a : b;

// The mouse ----------------------------------------------------------------------------------------------------------------------------------
/** Where he can't lie without these two, and the lines that would run across his face there. */
const BEDS = { neck: ['neck', 'shoulder'], shoulder: ['shoulder', 'elbow'], upperArm: ['shoulder', 'elbow'], forearm: ['elbow', 'wrist'], back: ['neck', 'root'], thigh: ['hip', 'knee'], calf: ['knee', 'ankle'] };
const under = bed => ({ upperArm: ['trunk'], shoulder: ['trunk'], neck: ['neck'] })[bed?.split('.')[0]] ?? [];
const sticker = { ink: INK, eye: CREAM, skin: CREAM, edge: CREAM, big: 1 };
function mouse(g, { J }, bed, wake, lay, size = 1) {
  const [m, side] = bed.split('.'), s = side === 'left' ? 'L' : 'R', need = BEDS[m]?.map(n => J[n] ? n : n + s);
  if (!need || need.some(n => !(J[n]?.c > .3))) return;
  // What only helps to say which way he lies may be missing: it is where it says nothing then.
  const all = { ...J, neck: J.neck ?? J[need[0]], root: J.root ?? J.neck ?? J[need[0]] };
  for (const n of ['ear', 'shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle']) all[n + s] ??= n === 'ear' ? J['ear' + (s === 'L' ? 'R' : 'L')] ?? J.nose ?? all.neck : J[need[1]];
  all.nose ??= all.neck;
  mouseIn(g, all, bed, wake, lay, { ...sticker, size });
}

// The number beside its joint ------------------------------------------------------------------------------------------------------------------
const SIZE = 118, INSET = 13, angle = share => (135 + 270 * clamp(share)) * PI / 180;
/** The places round a joint a dial could go, and how far each is from anything worth seeing. */
function room(at, seen, bones, w, h, top) {
  const busy = [seen.J.nose].filter(Boolean);
  for (const n of bones) { const [p, q] = BONES[n]?.ends?.map(j => seen.J[j]) ?? []; if (p && q) for (let i = 0; i < 5; i++) busy.push({ x: mix(p.x, q.x, i / 4), y: mix(p.y, q.y, i / 4) }); }
  for (const s of ['L', 'R']) for (const p of seen.H[s] ?? []) if (p) busy.push(p);
  const half = SIZE / 2, low = half + top, high = max(h - half - 40, low), right = max(w - half - 10, half + 10);
  return Array.from({ length: 8 }, (_, i) => {
    const a = i * PI / 4, x = clamp(at.x + 112 * cos(a), half + 10, right), y = clamp(at.y + 112 * sin(a), low, high);
    return { x, y, clear: min(110, ...busy.map(b => hypot(b.x - x, b.y - y))) };
  });
}
const near = (was, to, dt, quick) => was === undefined || was === null ? to : abs(to - was) < .0005 ? to : mix(was, to, 1 - Math.exp(-dt * quick));

/** Everything over the picture. It remembers what has to go on smoothly from one picture to the next. */
export class Over {
  constructor() { this.lay = {}; }
  /**
   * `f` are the joints, `m` what is drawn on them (`marks`), `p` what the page shows, `r` where the picture is, in a place `w` by `h`.
   * Only the figures of a set: none of it while it waits.
   */
  draw(g, { f, m, p, r, w, h, top = 116, dt }) {
    const seen = placed(f, r, p.isMirrored), tall = height(seen) || r.h * .8, lit = lights(m?.lit), bones = listed(p.bones), around = listed(p.around);
    const bed = m?.mouse?.bed ?? null, helpers = m?.mouse?.helpers ?? [];
    if (bed !== this.bed) { this.bed = bed; this.wake = m?.mouse?.awake; }
    // What would run across his face is only drawn while it is being judged.
    const across = bed ? [bed, ...helpers.map(h => h.bed)].flatMap(under) : [], hidden = across.filter(b => !lit.has(b)), own = new Set([...bones].filter(b => !hidden.includes(b)));
    if (bed) { this.wake = near(this.wake, m.mouse.awake, dt, 14); mouse(g, seen, bed, this.wake, this.lay); for (const s of helpers) mouse(g, seen, s.bed, this.wake, this.lay, s.size); }
    g.save(); g.globalAlpha = .3; lines(g, seen, tall, [...around, ...bones].filter(b => !own.has(b) && !across.includes(b) && b !== 'neck'), lit); g.restore();
    lines(g, seen, tall, own, lit);
    this.closeTo(g, seen, m?.near, dt);
    this.number(g, seen, m, own, w, h, top, dt);
  }

  /** Round a joint that is close to a limit of theirs, or at it, while the number belongs to another one. */
  closeTo(g, seen, n, dt) {
    if (n) this.ringed = n;
    this.lit = clamp((this.lit ?? 0) + dt * (n ? 5 : -5));
    const at = this.ringed && seen.J[joint(this.ringed.seat)];
    if (!this.lit || !(at?.c > .15)) return;
    g.save(); g.globalAlpha = ease(this.lit) * (this.ringed.how === 'at' ? .85 : .6); g.beginPath(); g.arc(at.x, at.y, 27, 0, TAU); g.lineWidth = this.ringed.how === 'at' ? 5 : 3; g.strokeStyle = RED; g.stroke(); g.restore();
  }

  number(g, seen, m, bones, w, h, top, dt) {
    const d = m?.dial ?? m?.ring, at = d && seen.J[joint(d.seat)];
    if (!d || !(at?.c > .15)) { this.there = max(0, (this.there ?? 0) - dt * 5); if (!this.there) { this.key = null; this.at = null; } return; }
    if (d.key !== this.key) { this.key = d.key; this.way = null; this.at = null; this.held = null; this.better = 0; this.arc = null; this.gone = null; this.there = 0; this.edge = 0; this.beyond = null; }
    this.there = min(1, this.there + dt * 5);
    // Its joint has some room, as on a leash: only what goes past it takes the dial along, which has to be read.
    const off = this.held ? hypot(at.x - this.held.x, at.y - this.held.y) : 0, k = off > 16 ? 16 / off : 1;
    this.held = this.held ? { x: at.x + (this.held.x - at.x) * k, y: at.y + (this.held.y - at.y) * k } : { x: at.x, y: at.y };
    const places = room(this.held, seen, bones, w, h, top), best = places.reduce((b, p, i) => p.clear > places[b].clear ? i : b, 0);
    // Another side of it has to be a good deal better, and for a while.
    this.better = this.way !== null && places[best].clear > places[this.way].clear + 24 ? (this.better ?? 0) + dt : 0;
    if (this.way === null || this.better > .6) { this.way = best; this.better = 0; }
    const to = places[this.way];
    this.at = this.at ? { x: near(this.at.x, to.x, dt, 8), y: near(this.at.y, to.y, dt, 8) } : { x: to.x, y: to.y };
    const c = this.at, far = max(hypot(c.x - at.x, c.y - at.y), 1), reach = max(far - SIZE / 2, 0) / far;
    g.save(); g.globalAlpha = ease(this.there); g.lineCap = 'round';
    g.beginPath(); g.moveTo(at.x, at.y); g.lineTo(at.x + (c.x - at.x) * reach, at.y + (c.y - at.y) * reach); g.lineWidth = 2; g.strokeStyle = cream(.6); g.stroke();
    g.beginPath(); g.arc(c.x, c.y, SIZE / 2, 0, TAU); g.fillStyle = stage(.82); g.fill();
    if (m.dial) this.dial(g, c, m.dial, dt); else this.ring(g, c, m.ring, dt);
    g.restore();
  }

  dial(g, c, d, dt) {
    const r = SIZE / 2 - INSET, arc = (from, to, colour) => { g.beginPath(); g.arc(c.x, c.y, r, angle(from), angle(max(from, to))); g.lineWidth = 9; g.strokeStyle = colour; g.stroke(); };
    const tick = (share, long, wide, colour) => { const a = angle(share); g.beginPath(); g.moveTo(c.x + (r - long) * cos(a), c.y + (r - long) * sin(a)); g.lineTo(c.x + (r + long) * cos(a), c.y + (r + long) * sin(a)); g.lineWidth = wide; g.strokeStyle = colour; g.stroke(); };
    arc(0, 1, cream(.18));
    // What lies beyond a limit of theirs: more the nearer they come, and nothing until they are close.
    this.edge = near(this.edge, d.edge ? { near: .4, at: .7, past: 1 }[d.edge.how] ?? 0 : 0, dt, 12);
    if (d.edge) this.beyond = d.edge;
    if (this.beyond && this.edge > .02) { g.save(); g.globalAlpha *= this.edge; arc(this.beyond.from, this.beyond.to, RED); g.restore(); }
    if (d.from !== undefined || d.to !== undefined) {
      // When the next step wants the other end of it, it goes there round the dial, the end in front first: the way to go is seen before it is read.
      const to = [d.from ?? 0, d.to ?? 1], up = this.arc && to[0] + to[1] > this.aim?.[0] + this.aim?.[1];
      if (this.arc && (to[0] !== this.aim[0] || to[1] !== this.aim[1])) this.up = up;
      this.aim = to;
      this.arc = this.arc ? [near(this.arc[0], to[0], dt, this.up ? 5.5 : 9), near(this.arc[1], to[1], dt, this.up ? 9 : 5.5)] : to;
      arc(...this.arc, d.isSure ? GREEN : cream(.4));
    } else this.arc = null;
    for (const at of new Set([d.limit, d.edge?.limit])) if (at !== undefined) tick(at, 9, 5, RED);
    if (d.best !== undefined) tick(d.best, 8, 4, CREAM);
    if (!d.isSure) return this.unsure(g, c);
    if (d.value !== undefined) {
      this.value = near(this.value, d.value, dt, 26);
      const a = angle(this.value), x = c.x + r * cos(a), y = c.y + r * sin(a);
      for (const [n, colour] of [[10, INK], [7.5, CREAM]]) { g.beginPath(); g.arc(x, y, n, 0, TAU); g.fillStyle = colour; g.fill(); }
    }
    g.font = '800 34px Bricolage, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = d.light === 'green' || d.light === 'red' ? NAMED[d.light] : CREAM;
    // The sign for degrees doesn't push the number out of the middle.
    const bare = d.text.replace(/°$/, ''), wide = g.measureText(bare).width;
    g.fillText(bare, c.x, c.y + 12);
    if (bare !== d.text) { g.textAlign = 'left'; g.fillText('°', c.x + wide / 2, c.y + 12); }
  }

  /** How far round they are: it fills from the top, the way they are seen to go. The arrow in it is the way to go. */
  ring(g, c, d, dt) {
    const r = SIZE / 2 - INSET, round = (share, colour) => { g.beginPath(); g.arc(c.x, c.y, r, -PI / 2, -PI / 2 + share * TAU); g.lineWidth = 9; g.strokeStyle = colour; g.stroke(); };
    round(1, cream(.18));
    if (!d.isSure) return this.unsure(g, c);
    // It is done and begins again: that is not the way back.
    this.gone = this.gone === null || this.gone === undefined || abs(d.gone - this.gone) > .4 ? d.gone : near(this.gone, d.gone, dt, 18);
    const share = clamp(abs(this.gone)), clock = d.isClockwise ?? true, a = -PI / 2 + share * TAU;
    g.save(); g.translate(c.x, c.y); if (clock !== this.gone >= 0) g.scale(-1, 1); g.translate(-c.x, -c.y);
    round(share, this.gone < -.2 ? RED : GREEN);
    g.beginPath(); g.arc(c.x + r * cos(a), c.y + r * sin(a), 7.5, 0, TAU); g.fillStyle = CREAM; g.fill(); g.restore();
    if (d.isClockwise !== undefined && d.isClockwise !== null) roundArrow(g, c.x, c.y, 15, d.isClockwise);
  }

  unsure(g, c) {
    g.font = '800 17px Bricolage, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = cream(.75);
    g.fillText('Not', c.x, c.y - 10); g.fillText('sure', c.x, c.y + 11);
  }
}
/** An arrow that goes round, as a clock does or the other way. */
export function roundArrow(g, x, y, r, clockwise, colour = CREAM) {
  g.save(); g.translate(x, y); if (!clockwise) g.scale(-1, 1);
  g.beginPath(); g.arc(0, 0, r, -PI * .32, PI * 1.32); g.lineWidth = r * .3; g.lineCap = 'round'; g.strokeStyle = colour; g.stroke();
  // Its head, where it began: it is drawn from there.
  g.translate(r * cos(-PI * .32), r * sin(-PI * .32)); g.rotate(-PI * .32 - PI * .42); g.beginPath(); g.moveTo(-r * .55, -r * .1); g.lineTo(r * .1, 0); g.lineTo(-r * .05, r * .62); g.lineJoin = 'round'; g.stroke(); g.restore();
}
