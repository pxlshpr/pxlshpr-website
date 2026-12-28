// The app's figure, drawn on a page. What it does comes from Website/figures (scripts/site.sh figures): places in a room, a few kilobytes for an
// exercise, so it is sharp at any size and can be looked at from any side. The drawing is Packages/MotionUI/FigureDrawing.swift over again, and the
// mouse App/Design/Mouse.swift and MouseInBody.swift: change them there first.

const TAU = Math.PI * 2, { abs, acos, atan2, cos, exp, hypot, max, min, sin } = Math;
export const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => min(max(v, a), b);
export const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const part = (v, a, b) => clamp((v - a) / (b - a));

// Colours -------------------------------------------------------------------------------------------------------------------------------------
const rgb = c => c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number);
const blend = (a, b, t) => { a = rgb(a); b = rgb(b); return `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join()})`; };
export const INK = '#1A1310', CREAM = '#FFF5DC', YELLOW = '#FFCE32', PINK = '#FF5F87', GREEN = '#3DE68F';
/** On a dark stage: a quiet body, and what moves bright from its root to its tip. */
export const onStage = { body: '#74624F', far: '#4A3C31', root: '#E9A800', middle: YELLOW, tip: '#FFE68A', joint: CREAM };
/** On yellow: all cream, for a mouse to be seen in. */
export const onYellow = stage => ({ body: CREAM, far: blend(CREAM, stage, .45), root: CREAM, middle: CREAM, tip: CREAM, joint: null });

// What was written out -----------------------------------------------------------------------------------------------------------------------
const NAMES = ['nose', 'neck', 'root', 'eyeL', 'eyeR', 'earL', 'earR', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR', 'toeL', 'toeR'];
const AT = Object.fromEntries(NAMES.map((n, i) => [n, i])), HAND = { L: 21, R: 42 }, POINTS = 63;
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'little'];

const kept = new Map();
export function load(id) {
  if (!kept.has(id)) kept.set(id, fetch(new URL(`figures/${id}.json`, import.meta.url)).then(r => { if (!r.ok) throw new Error(`${id}: ${r.status}`); return r.json(); }).then(open));
  return kept.get(id);
}
/** The same, out of what came some other way. */
export function open(d) {
  const all = d.parts.reduce((n, p) => n + p.frames, 0), data = new Float32Array(all * POINTS * 3);
  d.places.forEach((line, c) => { let v = 0; for (let f = 0; f < all; f++) { v += line[f] ?? 0; data[f * POINTS * 3 + c] = v / d.unit; } });
  let from = 0;
  const parts = d.parts.map(p => { const o = { ...p, from, fps: d.fps, long: p.frames / d.fps, data, bright: new Set(p.bright), stool: p.stool.map(c => c.map(v => v / d.unit)) }; from += p.frames; return o; });
  return { id: d.id, name: d.name, around: d.around, above: d.above, parts, long: parts.reduce((n, p) => n + p.long, 0), data, frames: all };
}
/** Which part of it, and where in that, at a time that goes round and round. */
export function moment(clip, t) {
  t = ((t % clip.long) + clip.long) % clip.long;
  for (const p of clip.parts) { if (t < p.long || p === clip.parts.at(-1)) return [p, t]; t -= p.long; }
}
const now = new Float32Array(POINTS * 3);
/** Every place at a time, between the two pictures beside it. */
function pose(p, t, out = now) {
  const f = clamp(t, 0, p.long) * p.fps, a = min(f | 0, p.frames - 1), b = (a + 1) % p.frames, k = f - a, n = POINTS * 3;
  const i = (p.from + a) * n, j = (p.from + b) * n;
  for (let c = 0; c < n; c++) out[c] = mix(p.data[i + c], p.data[j + c], k);
  return out;
}
export const awake = (p, t) => { const f = clamp(t, 0, p.long) * p.fps, a = min(f | 0, p.frames - 1); return mix(p.awake[a], p.awake[(a + 1) % p.frames], f - a) / 100; };

// Looking at it -------------------------------------------------------------------------------------------------------------------------------
const FAR = 3;
/** Looks from `around` degrees (minus is from their own right) and `above`, so that everything it ever does fits the box and stands still in it. */
export function eye(clip, box, { around = 0, above = 3, whole = false, foot = false } = {}) {
  const a = around * Math.PI / 180, h = above * Math.PI / 180, e = { ca: cos(a), sa: sin(a), ch: cos(h), sh: sin(h), s: 1, x: 0, y: 0, ty: .6 };
  let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
  const take = (d, i, wide) => { const q = see(e, d[i], d[i + 1], d[i + 2]), w = wide * q.k; l = min(l, q.x - w); r = max(r, q.x + w); t = min(t, q.y - w); b = max(b, q.y + w); };
  for (const p of clip.parts) for (let f = 0; f < p.frames; f += 3) {
    const o = (p.from + f) * POINTS * 3, at = (n, w) => take(p.data, o + AT[n] * 3, w), arm = s => !p.fades || ['upperArm', 'forearm', 'hand', ...FINGERS].some(b => p.bright.has(b + s));
    for (const n of ['earL', 'earR']) at(n, .085);
    at('nose', .012); at('shoulderL', .036); at('shoulderR', .036);
    for (const s of ['L', 'R']) if (arm(s)) { at('elbow' + s, .026); for (let j = 0; j < 21; j++) take(p.data, o + (HAND[s] + j) * 3, .009); }
    if (!p.fades || whole) for (const s of ['L', 'R']) { at('knee' + s, .036); if (!p.legsFade || whole) { at('ankle' + s, .02); at('toe' + s, .014); } } else at('root', .02);
    for (const c of p.stool) { take(c, 0, .013); take(c, 3, .006); }
  }
  e.s = min(box.w / (r - l), box.h / (b - t));
  e.x = box.x + box.w / 2 - (l + r) / 2 * e.s;
  // On a floor they share, or in the middle.
  e.y = foot ? box.y + box.h - b * e.s : box.y + box.h / 2 - (t + b) / 2 * e.s;
  return e;
}
function see(e, x, y, z) {
  y -= e.ty;
  const u = x * e.ca - z * e.sa, w = x * e.sa + z * e.ca, v = y * e.ch - w * e.sh, d = FAR - (w * e.ch + y * e.sh), k = FAR / d;
  return { x: e.x + u * k * e.s, y: e.y - v * k * e.s, k: k * e.s, d };
}
const between = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), k: mix(a.k, b.k, t), d: mix(a.d, b.d, t) });
const round = (p, r) => p && ({ x: p.x, y: p.y, r: r * p.k, d: p.d });

// Shapes --------------------------------------------------------------------------------------------------------------------------------------
const disc = (x, y, r) => { const p = new Path2D(); p.arc(x, y, max(r, 0), 0, TAU); return p; };
function capsule(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = hypot(dx, dy);
  if (d <= abs(a.r - b.r) + .01) return a.r > b.r ? disc(a.x, a.y, a.r) : disc(b.x, b.y, b.r);
  const on = atan2(dy, dx), lean = acos((a.r - b.r) / d), p = new Path2D();
  p.arc(a.x, a.y, a.r, on + lean, on - lean); p.arc(b.x, b.y, b.r, on - lean, on + lean); p.closePath(); return p;
}
function hull(spots) {
  const q = [];
  for (const s of spots) for (let i = 0; i < 28; i++) q.push([s.x + cos(i / 28 * TAU) * s.r, s.y + sin(i / 28 * TAU) * s.r]);
  q.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = l => { const o = []; for (const p of l) { while (o.length > 1 && turn(o.at(-2), o.at(-1), p) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
  const p = new Path2D(); for (const [x, y] of [...half(q), ...half(q.reverse())]) p.lineTo(x, y); p.closePath(); return p;
}
const spread = (g, a, b, stops) => { const l = g.createLinearGradient(a.x, a.y, b.x, b.y); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); return l; };
const gone = Array.from({ length: 9 }, (_, i) => `rgba(0,0,0,${1 - ease(i / 8)})`);

// The figure ----------------------------------------------------------------------------------------------------------------------------------
/** Draws it. `stage` is the colour behind it, which cuts near limbs out of far ones. Gives back where every joint is. */
export function figure(g, p, t, e, ink, stage, { over = true } = {}) {
  const q = pose(p, t), at = i => see(e, q[i * 3], q[i * 3 + 1], q[i * 3 + 2]), J = {}, H = { L: [], R: [] };
  for (const n of NAMES) J[n] = at(AT[n]);
  for (const s of ['L', 'R']) for (let i = 0; i < 21; i++) H[s].push(at(HAND[s] + i));
  if (!over) return { J, H };
  const has = b => p.bright.has(b), moves = s => ['upperArm', 'forearm', 'hand', ...FINGERS].some(b => has(b + s));
  const gap = J.shoulderL.d - J.shoulderR.d, away = abs(gap) < .07 ? null : gap > 0 ? 'L' : 'R', parts = [];
  const down = n => between(J.neck, J.root, n), still = p.fades ? spread(g, down(.36), down(.98), gone) : null;
  const add = (paths, d, fill, cut = 1, fade = null) => parts.push({ paths, d, fill, cut, fade });
  const limb = (a, b, bone, s, from, to, cut = 1, fade = null) => add([capsule(a, b)], (a.d + b.d) / 2, has(bone) ? spread(g, a, b, [from, to]) : s === away ? ink.far : ink.body, cut, fade ?? (moves(s) ? null : still));

  // The trunk: from the neck down over the shoulders, in at the waist and out to the hips.
  const rows = [[0, .78, .036], [.1, .70, .048], [.25, .58, .060], [.42, .46, .060], [.6, .42, .054], [.75, .52, .053], [.9, .80, .053], [1, .92, .050]].map(([n, wide, thick]) => {
    const middle = down(n), l = between(J.shoulderL, J.hipL, n), r = between(J.shoulderR, J.hipR, n), c = between(l, r, .5);
    return [l, r].map(s => round({ x: middle.x + (s.x - c.x) * wide, y: middle.y + (s.y - c.y) * wide, k: mix(c.k, s.k, wide), d: mix(c.d, s.d, wide) }, thick));
  });
  rows.unshift([round({ ...J.neck, x: J.neck.x + (J.neck.x - J.root.x) * .076, y: J.neck.y + (J.neck.y - J.root.y) * .076 }, .026)]);
  const back = (J.neck.d + J.root.d) / 2 + .012;
  add(rows.slice(1).map((r, i) => hull([...rows[i], ...r])), back, has('trunk') ? spread(g, J.neck, J.root, [ink.middle, ink.root]) : ink.body, 1, still);

  // The head, with a nose that says which way it faces.
  const ears = between(J.earL, J.earR, .5), nod = has('neck');
  const face = (f, u) => ({ x: ears.x + (J.nose.x - ears.x) / .066 * f + (ears.x - J.neck.x) / .105 * u, y: ears.y + (J.nose.y - ears.y) / .066 * f + (ears.y - J.neck.y) / .105 * u, k: ears.k, d: ears.d });
  const low = round(J.neck, .027), high = round(face(-.004, -.012), .025);
  add([capsule(low, high)], max(back, J.neck.d) + .018, nod ? spread(g, low, high, [ink.root, ink.middle]) : ink.body, 0, nod ? null : still);
  add([hull([round(face(-.006, .026), .052), round(face(.010, .040), .050)]), hull([round(face(.022, .030), .042), round(face(.034, -.030), .024), round(face(.012, -.014), .034), round(face(.010, .004), .046)]),
    capsule(round(face(.050, .014), .010), round(face(.066, -.002), .0075))], ears.d - .006, nod ? spread(g, face(0, -.05), face(0, .09), [ink.middle, ink.tip]) : ink.body, 1, nod ? null : still);

  for (const s of ['L', 'R']) {
    if (!p.fades) {
      const knee = round(J['knee' + s], .033), ankle = round(J['ankle' + s], .019);
      limb(round(J['hip' + s], .050), round(J['knee' + s], .034), 'thigh' + s, s, ink.root, ink.middle);
      limb(knee, ankle, 'shin' + s, s, ink.middle, ink.tip, 1, p.legsFade ? spread(g, knee, ankle, gone) : null);
      if (!p.legsFade) limb(ankle, round(J['toe' + s], .013), 'shin' + s, s, ink.tip, ink.tip, 0);
    }
    limb(round(J['shoulder' + s], .034), round(J['elbow' + s], .025), 'upperArm' + s, s, ink.root, ink.middle);
    const a = round(J['elbow' + s], .025), b = round(J['wrist' + s], .0165);
    if (!has('forearm' + s) && (has('hand' + s) || has('middle' + s))) add([capsule(a, b)], (a.d + b.d) / 2, spread(g, a, b, [ink.body, ink.root]));
    else limb(a, b, 'forearm' + s, s, ink.middle, blend(ink.middle, ink.tip, .35));
  }
  parts.sort((a, b) => b.d - a.d);
  const hands = ['L', 'R'].sort((a, b) => H[b][0].d - H[a][0].d), behind = s => H[s][0].d > (J.neck.d + J.root.d) / 2 + .012 && !FINGERS.some(f => has(f + s));
  const hand = s => {
    const h = H[s], lit = has('hand' + s) || FINGERS.some(f => has(f + s)), quiet = s === away ? ink.far : ink.body, fade = moves(s) ? null : still, out = [];
    const palm = [[0, .0140], [1, .0105], [5, .0092], [9, .0094], [13, .0090], [17, .0084]].map(([i, r]) => round(h[i], r));
    out.push({ paths: [hull(palm)], d: palm.reduce((n, c) => n + c.d, 0) / 6, fill: lit ? spread(g, palm[0], palm[3], [blend(ink.middle, ink.tip, .3), blend(ink.middle, ink.tip, .7)]) : quiet, cut: .7, fade });
    FINGERS.forEach((f, n) => {
      const base = f === 'thumb' ? .0100 : f === 'little' ? .0076 : .0086, c = [1, 2, 3, 4].map((j, i) => round(h[n * 4 + j], base * (1 - i * .09)));
      out.push({ paths: [capsule(c[0], c[1]), capsule(c[1], c[2]), capsule(c[2], c[3])], d: (c[1].d + c[2].d + c[3].d) / 3 - .0012, fill: lit ? spread(g, c[0], c[3], [blend(ink.middle, ink.tip, .72), ink.tip]) : quiet, cut: .55, fade });
    });
    return out.sort((a, b) => b.d - a.d);
  };
  const all = [...hands.filter(behind).flatMap(hand), ...parts, ...hands.filter(s => !behind(s)).flatMap(hand)], cut = max(1, e.s * .0076);

  // What they sit on, behind them.
  if (p.stool.length) {
    for (const c of p.stool) { const a = round(see(e, c[0], c[1], c[2]), .009), b = round(see(e, c[3], c[4], c[5]), .006); g.fillStyle = ink.far; g.fill(capsule(a, b)); }
    const top = hull(p.stool.map(c => round(see(e, c[0], c[1], c[2]), .013))); g.lineJoin = 'round'; g.lineWidth = cut * 2; g.strokeStyle = stage; g.stroke(top); g.fillStyle = ink.far; g.fill(top);
  }
  const paint = (c, o, shade) => {
    c.lineJoin = 'round';
    if (o.cut) { c.lineWidth = cut * 2 * o.cut; c.strokeStyle = shade ?? stage; for (const s of o.paths) c.stroke(s); }
    c.fillStyle = shade ?? o.fill; for (const s of o.paths) c.fill(s);
  };
  if (all.some(o => o.fade)) {
    // It is one finished drawing before any of it fades, and how much of each place is there goes by what is in front.
    const m = g.getTransform(), [layer, veil] = [0, 1].map(i => { const c = spare(i, g.canvas); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(m); return c; });
    for (const o of all) { paint(layer, o); veil.globalCompositeOperation = 'destination-out'; paint(veil, o, '#000'); veil.globalCompositeOperation = 'source-over'; paint(veil, o, o.fade ?? '#000'); }
    layer.setTransform(1, 0, 0, 1, 0, 0); layer.globalCompositeOperation = 'destination-in'; layer.drawImage(veil.canvas, 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(layer.canvas, 0, 0); g.restore();
  } else for (const o of all) paint(g, o);
  if (ink.joint) {
    const dots = new Set();
    for (const b of p.bright) { const s = b.at(-1), n = b.slice(0, -1), two = { upperArm: ['shoulder', 'elbow'], forearm: ['elbow', 'wrist'], thigh: ['hip', 'knee'], shin: ['knee', 'ankle'], hand: ['wrist'] }[n] ?? (FINGERS.includes(n) ? ['wrist'] : []); for (const j of two) dots.add(j + s); }
    g.fillStyle = ink.joint; for (const j of dots) g.fill(disc(J[j].x, J[j].y, J[j].k * .0092));
  }
  return { J, H };
}
const spares = [];
function spare(i, like) {
  const c = spares[i] ??= document.createElement('canvas').getContext('2d');
  if (c.canvas.width < like.width) c.canvas.width = like.width;
  if (c.canvas.height < like.height) c.canvas.height = like.height;
  return c;
}

// The lines over them, as the camera's screen has them -----------------------------------------------------------------------------------------
const LINES = [['shoulderL', 'shoulderR'], ['neck', 'root', 'trunk'], ['hipL', 'hipR'], ...['L', 'R'].flatMap(s => [['shoulder' + s, 'elbow' + s, 'upperArm' + s], ['elbow' + s, 'wrist' + s, 'forearm' + s], ['hip' + s, 'knee' + s, 'thigh' + s], ['knee' + s, 'ankle' + s, 'shin' + s]])];
export function lines(g, { J, H }, e, lit = '', { fades = false } = {}) {
  const on = new Set(lit.split(' ').filter(l => l.endsWith('+')).map(l => l.slice(0, -1))), wide = clamp(e.s * .017, 2, 9), thin = clamp(e.s * .008, 1.2, 4), low = /hip|knee|ankle/;
  g.lineCap = g.lineJoin = 'round';
  const line = (pts, w, c) => { g.beginPath(); pts.forEach(p => g.lineTo(p.x, p.y)); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const some = LINES.filter(([a, b]) => !fades || !(low.test(a) || low.test(b)));
  for (const s of ['L', 'R']) for (const c of [[0, 5, 9, 13, 17, 0], [0, 1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) line(c.map(i => H[s][i]), thin, 'rgba(255,245,220,.8)');
  for (const [a, b] of some.filter(l => !on.has(l[2]))) line([J[a], J[b]], wide, 'rgba(255,245,220,.85)');
  for (const [a, b] of some.filter(l => on.has(l[2]))) { line([J[a], J[b]], wide * 2.6, 'rgba(61,230,143,.28)'); line([J[a], J[b]], wide, GREEN); }
  g.fillStyle = CREAM; for (const j of new Set(some.flatMap(l => l.slice(0, 2)))) g.fill(disc(J[j].x, J[j].y, wide * .62));
}

// The mouse -----------------------------------------------------------------------------------------------------------------------------------
const size = b => [mix(126, 92, b), mix(50, 116, b), mix(38, 48, b)];
function coat(b) {
  const [h, k, l] = size(b), x = k * .97, y = -h * .02, ox = mix(k * .92, k * .8, b), oy = -h * .62, p = new Path2D();
  p.moveTo(-8, -h); p.bezierCurveTo(mix(14, 26, b), -h - 6, ox, oy, x, y);
  p.bezierCurveTo(x + (x - ox) * .9, y + (y - oy) * .9, k * .62, h * 1.02, 2, h);
  p.bezierCurveTo(-l * .7, h * .99, -l, h * .55, -l, h * .1); p.bezierCurveTo(-l, -h * .45, -l * .72, -h * .84, -8, -h); p.closePath(); return p;
}
export function mouse(g, bunch, wake, { ink = INK, eye = CREAM, skin = PINK, edge = null, whiskers = !edge, lying = 0 } = {}) {
  const b = clamp(bunch, 0, 1.08), w = clamp(wake), [h, k, l] = size(b), dot = (x, y, r, c) => { g.fillStyle = c; g.fill(disc(x, y, r)); };
  const ex = mix(k * .74, k * .7, b) + mix(2, 12, w), ey = -h * mix(.46, .6, b) - mix(0, 10, w), er = mix(19, 33, w);
  if (edge) { dot(ex, ey, er + 9, edge); g.lineWidth = 18; g.lineJoin = 'round'; g.strokeStyle = edge; g.stroke(coat(b)); }
  dot(ex, ey, er, ink); dot(ex + 1, ey, er * .56, skin);
  const a = g.globalAlpha; g.globalAlpha = a * min(1, w * 2); g.fillStyle = skin;
  for (const [x, y, r, n] of [[-l - 3, -h * .06, -.5, 13], [-l + 3, h * .3, -.2, 13], [-mix(18, 26, b), h * .93, .5, 17]]) { g.beginPath(); g.ellipse(x, y, n, 7.5, r, 0, TAU); g.fill(); }
  g.globalAlpha = a; g.fillStyle = ink; g.fill(coat(b)); dot(-8, -h + 3, 8.5, skin);
  const turned = (deg, x, y, draw) => { g.save(); g.translate(x, y); g.rotate(deg * Math.PI / 180); g.translate(-x, -y); draw(); g.restore(); };
  if (whiskers) turned(76 * lying, -20, -h + 8, () => { g.beginPath(); for (const [x, y] of [[-46, -8], [-50, 6], [-44, 20]]) { g.moveTo(-20, -h + 8 + y * .3); g.lineTo(x, -h + 4 + y); } g.lineCap = 'round'; g.lineWidth = 3; g.strokeStyle = ink; g.stroke(); });
  const x = mix(9, 20, b), y = -h * mix(.7, .62, b);
  turned(90 * lying, x, y, () => {
    if (w < .25) { g.beginPath(); g.arc(x, y - 3, 8.5, .15 * Math.PI, .85 * Math.PI); g.lineWidth = 4; g.lineCap = 'round'; g.strokeStyle = eye; g.stroke(); }
    else { g.fillStyle = eye; g.beginPath(); g.ellipse(x, y, 12, 12 * min(1, w * 1.15), 0, 0, TAU); g.fill(); dot(x - 2.5, y - 2.5, 6 * min(1, w * 1.2), INK); }
  });
}
/** Where a mouse lies in this body: his nose to `a`, his middle so far down to `b`, and which way his back is. */
function bed(J, where) {
  const [muscle, side] = where.split('.'), S = side === 'left' ? 'L' : 'R', O = S === 'L' ? 'R' : 'L', j = n => J[n + S], far = (a, b) => hypot(a.x - b.x, a.y - b.y), trunk = far(J.neck, J.root);
  // Up is up here, as it is in the app's own measure.
  const off = (a, b, q) => { const ux = b.x - a.x, uy = a.y - b.y, vx = q.x - (a.x + b.x) / 2, vy = (a.y + b.y) / 2 - q.y, l = hypot(ux, uy) * hypot(vx, vy); return l < 1e-6 ? 0 : (ux * vy - uy * vx) / l; };
  const own = (a, b, n) => max(far(a, b), trunk * n), half = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  let a, b, along, out, unit, ways;
  switch (muscle) {
    case 'upperArm': [a, b] = [j('shoulder'), j('elbow')]; [along, out, unit, ways] = [.56, 42, own(a, b, .5) / 460, [off(a, b, j('wrist'))]]; break;
    case 'forearm': { [a, b] = [j('elbow'), j('wrist')]; const m = half(a, b); [along, out, unit, ways] = [.45, 40, own(a, b, .44) / 430, [off(a, b, { x: m.x, y: m.y - 100 })]]; break; }
    case 'shoulder': [a, b] = [j('shoulder'), j('elbow')]; [along, out, unit, ways] = [.22, 34, own(a, b, .5) / 540, [-off(a, b, half(J.neck, J.root)), -off(a, b, J.nose) * .5]]; break;
    case 'neck': a = j('ear'); b = half(J.neck, j('shoulder')); [along, out, unit, ways] = [.64, 34, max(far(J.neck, j('shoulder')), far(a, b) * .8) / 330, [-off(a, b, J.nose)]]; break;
    case 'back': [a, b] = [J.neck, J.root]; [along, out, unit, ways] = [.42, 52, far(a, b) / 640, [-off(a, b, J.nose)]]; break;
    case 'thigh': [a, b] = [j('hip'), j('knee')]; [along, out, unit, ways] = [.5, 42, own(a, b, .72) / 540, [-off(a, b, j('ankle')), off(a, b, J.nose)]]; break;
    default: [a, b] = [j('knee'), j('ankle')]; [along, out, unit, ways] = [.36, 40, own(a, b, .7) / 520, [off(a, b, j('hip')), -off(a, b, J.nose)]];
  }
  const most = ways.reduce((m, v) => abs(v) > abs(m) ? v : m, 0);
  return { a, b, along, out, unit, way: most < 0 ? -1 : 1, sure: abs(most) > .18 };
}
/** Draws him in it. `lay` remembers which way he lay: a straight limb doesn't say, and mustn't flip him. */
export function mouseIn(g, J, where, wake, lay, { big = 1.35, ...paint } = {}) {
  const at = bed(J, where), long = hypot(at.b.x - at.a.x, at.b.y - at.a.y), unit = at.unit * big;
  if (at.sure || !(where in lay)) lay[where] = at.way;
  if (unit * 252 < 6 || long < unit / big * 150) return null;
  g.save();
  g.translate(mix(at.a.x, at.b.x, at.along), mix(at.a.y, at.b.y, at.along)); g.rotate(atan2(at.b.y - at.a.y, at.b.x - at.a.x) - Math.PI / 2);
  g.scale(unit * lay[where], unit); g.translate(at.out, 0);
  const h = size(clamp(wake, 0, 1.08))[0], ty = long * (1 - at.along) / unit, down = max(ty - h + 6, 0);
  if (down > 12 && !paint.edge) { g.beginPath(); g.moveTo(2, h - 6); g.bezierCurveTo(32, h - 6 + down * .45, -at.out + 34, ty - down * .4, -at.out, ty); g.lineWidth = 13; g.lineCap = 'round'; g.strokeStyle = paint.skin ?? PINK; g.stroke(); }
  mouse(g, wake, wake, paint);
  const m = g.getTransform(); g.restore(); return m;
}
/** A set filling up, or a hold: he runs round it with his tail behind him. */
export function ring(g, x, y, r, share, ink = INK) {
  const p = clamp(share), from = -Math.PI / 2, to = from + p * TAU;
  g.globalAlpha = .14; g.beginPath(); g.arc(x, y, r, 0, TAU); g.lineWidth = r * .2; g.strokeStyle = ink; g.stroke(); g.globalAlpha = 1;
  if (p > .001) {
    const n = 72, side = s => Array.from({ length: n + 1 }, (_, i) => { const a = i / n, t = mix(from, to, a), f = r * (1 + s * mix(.06, .21, a ** 1.5)); return [x + f * cos(t), y + f * sin(t)]; });
    g.beginPath(); for (const q of [...side(1), ...side(-1).reverse()]) g.lineTo(...q); g.closePath(); g.fillStyle = ink; g.fill(); g.fill(disc(x, y - r, r * .06));
  }
  g.save(); g.translate(x + r * cos(to), y + r * sin(to)); g.rotate(to + Math.PI); g.scale(-r / 185, r / 185); g.translate(-22, 8); mouse(g, .62, 1, { ink, whiskers: false }); g.restore();
}
