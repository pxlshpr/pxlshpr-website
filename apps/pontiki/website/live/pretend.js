// An app that isn't there: it says over the line what the real one would, about somebody made up. For looking at the page with no phone (?pretend), and for the
// tests, where it is at the other end of a real line (tools/web-live). What it says and counts is what the app itself said and counted of the site's figures.
import { read, write, BODY } from './wire.js';
import { Film } from './camera.js';
import { load, awake, eye, figure, mix, clamp } from '../figure.js';

/** Two ends in one page. */
export function pair() {
  const end = () => { let hear, early = []; const e = { other: null, waiting: () => 0, set hears(f) { hear = f; for (const a of early.splice(0)) f(...a); }, get: (...a) => hear ? hear(...a) : early.push(a), close: () => { a.over(); b.over(); } }; e.lost = new Promise(r => e.over = r); return e; };
  const a = end(), b = end(); a.send = (l, x) => { queueMicrotask(() => b.get(l, x)); return 0; }; b.send = (l, x) => { queueMicrotask(() => a.get(l, x)); return 0; };
  a.other = { name: 'an iPhone that isn’t there', kind: 'phone' }; b.other = { name: 'The page', kind: 'browser' }; return [a, b];
}

const line = n => n.replace(/^(.*)([LR])$/, (_, a, s) => (/thumb|index|middle|ring|little/.test(a) ? `finger.${s === 'L' ? 'left' : 'right'}.${a}` : `${a}.${s === 'L' ? 'left' : 'right'}`));
const bend = (a, b, c) => { const u = [a.x - b.x, a.y - b.y], v = [c.x - b.x, c.y - b.y]; return Math.acos(clamp((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)), -1, 1)) * 180 / Math.PI; };
/** What each is measured by: how far it goes, and where it should be in either step. */
const SETS = {
  'arm-2': { sets: 2, about: '2 sets of 3, held for 3 seconds', seat: 'rightShoulder', of: J => 180 - bend({ x: J.shoulderR.x, y: J.shoulderR.y + 9 }, J.shoulderR, J.elbowR), most: 180, zones: [[80, 100], [0, 20]], around: 0, ready: ['Sit or stand.'], stand: 'In front of you, as high as your chest.' },
  squat: { sets: 2, about: '2 sets of 3', seat: 'rightKnee', of: J => 180 - bend(J.hipR, J.kneeR, J.ankleR), most: 150, zones: [[60, 110], [0, 15]], around: -58, ready: ['Stand with your feet as wide as your hips.', 'Have ready: a chair to hold on to.'], stand: 'To your right, as high as your hip.' },
  knee: { sets: 1, about: '3 times', seat: 'rightHip', of: J => 180 - bend(J.shoulderR, J.hipR, J.kneeR), most: 140, zones: [[70, 110], [0, 15]], around: -52, ready: ['Stand up straight.'], stand: 'To your right, as high as your hip.' },
};
const ROUTINE = { id: 'morning', name: 'Morning', items: ['squat', 'knee'] };

export class Pretend {
  constructor(line) {
    this.wish = { watches: true, pictures: 1280 }; this.role = 'eye'; this.sounds = false; this.sent = ''; this.number = 0; this.film = new Film((k, m) => this.say(k, m)); this.came = [];
    this.ready = Promise.all(Object.keys(SETS).map(async id => { const c = await load(id); SETS[id].clip = c; SETS[id].raw = await (await fetch(new URL(`../figures/${id}.json`, import.meta.url))).json(); SETS[id].name = c.name; }));
    if (line) this.attach(line);
  }
  /** Another line after one was lost: whatever goes on, goes on. */
  attach(line) {
    this.line = line; line.hears = (_, b) => { const m = read(b); if (m) this.hear(m); };
    line.lost.then(() => { if (this.line === line) { this.line = null; clearInterval(this.hums); } });
  }
  say(kind, o) { if (!this.line) return 0; const [lane, bytes] = write(kind, o); return this.line.send(lane, bytes); }
  page(p) { this.now = p; p.clip ??= undefined; const k = JSON.stringify({ ...p, hasSound: !!this.sounds }); if (k !== this.sent) { this.sent = k; this.say('page', { ...p, hasSound: !!this.sounds }); } }

  async hear(m) {
    await this.ready;
    switch (m.kind) {
      case 'hello': this.them = m; this.say('hello', { speaks: 1, least: 1, device: { key: '', name: 'iPhone 16', kind: 'phone' }, can: ['eye', 'screen'], app: '1.0' });
        this.say('list', { exercises: Object.entries(SETS).map(([id, s]) => ({ id, name: s.name, about: s.about })), routines: [{ id: ROUTINE.id, name: ROUTINE.name, about: '2 exercises' }] }); this.sent = ''; this.page(this.now ?? { page: 'none' }); this.film.key = true; break;
      case 'wish': this.wish = { ...this.wish, ...m }; break;
      case 'got': this.got = m; break;
      case 'ping': this.say('pong', { at: m.at, theirs: performance.now() / 1000 }); break;
      case 'ask': this.ask(m); break;
      case 'order': this.order(m.order); break;
      case 'picture': case 'still': this.came.push([m.kind, m.number, m.time, m.width, m.height, !!m.head, m.body.length]); this.onPicture?.(m); break;
      case 'eye': this.eye = m; break;
      case 'bye': this.stop(); break;
    }
  }
  ask({ ask, id, on }) {
    if (ask === 'open') { this.items = id === ROUTINE.id ? ROUTINE.items : [id]; this.title = id === ROUTINE.id ? ROUTINE.name : SETS[id].name; this.before(); }
    else if (ask === 'close') { this.stop(); this.page({ page: 'none' }); }
    else if (ask === 'clip') this.say('clip', { clip: { ...SETS[id].raw, around: SETS[id].around } });
    else if (ask === 'sound') { this.sounds = on; this.hum(on); this.page({ ...this.now }); }
    else if (ask === 'stills') this.film.stills = on;
    else if (ask === 'eye') { this.role = on ? 'screen' : 'eye'; this.say('be', { role: on ? 'eye' : 'screen' }); if (on) this.say('wish', { watches: true, hands: true, pictures: 1280 }); this.sent = ''; this.page({ ...this.now }); }
  }
  before() {
    this.stop(); const s = SETS[this.items[0]];
    this.page({ page: 'before', title: this.title, clip: this.items[0], about: this.items.length > 1 ? 'Two exercises, one after the other.' : s.about, ready: s.ready, stand: s.stand, care: 'Stop if anything hurts. This is somebody made up, so nothing is kept.', isPretend: true });
  }
  order(o) {
    if (o === 'start' && this.now?.page === 'before') { this.counted = 0; this.done = []; this.begin(0); }
    else if (o === 'pause') { this.paused = 'Paused'; this.look(); } else if (o === 'resume') { this.paused = undefined; }
    else if (o === 'skipRest') this.rest = 0; else if (o === 'skipBreather') this.rest = 0;
    else if (o === 'end') this.after(); else if (o === 'flip') { this.isMirrored = !this.isMirrored; this.film.key = true; } else if (o === 'widen') this.isWide = !this.isWide; else if (o === 'fresh') this.film.key = true;
  }
  stop() { clearInterval(this.beat); this.beat = null; this.paused = undefined; }

  // The set ---------------------------------------------------------------------------------------------------------------------------------
  begin(n) {
    clearInterval(this.beat); this.part = n; this.id = this.items[n]; this.set = 1; this.t = -1.2; this.rest = null; this.paused = undefined; this.at = performance.now(); this.eyes = null; this.was = 0;
    this.beat = setInterval(() => this.tick(), 33);
  }
  tick() {
    const now = performance.now(), step = Math.min((now - this.at) / 1000, .2); this.at = now;
    const s = SETS[this.id], [p] = s.clip.parts, ends = p.reps;
    if (this.paused === undefined) {
      if (this.rest !== null) { this.rest -= step; if (this.rest <= 0) { this.rest = null; if (this.next) { this.next = false; return this.begin(this.part + 1); } this.set++; this.t = .5; this.was = 0; } }
      else { this.t += step; if (this.t > ends.at(-1) + 1.4) return this.over(); }
    }
    this.look();
  }
  over() {
    const s = SETS[this.id];
    if (this.set < s.sets) { this.rest = 12; return; }
    if (!this.done.some(d => d.id === this.id)) this.done.push({ id: this.id, name: s.name, n: 3 * s.sets });
    if (this.t < s.clip.parts[0].reps.at(-1) + 3) { this.t += .033; return this.look('done'); }
    if (this.part + 1 < this.items.length) { this.next = true; this.rest = 9; this.t = 0; return; }
    this.after();
  }
  after() {
    this.stop(); const s = SETS[this.id], p = s.clip.parts[0], mine = this.done.some(d => d.id === this.id) ? [] : [{ name: s.name, n: (this.set - 1) * 3 + p.reps.filter(e => e < this.t).length }], all = [...this.done, ...mine], n = all.reduce((n, d) => n + d.n, 0), of = this.items.reduce((n, i) => n + 3 * SETS[i].sets, 0);
    this.page({ page: 'after', done: { title: !n ? 'Nothing counted this time.' : n >= of ? `All ${of} done.` : `${n} of ${of} done.`, counted: n, parts: all.map(d => ({ name: d.name, count: `${d.n} of ${3 * SETS[Object.keys(SETS).find(k => SETS[k].name === d.name)].sets}` })) }, isPretend: true });
  }
  /** What the page shows now, and one picture with what is on it. */
  look(how) {
    const s = SETS[this.id], clip = s.clip, [p] = clip.parts, t = Math.max(this.t, 0), last = (l, t) => l.findLast(x => x[0] <= t) ?? l[0], isResting = this.rest !== null;
    const n = p.reps.findIndex(e => t < e), at = isResting ? 0 : n < 0 ? p.long - .02 : n ? .4 + t - p.reps[n - 1] : t, said = last(p.said, t), bones = [...p.bright].map(line).join(' ');
    const base = { page: 'doing', title: s.name, place: s.sets > 1 ? `Set ${this.set} of ${s.sets}` : undefined, bones, around: 'shoulders trunk', isWide: !!this.isWide, isMirrored: !!this.isMirrored, isPretend: true, clip: this.id, ...(this.paused === undefined ? {} : { paused: this.paused }) };
    // How many are done, the seconds of a hold or a rest, and where the mouse is: three things, each in its own place.
    const done = p.reps.filter(e => e <= t).length, from = done ? p.reps[done - 1] : 0, part = how || isResting || done > 2 || this.t < 0 ? 0 : clamp((t - from) / (p.reps[done] - from)), holds = said[2] === 'Hold him there', hill = { reps: 1, wide: 1 }, parts = [];
    for (let i = 0; i < s.sets; i++) parts.push(...(i ? [{ reps: 0, wide: .5 }] : []), hill, hill, hill);
    const start = (this.set - 1) * 4, n3 = isResting || how ? 3 : done, left = s.sets * 3 - (this.set - 1) * 3 - n3, one = p.reps[1] - p.reps[0], more = left * one + (s.sets - this.set) * 15;
    const counts = { reps: { done: n3, of: 3, isOfSets: false }, hasSeconds: s.sets > 1 || p.said.some(x => x[2] === 'Hold him there') || undefined, hills: { parts, at: start + n3 + part + (isResting ? .5 : 0) }, isAwake: !how && !isResting && this.t >= 0 && this.paused === undefined || undefined,
      lasts: n3 + this.set > 2 && !how ? `about ${more < 60 ? `${Math.max(5, Math.round(more / 5) * 5)} s` : `${Math.round(more / 60)} min`} left` : undefined, seconds: isResting ? { left: Math.ceil(this.rest), gone: 1 - this.rest / 12, isHeldUp: false } : holds ? { left: said[3], gone: said[4], isHeldUp: false } : undefined };
    if (this.next) this.page({ page: 'breather', title: SETS[this.items[this.part + 1]].name, about: SETS[this.items[this.part + 1]].about, ready: SETS[this.items[this.part + 1]].ready, clip: this.items[this.part + 1], words: 'Next.', note: SETS[this.items[this.part + 1]].name, count: Math.ceil(this.rest), filled: 1, seconds: { left: Math.ceil(this.rest), gone: 1 - this.rest / 9, isHeldUp: false }, ...(this.paused === undefined ? {} : { paused: this.paused }) });
    else if (isResting) this.page({ ...base, ...counts, words: 'Rest.', note: 'He’s only dozing', count: Math.ceil(this.rest), filled: 1, press: { words: 'Go now', order: 'skipRest' } });
    else if (how === 'done') this.page({ ...base, ...counts, words: 'Opa!', note: 'Back to sleep, little mouse', count: 3, filled: 1 });
    else if (this.t < 0) this.page({ ...base, ...counts, words: 'Looking for you.', count: 0, filled: 0, starts: true });
    else this.page({ ...base, ...counts, words: said[1], note: said[2] || undefined, count: said[3], filled: said[4], starts: t < .5 });
    const counted = p.reps.filter(e => e <= t).length; if (counted > this.was) this.knock = 1; if (said[2] === 'Hold him there' && said[3] !== this.held) this.knock ??= .35; this.held = said[3]; this.was = counted;
    if (this.role === 'eye') this.picture(s, clip, p, at, t, isResting);
  }
  picture(s, clip, p, at, t, isResting) {
    // The room they are in, as the camera has it: 9 by 16, no larger than is asked for.
    const long = Math.min(this.wish.pictures ?? 640, 1280), h = Math.round(long / 2) * 2, w = Math.round(long * .5625 / 2) * 2, c = this.canvas ??= new OffscreenCanvas(w, h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.eyes = null; }
    const g = this.g ??= c.getContext('2d', { alpha: false }), e = this.eyes ??= eye(clip, { x: w * .14, y: h * .17, w: w * .72, h: h * .72 }, { around: s.around, above: 2, whole: true, foot: true });
    const wall = g.createLinearGradient(0, 0, 0, h * .8); wall.addColorStop(0, '#C9BBA3'); wall.addColorStop(1, '#B3A288'); g.fillStyle = wall; g.fillRect(0, 0, w, h); g.fillStyle = '#7D6650'; g.fillRect(0, h * .8, w, h * .2); g.fillStyle = '#E8E0CF'; g.fillRect(0, h * .785, w, h * .015);
    g.fillStyle = '#DCEAF0'; g.fillRect(w * .62, h * .08, w * .28, h * .24); g.fillStyle = '#EFE7D6'; g.fillRect(w * .755, h * .08, w * .012, h * .24); g.strokeStyle = '#EFE7D6'; g.lineWidth = w * .014; g.strokeRect(w * .62, h * .08, w * .28, h * .24);
    g.fillStyle = '#4C6B45'; for (const [x, y, r] of [[.1, .66, .06], [.16, .62, .055], [.13, .7, .06]]) { g.beginPath(); g.arc(w * x, h * y, w * r, 0, 7); g.fill(); } g.fillStyle = '#A5533A'; g.fillRect(w * .07, h * .73, w * .13, h * .075);
    const back = '#B3A288', { J, H } = figure(g, { ...p, fades: false, legsFade: false, bright: new Set() }, at, e, { body: '#4A5568', far: '#3B4454', root: '#4A5568', middle: '#4A5568', tip: '#4A5568', joint: null }, back);
    const time = performance.now() / 1000, to = q => ({ x: q.x / h, y: 1 - q.y / h, c: .92 }), number = ++this.number;
    const f = { number, time, aspect: w / h, J: Object.fromEntries(BODY.map(n => [n, to(J[n])])), H: { L: H.L.map(to), R: H.R.map(to) } };
    this.say('joints', f);
    if (!isResting && this.t > .2) {
      const v = s.of(Object.fromEntries(Object.entries(J).map(([k, q]) => [k, { x: q.x, y: q.y }]))), step = at < (p.steps.findLast(x => x[0] === 0)?.[1] ?? 1) || at < .41 ? 0 : 1, z = s.zones[step], lit = p.lights.findLast(l => l[0] <= t)?.[1] ?? '', is = v >= z[0] && v <= z[1];
      this.say('marks', { at: time, lit: lit.split(' ').filter(Boolean).map(l => line(l.slice(0, -1)) + l.at(-1)).join(' '), mouse: { bed: p.bed, helpers: p.helpers, awake: awake(p, at) }, dial: { key: s.seat + this.id, seat: s.seat, text: Math.round(v / 5) * 5 + '°', value: clamp(v / s.most), from: z[0] / s.most, to: z[1] / s.most, isSure: true, ...(is ? { light: 'green' } : {}) } });
    } else this.say('marks', { at: time, lit: '' });
    if (this.wish.pictures && this.wish.watches !== false && this.line && this.line.waiting('pictures') < 90_000) this.film.take(c, time).catch(e => { this.trouble = e.message; });
  }

  /** A knock when one counts, and a soft one for each second of a hold. */
  hum(on) {
    clearInterval(this.hums); if (!on) return;
    const rate = 24000; let from = performance.now(), n = 0, number = 0, age = 1e9, loud = 0;
    this.hums = setInterval(() => {
      while (n < (performance.now() - from) / 1000 * rate) {
        if (this.knock) { loud = this.knock; this.knock = null; age = 0; }
        const samples = new Int16Array(480); for (let i = 0; i < 480; i++, age++) { const t = age / rate; samples[i] = loud * 9000 * (Math.sin(t * 880 * 2 * Math.PI) * Math.exp(-t * 7) + Math.sin(t * 1318 * 2 * Math.PI) * .5 * Math.exp(-t * 9)); }
        n += 480; this.say('sound', { number: ++number, rate, samples });
      }
    }, 20);
  }
}
