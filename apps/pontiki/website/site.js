import { load, moment, awake, eye, figure, lines, miceIn, climb, ring, potBehind, spoon, potBefore, goesRound, onStage, onYellow, mix, clamp, ease, part, INK, CREAM, YELLOW } from './figure.js';

// Scrolling is the movement. Each canvas is drawn only while it can be seen, and only when what is in it has changed.
const moves = document.documentElement.classList.contains('moves'), $ = (s, o = document) => o.querySelector(s), $$ = (s, o = document) => [...o.querySelectorAll(s)];
const small = () => innerWidth < 820;

// What is behind a drawing, as it is on the page now: something in the browser may have darkened it.
const behind = new WeakMap();
const stageOf = el => { const b = behind.get(el), t = performance.now(); if (b && t - b.t < 1500) return b.c; const c = getComputedStyle(el).backgroundColor; behind.set(el, { t, c }); return c; };

// One clock for all of them ------------------------------------------------------------------------------------------------------------------
const scenes = [];
/** `draw(g, w, h, seconds)` returns false when nothing has changed since the last time. */
function scene(canvas, draw, { every = 0 } = {}) {
  const s = { canvas, g: canvas.getContext('2d'), draw, w: 0, h: 0, on: false, every, last: -1, fresh: true };
  scenes.push(s);
  new ResizeObserver(() => { s.fresh = true; if (!moves) wake(); }).observe(canvas);
  new IntersectionObserver(([e]) => { s.on = e.isIntersecting; if (s.on) { s.fresh = true; wake(); } }, { rootMargin: '80px' }).observe(canvas);
  return s;
}
let running = false, before = 0;
function wake() { if (!running) { running = true; before = performance.now(); requestAnimationFrame(tick); } }
function tick(t) {
  const step = Math.min((t - before) / 1000, .1); before = t;
  let any = false;
  for (const s of scenes) {
    if (!s.on) continue;
    any = true;
    if (s.every && t - s.last < s.every && !s.fresh) continue;
    if (s.fresh) {
      const r = s.canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      s.w = r.width; s.h = r.height;
      const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (s.canvas.width !== w || s.canvas.height !== h) { s.canvas.width = w; s.canvas.height = h; }
      s.dpr = dpr;
    }
    if (!s.w) continue;
    s.g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    s.draw(s.g, s.w, s.h, t / 1000, step, s.fresh);
    s.last = t; s.fresh = false;
  }
  // With nothing moving, once is enough.
  if (any && moves) requestAnimationFrame(tick); else running = false;
}
const redraw = s => { s.fresh = true; wake(); };
const boxOf = (slot, canvas) => { const a = slot.getBoundingClientRect(), b = canvas.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; };
/** How far a section that holds its place has been scrolled through. */
const through = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(r.height - innerHeight, 1)); };
/** Follows the thumb closely, without its little jerks. */
const follow = (was, to, step) => Math.abs(to - was) < .0002 ? to : mix(was, to, 1 - Math.exp(-step * 16));

// The rep -------------------------------------------------------------------------------------------------------------------------------------
load('stir').then(clip => {
  const el = $('#rep'), canvas = $('.rep canvas'), slot = $('.rep .slot'), count = $('.count'), says = $$('.rep .say'), siga = $('.siga');
  const [p] = clip.parts, REPS = 3, FROM = .05, TO = .8, lay = {};
  let at = 0, shown = '', eyes = null, stove = null, lastY = scrollY, fast = 0;
  // Half a round more at the end: it stops where he is most awake.
  const local = v => { const r = part(v, FROM, TO) * (REPS + .5), n = Math.min(Math.floor(r), REPS), u = r - n; return { n: u > .93 && n < REPS ? n + 1 : n, t: u * p.long }; };
  scene(canvas, (g, w, h, now, step, fresh) => {
    const to = moves ? through(el) : 0; at = fresh ? to : follow(at, to, step);
    const { n, t } = moves ? local(at) : { n: 1, t: p.long * .45 }, stage = stageOf(el), key = `${at}|${fresh ? now : ''}|${stage}`;
    speed(step, to);
    if (key === shown) return;
    shown = key;
    g.clearRect(0, 0, w, h);
    const box = boxOf(slot, canvas); let e = eyes;
    // The pot stands lower than anything of the figure, and it stands still: so the figure has the upper part of the room, and nobody walks round it.
    if (fresh || !eyes) { eyes = e = eye(clip, { ...box, h: box.h * .84 }, { around: -30, above: 22 }); stove = goesRound(ghost, p, e); }
    // Through the mouse, and into the dark he is made of.
    const z = ease(part(at, .82, .985)), wide = Math.hypot(w, h);
    const draw = () => {
      potBehind(g, stove);
      const { J } = figure(g, p, t, e, onYellow(stage), stage, { held: spoon(stove) });
      potBefore(g, stove);
      // He sleeps in the crook of the elbow, and the first rep fetches him up to the shoulder, which is what it is for.
      climb(g, J, 'R', moves ? ease(part(at, FROM + .015, FROM + .115)) : 1, awake(p, t), lay, { big: 1.1 });
    };
    if (z > 0) {
      const m = figure(g, p, t, e, onYellow(stage), stage, { over: false }), him = miceIn(ghost, m.J, p, 1, lay, { big: 1.1 });
      // A place in his belly, well away from his eye.
      const x = him.a * 14 + him.c * 34 + him.e, y = him.b * 14 + him.d * 34 + him.f, unit = Math.hypot(him.a, him.b), k = Math.exp(Math.log(wide * .75 / (40 * unit)) * z);
      g.save(); g.translate(mix(x, w / 2, ease(z * 2)), mix(y, h / 2, ease(z * 2))); g.scale(k, k); g.translate(-x, -y); draw(); g.restore();
      if (z > .97) { g.globalAlpha = part(z, .97, 1); g.fillStyle = INK; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
    } else draw();
    count.textContent = n; count.style.opacity = 1 - part(at, .8, .84);
    $('.top').style.opacity = 1 - part(at, .84, .9);
    says.forEach((s, i) => {
      // Each has its rep. The first is there from the start, and the last goes as the mouse grows.
      const a = FROM + (TO - FROM) / (REPS + .5) * i, b = FROM + (TO - FROM) / (REPS + .5) * (i + 1), v = moves ? (i ? part(at, a, a + .03) : 1) * (1 - (i === 3 ? part(at, TO + .03, TO + .08) : part(at, b - .03, b))) : 1;
      s.style.opacity = v; s.style.translate = `0 ${(i && at < a + .03 ? 1 - v : v - 1) * 26}px`; s.classList.toggle('on', v > .01);
    });
  });
  // A page thrown past is a rep done too fast, and he says so.
  function speed(step, to) {
    const y = scrollY, v = Math.abs(y - lastY) / innerHeight / Math.max(step, .008); lastY = y;
    fast = moves && to > .06 && to < .78 ? clamp(fast + (v > 3.2 ? step * 5 : -step * .8), 0, 1.4) : 0;
    siga.classList.toggle('on', fast > .75);
  }
}).catch(() => {});
const ghost = document.createElement('canvas').getContext('2d');

// The app, following somebody -----------------------------------------------------------------------------------------------------------------
Promise.all([load('arm-2'), load('taught-5')]).then(([clip, both]) => {
  const el = $('.live'), [p] = clip.parts, words = $('.words', el), note = $('.note', el), number = $('.ring b', el), long = p.said.at(-1)[0] + 3, ends = p.reps;
  let filled = 0, was = null, eyes, began;
  const last = (list, t) => list.findLast(s => s[0] <= t) ?? list[0];
  /** Where in the one rep that was written out they are, in the three the app saw. */
  const pose = t => { const n = ends.findIndex(e => t < e); return n < 0 ? p.long - .02 : n ? .4 + t - ends[n - 1] : t; };
  scene($('canvas', el), (g, w, h, now, step, fresh) => {
    if (fresh || !eyes) eyes = eye(both, { x: w * .05, y: h * .1, w: w * 1.24, h: h * .9 }, { around: 0 });
    began ??= now;
    const t = moves ? (now - began) % long : 2.4, s = last(p.said, t), at = pose(t), stage = '#2A211B';
    g.clearRect(0, 0, w, h);
    const seen = figure(g, p, at, eyes, { body: '#8B7763', far: '#6B5A4A', root: '#8B7763', middle: '#8B7763', tip: '#8B7763', joint: null }, stage);
    lines(g, seen, eyes, last(p.lights, t)?.[1], { fades: true });
    if (s !== was) { words.textContent = s[1]; note.textContent = s[2]; number.textContent = s[3]; was = s; }
    filled = moves ? mix(filled, s[4], 1 - Math.exp(-step * 9)) : s[4];
  });
  scene($('.ring canvas', el), (g, w, h) => { g.clearRect(0, 0, w, h); ring(g, w / 2, h / 2, Math.min(w, h) * .33, filled); });
}).catch(() => {});

// A sentence ----------------------------------------------------------------------------------------------------------------------------------
{
  const el = $('#make'), canvas = $('.make canvas'), slot = $('.make .slot'), change = $('.change'), line = $('.sentence span'), chips = $$('.chips button');
  const words = 'Lift my arm out to the side, as high as it goes, and let it down again.'.split(' ');
  line.innerHTML = words.map(w => `<i>${w}</i>`).join(' ');
  // Come to by keyboard before the sentence is said: the page goes to where they are.
  change.addEventListener('focusin', () => { if (moves && !free) scrollTo(0, el.offsetTop + .85 * (el.offsetHeight - innerHeight)); });
  const marks = $$('i', line), OUT = 7, UP = 12;
  let at = 0, clip, first, wide, slow = false, n = 0, clock = 0, shown = '', free = false, turn = 0, held = null;
  Promise.all([load('taught-0'), load('taught-4')]).then(([a, b]) => { clip = first = a; wide = b; redraw(s); }).catch(() => {});
  const s = scene(canvas, (g, w, h, now, step, fresh) => {
    if (!clip) return;
    const to = moves ? through(el) : 1; at = fresh ? to : follow(at, to, step);
    // Word by word, as far as the page has come.
    const said = moves ? Math.min(Math.floor(part(at, .06, .62) * (words.length + .5)), words.length) : words.length, [p] = clip.parts;
    marks.forEach((m, i) => m.classList.toggle('on', i < said));
    const was = free; free = said === words.length && (!moves || at > .64);
    if (free !== was) { change.classList.toggle('on', free); clock = 0; }
    let t;
    if (!free) {
      const f = part(at, .06, .62) * (words.length + .5), up = first.parts[0].steps.find(x => x[0] === 0)[1], end = first.parts[0].steps.find(x => x[0] === 1)[1];
      t = f < UP ? mix(.4, up, f < OUT ? f / OUT * .55 : .55 + (f - OUT) / (UP - OUT) * .45) : mix(up + .25, end, part(f, UP, words.length));
    } else if (moves) {
      // Slower is slower, but three seconds are three seconds.
      const top = p.steps.filter(x => x[0] === 0), rest = clock % p.long, holds = rest >= top[0][1] && rest <= top.at(-1)[1];
      clock += step * (slow && !holds ? .45 : 1); t = clock % p.long;
    } else t = p.steps[0][1];
    if (!held) turn = Math.abs(turn) < .05 ? 0 : turn * Math.exp(-step * 3);
    const key = `${t.toFixed(3)}|${clip.id}|${turn.toFixed(2)}`;
    if (key === shown && !fresh) return;
    shown = key;
    g.clearRect(0, 0, w, h);
    const box = boxOf(slot, canvas), e = eye.kept?.[0] === `${w}|${h}` ? eye.kept[1] : (eye.kept = [`${w}|${h}`, eye(wide, box, { around: 0, whole: false })])[1], a = turn * Math.PI / 180;
    figure(g, p, t, { ...e, ca: Math.cos(a), sa: Math.sin(a) }, onStage, stageOf(el));
  });
  chips.forEach(b => b.addEventListener('click', async () => {
    const on = b.getAttribute('aria-pressed') !== 'true', c = b.dataset.change; b.setAttribute('aria-pressed', on);
    if (c === 'slower') slow = on; else n = on ? n | +c : n & ~+c;
    try { const next = await load(`taught-${n}`); clip = next; clock = 0; redraw(s); } catch { b.setAttribute('aria-pressed', !on); }
  }));
  // The next press has nothing to wait for.
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); for (let i = 1; i < 8; i++) load(`taught-${i}`).catch(() => {}); } }, { rootMargin: '600px' }).observe(el);
  // Taken hold of, it turns with the thumb and goes back by itself.
  canvas.addEventListener('pointerdown', e => { held = { x: e.clientX, turn }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (held) { turn = held.turn - (e.clientX - held.x) * .45; if (!moves) redraw(s); } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { held = null; if (!moves) { turn = 0; redraw(s); } });
}

// A film of it --------------------------------------------------------------------------------------------------------------------------------
load('knee').then(clip => {
  const [p] = clip.parts, up = p.steps[0][1];
  scene($('.strip canvas'), (g, w, h, now, step, fresh) => {
    if (!fresh) return;
    const n = small() ? 4 : 7, gap = 6, wide = (w - gap * (n - 1)) / n;
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const t = mix(.4, p.steps.at(-1)[1], i / (n - 1)), x = i * (wide + gap);
      g.save(); g.beginPath(); g.roundRect(x, 0, wide, h, 14); g.clip(); g.fillStyle = '#2A211B'; g.fillRect(x, 0, wide, h);
      const e = eye(clip, { x: x + wide * .1, y: h * .09, w: wide * .8, h: h * .82 }, { around: -52, whole: true });
      lines(g, figure(g, p, t, e, onStage, '#2A211B'), e, ''); g.restore();
    }
  });
}).catch(() => {});

// All of them ---------------------------------------------------------------------------------------------------------------------------------
for (const li of $$('.troupe li')) {
  const canvas = $('canvas', li), lay = {}, floor = $('.troupe');
  let clip, e, asked = false, offset = Math.random() * 3;
  const s = scene(canvas, (g, w, h, now, step, fresh) => {
    if (!asked) { asked = true; load(li.dataset.clip).then(c => { clip = c; redraw(s); }).catch(() => {}); }
    if (!clip) return;
    if (fresh || !e) {
      const upper = clip.parts[0].fades, box = { x: w * .02, y: h * (upper ? .16 : .06), w: w * (upper ? .82 : .86), h: h * (upper ? .84 : .925) };
      e = eye(clip, box, { around: +li.dataset.around, above: +(li.dataset.above ?? 3), foot: true });
    }
    const [p, t] = moment(clip, moves ? now + offset : (clip.parts[0].steps[0]?.[1] ?? 0)), stage = stageOf(floor);
    g.clearRect(0, 0, w, h);
    const { J } = figure(g, p, t, e, onYellow(stage), stage);
    if (p.bed) miceIn(g, J, p, awake(p, t), lay);
  }, { every: 30 });
}

// What they see -------------------------------------------------------------------------------------------------------------------------------
{
  const box = $('.seen'), canvas = $('canvas', box);
  let sees = 'numbers', clip, e;
  load('knee').then(c => { clip = c; redraw(s); }).catch(() => {});
  const s = scene(canvas, (g, w, h, now, step, fresh) => {
    if (!clip) return;
    if (fresh || !e) e = eye(clip, { x: w * .1, y: h * .08, w: w * .8, h: h * .84 }, { around: -52, whole: true });
    g.clearRect(0, 0, w, h);
    if (sees !== 'lines' && sees !== 'video') return;
    const [p, t] = moment(clip, moves ? now : clip.parts[0].steps[0][1]), lit = p.lights.findLast(l => l[0] <= t)?.[1] ?? '';
    const seen = figure(g, p, t, e, { body: '#8B7763', far: '#6B5A4A', root: '#8B7763', middle: '#8B7763', tip: '#8B7763', joint: null }, stageOf(box), { over: sees === 'video' });
    lines(g, seen, e, lit);
  });
  for (const r of $$('input', $('.sees'))) r.addEventListener('change', () => { sees = box.dataset.sees = r.value; redraw(s); });
}
