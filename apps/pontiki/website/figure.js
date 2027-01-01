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
  const parts = d.parts.map(p => { const o = { ...p, from, fps: d.fps, long: p.frames / d.fps, data, bright: new Set(p.bright), stool: p.stool.map(c => c.map(v => v / d.unit)), table: (p.table ?? []).map(c => c.map(v => v / d.unit)) }; from += p.frames; return o; });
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
/** Looks from `around` degrees (minus is from their own right) and `above`, so that everything it ever does fits the box and stands still in it. Legs that go out below the knees have room to. */
export function eye(clip, box, { around = 0, above = 3, whole = false, foot = false } = {}) {
  const a = around * Math.PI / 180, h = above * Math.PI / 180, e = { ca: cos(a), sa: sin(a), ch: cos(h), sh: sin(h), s: 1, x: 0, y: 0, ty: .6 };
  let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
  const take = (d, i, wide) => { const q = see(e, d[i], d[i + 1], d[i + 2]), w = wide * q.k; l = min(l, q.x - w); r = max(r, q.x + w); t = min(t, q.y - w); b = max(b, q.y + w); };
  for (const p of clip.parts) for (let f = 0; f < p.frames; f += 3) {
    const o = (p.from + f) * POINTS * 3, at = (n, w) => take(p.data, o + AT[n] * 3, w), arm = s => !(p.fades || p.table.length) || ['upperArm', 'forearm', 'hand', ...FINGERS].some(b => p.bright.has(b + s));
    for (const n of ['earL', 'earR']) at(n, .085);
    at('nose', .012); at('shoulderL', .036); at('shoulderR', .036);
    for (const s of ['L', 'R']) if (arm(s)) { at('elbow' + s, .026); for (let j = 0; j < 21; j++) take(p.data, o + (HAND[s] + j) * 3, .009); }
    if (!p.fades || whole) for (const s of ['L', 'R']) { at('knee' + s, .036); if (!p.legsFade || whole) { at('ankle' + s, .02); at('toe' + s, .014); } else take([0, 1, 2].map(c => mix(p.data[o + AT['knee' + s] * 3 + c], p.data[o + AT['ankle' + s] * 3 + c], .75)), 0, 0); } else at('root', .02);
    if (!p.legsFade || whole) for (const c of p.stool) { take(c, 0, .013); take(c, 3, .006); }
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
/** Where every joint is in the picture. */
function spots(p, t, e) {
  const q = pose(p, t), at = i => see(e, q[i * 3], q[i * 3 + 1], q[i * 3 + 2]), J = {}, H = { L: [], R: [] };
  for (const n of NAMES) J[n] = at(AT[n]);
  for (const s of ['L', 'R']) for (let i = 0; i < 21; i++) H[s].push(at(HAND[s] + i));
  return { J, H };
}
/** Draws it. `stage` is the colour behind it, which cuts near limbs out of far ones. Gives back where every joint is.
 * `from` is what it is on its way over from, `{ p, t, e, x }` with how far that has gone: the same exercise with the other arm, or by somebody who sat down. */
export function figure(g, p, t, e, ink, stage, { over = true, held = null, from = null } = {}) {
  const to = spots(p, t, e);
  if (!over) return to;
  if (!from) { draw(g, p, to, e, ink, stage, held); return to; }
  // One body, half way, and each of the two drawn with it as it is, with its seat, its table and what is bright: the one goes as the other comes.
  const was = spots(from.p, from.t, from.e), x = from.x, on = { J: Object.fromEntries(NAMES.map(n => [n, between(was.J[n], to.J[n], x)])), H: { L: was.H.L.map((a, i) => between(a, to.H.L[i], x)), R: was.H.R.map((a, i) => between(a, to.H.R[i], x)) } };
  if (!p.stool.length !== !from.p.stool.length) lean(on, 4 * x * (1 - x));
  const [a, b] = [[2, from.p, from.e], [3, p, e]].map(([i, q, eye]) => { const c = spare(i, g); draw(c, q, on, eye, ink, stage, held); return c.canvas; });
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - x; g.drawImage(a, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = x; g.drawImage(b, 0, 0); g.restore();
  return on;
}
/** Whoever sits down or gets up leans into it: the back and the head about the hips, and the arms as they are, from wherever the shoulders go. */
function lean({ J, H }, much) {
  const a = (J.nose.x - (J.earL.x + J.earR.x) / 2) / (.066 * J.neck.k) * much * Math.PI / 12, c = cos(a), s = sin(a), o = J.root, turned = q => ({ ...q, x: o.x + (q.x - o.x) * c - (q.y - o.y) * s, y: o.y + (q.x - o.x) * s + (q.y - o.y) * c });
  for (const k of ['L', 'R']) { const n = turned(J['shoulder' + k]), dx = n.x - J['shoulder' + k].x, dy = n.y - J['shoulder' + k].y, goes = q => ({ ...q, x: q.x + dx, y: q.y + dy }); for (const j of ['shoulder', 'elbow', 'wrist']) J[j + k] = goes(J[j + k]); H[k] = H[k].map(goes); }
  for (const n of ['nose', 'neck', 'eyeL', 'eyeR', 'earL', 'earR']) J[n] = turned(J[n]);
}
function draw(g, p, { J, H }, e, ink, stage, held) {
  const has = b => p.bright.has(b), moves = s => ['upperArm', 'forearm', 'hand', ...FINGERS].some(b => has(b + s));
  const gap = J.shoulderL.d - J.shoulderR.d, away = abs(gap) < .07 ? null : gap > 0 ? 'L' : 'R', parts = [];
  const down = n => between(J.neck, J.root, n), still = p.fades ? spread(g, down(.36), down(.98), gone) : null;
  const add = (paths, d, fill, cut = 1, fade = null, on = false) => parts.push({ paths, d, fill, cut, fade, on }), onTable = s => p.table.length > 0 && (p.on ?? []).includes(s);
  const limb = (a, b, bone, s, from, to, cut = 1, fade = null, on = false) => add([capsule(a, b)], (a.d + b.d) / 2, has(bone) ? spread(g, a, b, [from, to]) : s === away ? ink.far : ink.body, cut, fade ?? (moves(s) ? null : still), on);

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
    limb(round(J['shoulder' + s], .034), round(J['elbow' + s], .025), 'upperArm' + s, s, ink.root, ink.middle, 1, null, onTable(s));
    const a = round(J['elbow' + s], .025), b = round(J['wrist' + s], .0165);
    if (!has('forearm' + s) && (has('hand' + s) || has('middle' + s))) add([capsule(a, b)], (a.d + b.d) / 2, spread(g, a, b, [ink.body, ink.root]), 1, null, onTable(s));
    else limb(a, b, 'forearm' + s, s, ink.middle, blend(ink.middle, ink.tip, .35), 1, null, onTable(s));
  }
  parts.sort((a, b) => b.d - a.d);
  const hands = ['L', 'R'].sort((a, b) => H[b][0].d - H[a][0].d), behind = s => H[s][0].d > (J.neck.d + J.root.d) / 2 + .012 && !FINGERS.some(f => has(f + s));
  const hand = s => {
    const grips = held?.side === s, h = grips ? closed(H[s]) : H[s], lit = has('hand' + s) || FINGERS.some(f => has(f + s)), quiet = s === away ? ink.far : ink.body, fade = moves(s) ? null : still, out = [];
    const palm = [[0, .0140], [1, .0105], [5, .0092], [9, .0094], [13, .0090], [17, .0084]].map(([i, r]) => round(h[i], r));
    out.push({ paths: [hull(palm)], d: palm.reduce((n, c) => n + c.d, 0) / 6, fill: lit ? spread(g, palm[0], palm[3], [blend(ink.middle, ink.tip, .3), blend(ink.middle, ink.tip, .7)]) : quiet, cut: .7, fade });
    FINGERS.forEach((f, n) => {
      const base = f === 'thumb' ? .0100 : f === 'little' ? .0076 : .0086, c = [1, 2, 3, 4].map((j, i) => round(h[n * 4 + j], base * (1 - i * .09)));
      out.push({ paths: [capsule(c[0], c[1]), capsule(c[1], c[2]), capsule(c[2], c[3])], d: (c[1].d + c[2].d + c[3].d) / 3 - .0012, fill: lit ? spread(g, c[0], c[3], [blend(ink.middle, ink.tip, .72), ink.tip]) : quiet, cut: .55, fade });
    });
    // Round something: the thumb behind it, the fingers in front.
    if (grips) { const [palm, thumb, ...four] = out; return [palm, thumb, { draw: held.draw, fade }, ...four.sort((a, b) => b.d - a.d)]; }
    return out.sort((a, b) => b.d - a.d);
  };
  const handOf = s => hand(s).map(o => ({ ...o, on: onTable(s) })), cut = max(1, e.s * .0076); let all = [...hands.filter(behind).flatMap(handOf), ...parts, ...hands.filter(s => !behind(s)).flatMap(handOf)];

  // What they sit on, behind them, and what stands under a table. Where the legs beside them go out before the floor, these do.
  const legs = c => { const a = round(see(e, c[0], c[1], c[2]), .009), b = round(see(e, c[3], c[4], c[5]), .006); g.fillStyle = p.legsFade ? spread(g, a, b, [ink.far, `rgba(${rgb(ink.far).join()},0)`]) : ink.far; g.fill(capsule(a, b)); };
  p.stool.forEach(legs); p.table.forEach(legs);
  if (p.stool.length) { const top = hull(p.stool.map(c => round(see(e, c[0], c[1], c[2]), .013))); g.lineJoin = 'round'; g.lineWidth = cut * 2; g.strokeStyle = stage; g.stroke(top); g.fillStyle = ink.far; g.fill(top); }
  // The table's top is in front of whoever sits at it, and under the arm that is on it.
  if (p.table.length) all = [...all.filter(o => !o.on), { paths: [hull(p.table.map(c => round(see(e, c[0], c[1], c[2]), .011)))], fill: ink.far, cut: 1 }, ...all.filter(o => o.on)];
  const paint = (c, o, shade) => {
    if (o.draw) { if (!shade) o.draw(c, H); return; }
    c.lineJoin = 'round';
    if (o.cut) { c.lineWidth = cut * 2 * o.cut; c.strokeStyle = shade ?? stage; for (const s of o.paths) c.stroke(s); }
    c.fillStyle = shade ?? o.fill; for (const s of o.paths) c.fill(s);
  };
  if (all.some(o => o.fade)) {
    // It is one finished drawing before any of it fades, and how much of each place is there goes by what is in front.
    const [layer, veil] = [0, 1].map(i => spare(i, g));
    // Each shape and its edge take the place of what was there before them: laid over one another, half of it and half of it are more than half.
    const put = (how, path, shade) => { for (const [as, c] of [['destination-out', '#000'], ['source-over', shade]]) { veil.globalCompositeOperation = as; veil[how + 'Style'] = c; veil[how](path); } };
    for (const o of all) {
      paint(layer, o); if (o.draw) { o.draw(veil, H); continue; }
      veil.lineJoin = 'round'; veil.lineWidth = cut * 2 * o.cut; for (const s of o.paths) { if (o.cut) put('stroke', s, o.fade ?? '#000'); put('fill', s, o.fade ?? '#000'); }
    }
    layer.setTransform(1, 0, 0, 1, 0, 0); layer.globalCompositeOperation = 'destination-in'; layer.drawImage(veil.canvas, 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(layer.canvas, 0, 0); g.restore();
  } else for (const o of all) paint(g, o);
  if (ink.joint) {
    const dots = new Set();
    for (const b of p.bright) { const s = b.at(-1), n = b.slice(0, -1), two = { upperArm: ['shoulder', 'elbow'], forearm: ['elbow', 'wrist'], thigh: ['hip', 'knee'], shin: ['knee', 'ankle'], hand: ['wrist'] }[n] ?? (FINGERS.includes(n) ? ['wrist'] : []); for (const j of two) dots.add(j + s); }
    g.fillStyle = ink.joint; for (const j of dots) g.fill(disc(J[j].x, J[j].y, J[j].k * .0092));
  }
}
/** A hand closed round something: every finger folded back over itself, the thumb laid across. */
export function closed(h) {
  const o = h.slice(), a = h[2], c = cos(.32), s = sin(.32);
  for (const n of [1, 2, 3, 4]) { const [p, q] = [h[n * 4 + 1], h[n * 4 + 2]]; o[n * 4 + 3] = between(q, p, .2); o[n * 4 + 4] = between(q, p, .45); }
  for (const i of [3, 4]) { const x = h[i].x - a.x, y = h[i].y - a.y; o[i] = { ...h[i], x: a.x + (x * c - y * s) * .92, y: a.y + (x * s + y * c) * .92 }; }
  return o;
}
const spares = [];
/** Another sheet to draw on, empty, as large as this one and with its measure. */
function spare(i, g) {
  const c = spares[i] ??= document.createElement('canvas').getContext('2d'), like = g.canvas;
  if (c.canvas.width < like.width) c.canvas.width = like.width;
  if (c.canvas.height < like.height) c.canvas.height = like.height;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(g.getTransform());
  return c;
}

// The lines over them, as the camera's screen has them -----------------------------------------------------------------------------------------
const LINES = [['shoulderL', 'shoulderR'], ['neck', 'root', 'trunk'], ['hipL', 'hipR'], ...['L', 'R'].flatMap(s => [['shoulder' + s, 'elbow' + s, 'upperArm' + s], ['elbow' + s, 'wrist' + s, 'forearm' + s], ['hip' + s, 'knee' + s, 'thigh' + s], ['knee' + s, 'ankle' + s, 'shin' + s]])];
export function lines(g, { J, H }, e, lit = '', { fades = false, ink = null } = {}) {
  const on = new Set(lit.split(' ').filter(l => l.endsWith('+')).map(l => l.slice(0, -1))), wide = clamp(e.s * .017, 2, 9), thin = clamp(e.s * .008, 1.2, 4), low = /hip|knee|ankle/;
  g.lineCap = g.lineJoin = 'round';
  const line = (pts, w, c) => { g.beginPath(); pts.forEach(p => g.lineTo(p.x, p.y)); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const some = LINES.filter(([a, b]) => !fades || !(low.test(a) || low.test(b)));
  for (const s of ['L', 'R']) for (const c of [[0, 5, 9, 13, 17, 0], [0, 1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) line(c.map(i => H[s][i]), thin, ink ?? 'rgba(255,245,220,.8)');
  for (const [a, b] of some.filter(l => !on.has(l[2]))) line([J[a], J[b]], wide, ink ?? 'rgba(255,245,220,.85)');
  for (const [a, b] of some.filter(l => on.has(l[2]))) { line([J[a], J[b]], wide * 2.6, 'rgba(61,230,143,.28)'); line([J[a], J[b]], wide, GREEN); }
  g.fillStyle = ink ?? CREAM; for (const j of new Set(some.flatMap(l => l.slice(0, 2)))) g.fill(disc(J[j].x, J[j].y, wide * .62));
}

// The mouse -----------------------------------------------------------------------------------------------------------------------------------
const size = b => [mix(126, 92, b), mix(50, 116, b), mix(38, 48, b)];
function coat(b) {
  const [h, k, l] = size(b), x = k * .97, y = -h * .02, ox = mix(k * .92, k * .8, b), oy = -h * .62, p = new Path2D();
  p.moveTo(-8, -h); p.bezierCurveTo(mix(14, 26, b), -h - 6, ox, oy, x, y);
  p.bezierCurveTo(x + (x - ox) * .9, y + (y - oy) * .9, k * .62, h * 1.02, 2, h);
  p.bezierCurveTo(-l * .7, h * .99, -l, h * .55, -l, h * .1); p.bezierCurveTo(-l, -h * .45, -l * .72, -h * .84, -8, -h); p.closePath(); return p;
}
/** How far he has got from asleep to awake. */
export const upOf = wake => { const t = clamp(wake / .55); return t * t * (3 - 2 * t); };
// Asleep: a ball, his chin on his paws and his tail round him (App/Design/Mouse.swift, `Ball`). Measured in the film's picture he was drawn in, and taken into his own.
const SMALL = .26, RAYS = 120, inBall = (x, y) => [SMALL * (1150 - y) + 32, SMALL * (x - 530) + 4];
const cubic = (a, b, c, d, t) => { const u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); };
const curves = (from, all, n = 14) => { const out = [from]; let at = from; for (const [a, b, c] of all) { for (let i = 1; i <= n; i++) out.push(cubic(at, a, b, c, i / n)); at = c; } return out; };
const ballCurves = (x, y, all) => curves(inBall(x, y), all.map(c => [inBall(c[0], c[1]), inBall(c[2], c[3]), inBall(c[4], c[5])]));
/** How far an outline goes on every side of a point inside it, so that one shape can become another. */
const reach = (line, [cx, cy]) => Array.from({ length: RAYS }, (_, i) => {
  const a = i / RAYS * TAU, dx = cos(a), dy = sin(a); let far = 0;
  line.forEach(([px, py], k) => { const [qx, qy] = line[(k + 1) % line.length], ux = px - cx, uy = py - cy, ex = qx - px, ey = qy - py, cross = dx * ey - dy * ex; if (Math.abs(cross) < 1e-9) return; const r = (ux * ey - uy * ex) / cross, t = (ux * dy - uy * dx) / cross; if (r > far && t >= 0 && t <= 1) far = r; });
  return far;
});
const BALL = (() => {
  const back = ballCurves(262, 1430, [[230, 1300, 300, 1000, 420, 925], [470, 850, 530, 822, 592, 822], [796, 822, 912, 1000, 918, 1220], [920, 1262, 922, 1306, 918, 1348], [908, 1436, 872, 1489, 790, 1489], [637, 1489, 485, 1489, 332, 1489], [290, 1489, 262, 1470, 262, 1430]]);
  const face = ballCurves(154, 1338, [[138, 1240, 138, 1145, 198, 1070], [246, 1018, 350, 966, 450, 961], [494, 966, 520, 1060, 520, 1200], [520, 1330, 440, 1440, 262, 1430], [250, 1398, 206, 1390, 172, 1380], [156, 1374, 154, 1354, 152, 1338]]);
  const C = inBall(560, 1190), H = inBall(330, 1200), r = reach(face, C);
  return { whole: [C, reach(back, C).map((v, i) => max(v, r[i]))], head: [H, reach(face, H)], tail: ballCurves(886, 1410, [[966, 1410, 976, 1440, 934, 1460], [860, 1494, 620, 1504, 430, 1504], [300, 1504, 200, 1500, 142, 1492]]) };
})();
function coatLine(b) {
  const [h, k, l] = size(b), x = k * .97, y = -h * .02, ox = mix(k * .92, k * .8, b), oy = -h * .62;
  return curves([-8, -h], [[[mix(14, 26, b), -h - 6], [ox, oy], [x, y]], [[x + (x - ox) * .9, y + (y - oy) * .9], [k * .62, h * 1.02], [2, h]], [[-l * .7, h * .99], [-l, h * .55], [-l, h * .1]], [[-l, -h * .45], [-l * .72, -h * .84], [-8, -h]]]);
}
/** Between the ball and the coat he has awake. */
function blended(b, v) {
  const M = [32, 4], coat = reach(coatLine(b), M), blob = ([m, r]) => { const cx = mix(m[0], M[0], v), cy = mix(m[1], M[1], v); return r.map((q, i) => { const a = i / RAYS * TAU, far = mix(q, coat[i], v); return [cx + cos(a) * far, cy + sin(a) * far]; }); };
  const path = line => { const p = new Path2D(); line.forEach(q => p.lineTo(...q)); p.closePath(); return p; }, whole = blob(BALL.whole);
  return { back: path(whole), head: path(blob(BALL.head)), line: whole };
}
const shapeOf = bunch => clamp(bunch, .6, 1.08);
/** How far under his middle the ground is, turned by this much (radians). */
export const groundOf = (bunch, wake, a) => { const v = upOf(wake); return max(...blended(shapeOf(bunch), v).line.map(([x, y]) => x * sin(a) + y * cos(a))) + mix(9, 7, v); };
/** Turned by this he lies level, his back up: more so the sounder he sleeps. Where he would have to go right over he stays as he is. */
const levelOf = (way, left, wake) => { let off = (left ? -Math.PI / 2 : Math.PI / 2) - way; off -= Math.round(off / TAU) * TAU; return off * .85 * (1 - upOf(wake)) * clamp((Math.PI - Math.abs(off)) / .6); };
/** Him at any moment between asleep and awake. `tail` is where his tail holds on: awake it hangs there, asleep it is round him. */
export function mouse(g, bunch, wake, { ink = INK, eye = CREAM, skin = PINK, edge = null, whiskers = !edge, tail = null } = {}) {
  const w = clamp(wake), v = upOf(w), b = shapeOf(bunch), [h, k, l] = size(b), dot = ([x, y], r, c) => { g.fillStyle = c; g.fill(disc(x, y, max(r, 0))); };
  const between = (a, c, t = v) => [mix(a[0], c[0], t), mix(a[1], c[1], t)], early = min(1, v * 1.8), alpha = g.globalAlpha, faint = (o, draw) => { g.globalAlpha = alpha * o; draw(); g.globalAlpha = alpha; };
  const ear = between(inBall(423, 927), [mix(k * .74, k * .7, b) + mix(2, 12, w), -h * mix(.46, .6, b) - mix(0, 10, w)], early), er = mix(157 * SMALL, mix(19, 33, w), v), inner = between(inBall(420, 938), [ear[0] + 1, ear[1]], early);
  const body = v < 1 ? blended(b, v) : null, all = body?.back ?? coat(b), down = tail ? max(tail[1] - h + 6, 0) : 0, n = BALL.tail.length;
  const lies = down > 12 ? BALL.tail.map((q, i) => between(q, cubic([2, h - 6], [32, h - 6 + down * .45], [tail[0] + 34, tail[1] - down * .4], tail, i / (n - 1)))) : BALL.tail, shows = down > 12 ? 1 : max(0, 1 - 2 * v);
  const pull = from => { g.beginPath(); lies.slice(from).forEach(p => g.lineTo(...p)); g.lineWidth = mix(42 * SMALL, 13, v); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = skin; g.stroke(); };
  if (edge) { dot(ear, er + 9, edge); g.lineWidth = 18; g.lineJoin = 'round'; g.strokeStyle = edge; g.stroke(all); if (body) g.stroke(body.head); }
  if (shows) faint(shows, () => pull(0));
  if (body) { g.fillStyle = ink; g.fill(body.back); }
  dot(ear, er, ink); dot(inner, mix(98 * SMALL, er * .56, v), skin);
  const paws = [[238, 34, -l - 3, -h * .06, -.5], [326, 36, -l + 3, h * .3, -.2]].map(([x, long, tx, ty, turn]) => [...between(inBall(x, 1478), [tx, ty]), mix(long * SMALL, 13, v), mix(18 * SMALL, 7.5, v), mix(-1.78, turn, v)]);
  const paw = p => { g.fillStyle = skin; g.beginPath(); g.ellipse(...p, 0, TAU); g.fill(); }, foot = clamp((v - .3) / .5);
  paws.forEach(paw); if (foot) paw([-mix(18, 26, b), h * .93, 17 * foot, 7.5 * foot, .5]);
  g.fillStyle = ink; g.fill(body?.head ?? all);
  // Asleep his chin is on them, and his tail lies in front of him.
  if (v < .1) faint(1 - v / .1, () => pull(14));
  if (v < 1) faint(1 - v, () => paws.forEach(paw));
  if (whiskers) { g.beginPath(); for (const [x, d, wx, wy] of [[56, -34, -46, -8], [46, 4, -50, 6], [62, 42, -44, 20]]) { g.moveTo(...between(inBall(140, 1352 + d * .25), [-20, -h + 8 + wy * .3])); g.lineTo(...between(inBall(x, 1340 + d), [wx, -h + 4 + wy])); } g.lineCap = 'round'; g.lineWidth = mix(9 * SMALL, 3, v); g.strokeStyle = ink; g.stroke(); }
  dot(between(inBall(143, 1348), [-8, -h + 3]), mix(30 * SMALL, 8.5, v), skin);
  const shut = inBall(283, 1226), e = between(shut, [mix(9, 20, b), -h * mix(.7, .62, b)]);
  if (v < .3) { const [p, q, r] = [[228, 1202], [274, 1282], [338, 1202]].map(c => { const [x, y] = inBall(...c); return [x - shut[0] + e[0], y - shut[1] + e[1]]; }); g.beginPath(); g.moveTo(...p); g.quadraticCurveTo(...q, ...r); g.lineWidth = 18 * SMALL; g.lineCap = 'round'; g.strokeStyle = eye; g.stroke(); }
  else { g.fillStyle = eye; g.beginPath(); g.ellipse(...e, 12, 12 * min(1, v * 1.15), 0, 0, TAU); g.fill(); dot([e[0] - 2.5, e[1] - 2.5], 6 * min(1, v * 1.2), INK); }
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
/** All of them: him, then the small ones of the muscles that help (`helpers`), on top. Gives back where he lies. */
export function miceIn(g, J, p, wake, lay, o = {}) {
  const him = mouseIn(g, J, p.bed, wake, lay, o);
  for (const h of p.helpers ?? []) mouseIn(g, J, h.bed, wake, lay, { ...o, size: h.size });
  return him;
}
export function mouseIn(g, J, where, wake, lay, { big = 1.35, size: small = 1, ...paint } = {}) {
  const at = lies(J, where, wake, lay, big, small); if (!at) return null;
  g.save(); g.transform(...at.m); mouse(g, wake, wake, { ...paint, tail: paint.edge ? null : at.tail }); const m = g.getTransform(); g.restore(); return m;
}
/** Where that is: from his own measure into the picture, and where his tail holds on, in his own. */
function lies(J, where, wake, lay, big, small) {
  const at = bed(J, where), long = hypot(at.b.x - at.a.x, at.b.y - at.a.y), unit = at.unit * big * small * mix(.86, 1, upOf(wake));
  // A small one has room beside the big one further from the joint they share.
  if (small < 1) at.along += { shoulder: -.08, upperArm: .1 }[where.split('.')[0]] ?? 0;
  if (at.sure || !(where in lay)) lay[where] = at.way;
  if (unit * 252 < 6 * small || long < unit / big * 150) return null;
  const run = atan2(at.b.y - at.a.y, at.b.x - at.a.x) - Math.PI / 2, front = lay[where], level = levelOf(run, front > 0, wake) * front, in_ = (at.out + 24) * Math.abs(sin(level));
  // Asleep he lies level, whichever way the limb runs. His tail still holds on where it did.
  const m = new DOMMatrix().translate(mix(at.a.x, at.b.x, at.along), mix(at.a.y, at.b.y, at.along)).rotate(run * 180 / Math.PI).scale(unit * front, unit).translate(at.out - in_, 0).translate(32, 4).rotate(level * 180 / Math.PI).translate(-32, -4);
  const tx = -at.out + in_ - 32, ty = long * (1 - at.along) / unit - 4, c = cos(-level), s = sin(-level);
  return { m: [m.a, m.b, m.c, m.d, m.e, m.f], tail: [tx * c - ty * s + 32, tx * s + ty * c + 4] };
}
/**
 * On his way to the shoulder (App/Design/MouseInBody.swift, `Climb`): at 0 he sleeps in a ball in the crook of the elbow, then he rolls up the arm, once round himself, and at 1
 * he is up on the shoulder, where `mouseIn` has him. Gives back where he is.
 */
export function climb(g, J, side, way, wake, lay, { big = 1.35 } = {}) {
  const where = 'shoulder.' + (side === 'L' ? 'left' : 'right'); if (way >= 1) return mouseIn(g, J, where, wake, lay, { big });
  const to = lies(J, where, wake, lay, big, 1); if (!to) return null;
  const S = J['shoulder' + side], E = J['elbow' + side], W = J['wrist' + side], M = new DOMMatrix(to.m), front = lay[where], trunk = hypot(J.neck.x - J.root.x, J.neck.y - J.root.y), mid = ([a, b, c, d, e, f]) => [a * 32 + c * 4 + e, b * 32 + d * 4 + f];
  // On top of the forearm, nose to the elbow or away from it, as his back is on the shoulder.
  let run = atan2(W.y - E.y, W.x - E.x); const out = W.x < E.x ? -1 : 1; if (out < 0) run += Math.PI;
  const small = bed(J, where).unit * big * .86, up = trunk * .062 + (groundOf(0, 0, -Math.PI / 2) + 32 - 9) * small, seat = [E.x + (trunk * .18 * cos(run) * out + up * sin(run)), E.y + (trunk * .18 * sin(run) * out - up * cos(run))];
  const from = -front * Math.PI / 2 + run * .75, p = clamp(way), k = Math.exp(mix(Math.log(small), Math.log(hypot(M.c, M.d)), p)), [x, y] = mid(to.m);
  // The long way round.
  let end = atan2(-M.c, M.d); while ((end - from) * -front < Math.PI) end -= front * TAU; while ((end - from) * -front > Math.PI * 3) end += front * TAU;
  const bow = Math.sign(J.neck.x - S.x) * trunk * .11 * sin(Math.PI * p), m = new DOMMatrix().translate(mix(seat[0], x, p) + bow, mix(seat[1], y, p)).rotate(mix(from, end, p) * 180 / Math.PI).scale(k * front, k).translate(-32, -4);
  const w = wake * ease(part(p, .1, .95)), holds = m.inverse().transformPoint(new DOMPoint(E.x, E.y)), hangs = ease(part(p, .6, 1)), rest = [2, size(clamp(w, .6, 1.08))[0]];
  g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f); mouse(g, w, w, { tail: [mix(rest[0], holds.x, hangs), mix(rest[1], holds.y, hangs)] }); const is = g.getTransform(); g.restore(); return is;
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

// The hills --------------------------------------------------------------------------------------------------------------------------------------
const ROUGH = [1, .84, .95, .78, .9];
/** Where everything is, with the hill he is on the widest and the highest. */
function land(parts, at, from, to, most, long) {
  const near = i => { const d = (i + .5 - at) / .8; return Math.exp(-d * d); }, high = (i, share, wide) => min(most * ROUGH[((i % 5) + 5) % 5] * share, wide * .86), width = to - from;
  if (!parts.length) {
    const first = Math.floor(at) - 7, unit = max(width / 7, long * .8), all = Array.from({ length: 22 }, (_, k) => ({ i: first + k, wide: first + k < 0 ? 1 : 1 + .7 * near(first + k) }));
    const along = q => all.reduce((n, p) => n + p.wide * clamp(q - p.i), 0) * unit, x = min(along(at) - along(0) + from + long * .75, from + width * .42); let on = x - along(at);
    return { pieces: all.map(p => { const wide = p.wide * unit, a = on; on += wide; return { from: a, to: on, high: p.i < 0 ? 0 : high(p.i, .62 + .38 * near(p.i), wide) }; }), x, start: max(x - along(at) + along(0) - long * .7, from - long), home: null };
  }
  const lens = 1.7 * clamp((parts.length - 3) / 5), lead = from + long * .72, home = to - long * .66, rise = lead + long * .3, wide = parts.map((p, i) => p.wide * (1 + lens * near(i))), unit = max(home - long * 1.05 - rise, 1) / wide.reduce((a, b) => a + b, 0);
  let on = rise; const pieces = parts.map((p, i) => { const w = wide[i] * unit, a = on; on += w; return { from: a, to: on, high: p.reps === 0 ? 0 : high(i, (1 - lens / 1.7 * .42 * (1 - near(i))) * min(p.wide * .5 + .5, 1), w) }; });
  const i = clamp(Math.floor(at), 0, parts.length), a = i === 0 ? lead : i < parts.length ? pieces[i].from : home, b = i < parts.length - 1 ? pieces[i].to : home;
  return { pieces, x: a + (at - i) * (b - a), start: lead - long * .66, home };
}
/** How far along somebody is in all they set out to do: hills, the mouse on his way over them with his tail behind him, and his burrow at the end. With no `parts` there is no end to it. The app draws the same (App/Design/HillsPicture.swift).
    `left`, `right` and `bottom` are what the screen keeps at its edges: the ground goes on under that. */
export function hills(g, w, h, parts, at, wake, { left = 0, right = 0, bottom = 0, ink = INK, edge = YELLOW } = {}) {
  const base = h - bottom - 7, width = w - left - right; if (width < 60 || base < 24) return;
  const k = min(base * .54 / 170, width * .2 / 208), long = 208 * k, { pieces, x, start, home } = land(parts, at, left, w - right, base - 178 * k, long), TURN = -Math.PI / 2;
  const height = q => { const p = pieces.find(p => q >= p.from && q < p.to); return p?.high ? p.high * sin(Math.PI * (q - p.from) / (p.to - p.from)) ** 1.3 : 0; }, point = q => [q, base - height(q)];
  const line = (a, b) => { const n = max(Math.floor((b - a) / 2), 1); return Array.from({ length: n + 1 }, (_, i) => point(a + (b - a) * i / n)); };
  const paint = (alpha, draw) => { g.globalAlpha = alpha; g.fillStyle = ink; g.beginPath(); draw(); g.fill(); g.globalAlpha = 1; };
  paint(.14, () => {
    g.rect(0, base, w, h - base); if (home === null) return;
    const top = base - long * 1.06, foot = home - long * 1.06, lip = home - long * .62; g.moveTo(foot, base); g.bezierCurveTo(foot + long * .24, base, lip - long * .2, top, lip, top); g.lineTo(w, top); g.lineTo(w, base); g.closePath();
  });
  const rise = (a, b, dark) => { if (b > a) paint(dark, () => { g.moveTo(a, base); for (const q of line(a, b)) g.lineTo(...q); g.lineTo(b, base); g.closePath(); }); }, split = clamp(x, 0, w);
  rise(0, split, .36); rise(split, min(w, home === null ? w : pieces.at(-1).to), .14);
  if (home !== null) paint(1, () => { const r = long * .53, y = base - long * .37; g.moveTo(home - r, base); g.lineTo(home - r, y); g.arc(home, y, r, Math.PI, 0); g.lineTo(home + r, base); g.closePath(); });

  // He is on all fours on whatever is under him, and asleep he lies there. There is a line round him, since all that is dark round him is as dark as he is.
  const v = upOf(wake), lies = 1 - v, reach = long * .27, before = height(x - reach), after = height(x + reach), foot = max((before + after) / 2, height(x) - long * .06), turn = -atan2(after - before, 2 * reach) * .8 * (1 - .6 * lies), up = groundOf(.62, wake, TURN) * k;
  const all = v < 1 ? blended(shapeOf(.62), v).line.map(q => q[1]) : [0], aside = (min(...all) + max(...all)) / 2 * lies * k;
  const him = edge => { g.save(); g.translate(x + aside, base - foot); g.rotate(turn); g.translate(0, -up); g.rotate(-TURN); g.scale(-k, k); mouse(g, .62, wake, { ink, edge, whiskers: false, ...(edge ? { skin: PINK, eye: CREAM } : {}) }); g.restore(); };
  him(edge);
  // His tail: one shape over all that lies behind him, thin where he set off and thick where it joins him.
  const back = [x - long * .4 * cos(turn) + up * sin(turn) * .8, base - foot - long * .4 * sin(turn) - up * .55 * v - 1], off = x - long * .66, way = off > start ? line(start, off) : [point(start)], [lx, ly] = way.at(-1);
  if (back[0] > lx + 1) { const d = back[0] - lx, a = [lx + d * .45, min(point(lx + d * .45)[1], base)], b = [back[0] - d * .35, back[1]]; for (let i = 1; i <= 10; i++) way.push(cubic([lx, ly], a, b, back, i / 10)); }
  if (way.length > 2) {
    const thin = long * .022, thick = thin + long * .036 * min((back[0] - start) / long, 1), n = way.length;
    const side = s => way.map(([px, py], i) => { const a = way[max(i - 1, 0)], b = way[min(i + 1, n - 1)], d = max(hypot(b[0] - a[0], b[1] - a[1]), 1e-6), t = (thin + (thick - thin) * (i / n) ** 2) * s; return [px - (b[1] - a[1]) / d * t, py + (b[0] - a[0]) / d * t]; });
    paint(1, () => { for (const q of [...side(1), ...side(-1).reverse()]) g.lineTo(...q); g.closePath(); }); g.fillStyle = ink; g.fill(disc(...way[0], thin)); g.fill(disc(...way[n - 1], thick));
  }
  him(null);
}

// The pot ---------------------------------------------------------------------------------------------------------------------------------------
/** Where the hand of `stir.json` goes round: the pot stands under the middle of it, and everything of it is measured in halves of how wide that is. */
export function goesRound(g, p, e) {
  const at = Array.from({ length: 24 }, (_, i) => figure(g, p, i / 24 * p.long, e, onYellow(YELLOW), YELLOW, { over: false }).H.R[9]), x = at.map(q => q.x), y = at.map(q => q.y);
  return { x: (min(...x) + max(...x)) / 2, y: (min(...y) + max(...y)) / 2, u: (max(...x) - min(...x)) / 2 };
}
const OF_POT = ({ x, y, u }) => ({ x, u, y: y + .67 * u, w: .88 * u, h: .24 * u });
const dipOf = ({ x, y, u }, hand) => ({ x: x + (hand.x - x) * .555, y: y + .686 * u + (hand.y - y) * .25 });
const oval = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
/** The pot and what is cooking in it, behind the hand that stirs (App/First/Stirring.swift has the same). */
export function potBehind(g, stove) { const { x, y, u, w, h } = OF_POT(stove); oval(g, x, y, w, h, INK); oval(g, x, y + .02 * u, w - .105 * u, h - .058 * u, '#E9762B'); }
/** What `figure` is given for the hand to close round: the spoon goes between the thumb and the fingers, down to where it stirs. */
export const spoon = stove => ({ side: 'R', draw(g, { R }) {
  const { u } = stove, h = closed(R), [a, b] = [9, 13].map(i => between(h[i], h[i + 1], .52)), grip = between(a, b, .5), dip = dipOf(stove, R[9]), l = hypot(grip.x - dip.x, grip.y - dip.y);
  oval(g, dip.x, dip.y + .01 * u, .136 * u, .047 * u, '#D9611B');
  g.lineCap = 'round'; g.strokeStyle = '#B9793F'; g.lineWidth = .09 * u; g.beginPath(); g.moveTo(grip.x + (grip.x - dip.x) / l * .48 * u, grip.y + (grip.y - dip.y) / l * .48 * u); g.lineTo(dip.x, dip.y - .035 * u); g.stroke();
} });
/** Its front, over all of it. */
export function potBefore(g, stove) {
  const { x, y, u, w, h } = OF_POT(stove), foot = y + 1.05 * u, side = w - .052 * u;
  g.fillStyle = INK; g.beginPath(); g.moveTo(x - w, y); g.ellipse(x, y, w, h, 0, Math.PI, 0, true); g.lineTo(x + side, foot - .26 * u); g.quadraticCurveTo(x + side - .02 * u, foot - .02 * u, x + w - .37 * u, foot);
  g.lineTo(x - w + .37 * u, foot); g.quadraticCurveTo(x - side + .02 * u, foot - .02 * u, x - side, foot - .26 * u); g.closePath(); g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.roundRect(x + s * (w + .063 * u) - .136 * u, y + .25 * u, .272 * u, .136 * u, .068 * u); g.fill(); }
}
