// The app's screen in a browser, or its camera. The app runs the set and says what is on the page (docs/DEVICES.md, "What a browser hears"); here it is drawn,
// and what is pressed goes back. ?pretend plays a set by somebody made up with no app at all, and ?numbers says how the line is.
import { join, asCode, isCode, spoken, to64, from64 } from './line.js';
import { read, write } from './wire.js';
import { Pictures, opensH264 } from './pictures.js';
import { Over, covering, roundArrow } from './over.js';
import { Sound } from './sound.js';
import { Camera, hasCamera } from './camera.js';
import { open as opened, moment, awake, eye, figure, mouse, miceIn, upOf, groundOf, ring, hills, onStage, onYellow, mix, clamp, ease, INK, CREAM, YELLOW } from '../figure.js';

const $ = (s, o = document) => o.querySelector(s), $$ = (s, o = document) => [...o.querySelectorAll(s)], body = document.body;
const still = matchMedia('(prefers-reduced-motion: reduce)'), asks = new URLSearchParams(location.search);
const ICONS = {
  wide: '<circle cx="12" cy="7.2" r="2.9"/><path d="M6.6 19v-1.4a5.4 5.4 0 0 1 10.8 0V19M4.6 8 2 10.6l2.6 2.6M19.4 8l2.6 2.6-2.6 2.6"/>',
  flip: '<path d="M4 9a2 2 0 0 1 2-2h1.6l1.2-2h6.4l1.2 2H18a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M9.2 13.4a3 3 0 0 1 5.3-1.6m.3 1.8a3 3 0 0 1-5.3 1.6"/><path d="M14.8 9.9v2h-2M9.2 17.1v-2h2" stroke-width="1.8"/>',
  quiet: '<path d="M4 9.5v5h3.5L12 18.500v-13L7.500 9.500z"/><path d="m16 10 4.500 4.500m0-4.500L16 14.500"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6m2.700-8.700a8 8 0 0 1 0 11.400"/>',
  pause: '<path d="M9 6v12M15 6v12" stroke-width="3.400"/>', x: '<path d="m6.500 6.500 11 11m0-11-11 11" stroke-width="2.800"/>',
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

// Who is at the other end ---------------------------------------------------------------------------------------------------------------------
let line = null, phone = 'Your iPhone', page = { page: 'none' }, list = null, role = 'screen', looking = null, seenGot = '';
const pictures = new Pictures(() => tell('order', { order: 'fresh' })), over = new Over(), sound = new Sound(), clips = new Map(), numbers = { at: performance.now(), n: 0, bytes: 0, joints: 0, trip: null };
const tell = (kind, o) => { const [lane, bytes] = write(kind, o); return line?.send(lane, bytes) ?? 0; };
const order = o => { buzz(); tell('order', { order: o }); }, ask = (what, more) => tell('ask', { ask: what, ...more });
const buzz = () => navigator.vibrate?.(8);

const kept = { get again() { const a = sessionStorage.getItem('again'); return a ? from64(a) : null; }, set again(b) { if (b) sessionStorage.setItem('again', to64(b)); else sessionStorage.removeItem('again'); } };
/** What is at the other end, in the words of this page: an iPad isn't called an iPhone once it has said what it is. */
const theirs = t => t.replaceAll('iPhone', sessionStorage.getItem('thing') || 'iPhone');
function names(kind) { const n = { pad: 'iPad', mac: 'Mac' }[kind]; if (n) sessionStorage.setItem('thing', n); else sessionStorage.removeItem('thing'); for (const e of $$('.away h1, .kept, .none')) e.textContent = theirs(e.dataset.says ??= e.textContent); }
const may = {};
/** This tab, for as long as it is open. A name for a page: "Chrome on Android". */
const me = (() => {
  const u = navigator.userAgent, which = /Edg\//.test(u) ? 'Edge' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /OPR\//.test(u) ? 'Opera' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'A browser';
  const on = /Android/.test(u) ? 'Android' : /iPhone/.test(u) ? 'an iPhone' : /iPad/.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1) ? 'an iPad' : /Mac/.test(u) ? 'a Mac' : /Windows/.test(u) ? 'Windows' : /CrOS/.test(u) ? 'a Chromebook' : 'Linux';
  let key = sessionStorage.getItem('key'); if (!key) sessionStorage.setItem('key', key = to64(crypto.getRandomValues(new Uint8Array(32))));
  // Many of them have to be let onto the network in the house, once: a Mac refuses it to all but Safari until somebody says yes, and so does Android from 17 on.
  Object.assign(may, { which, asks: which !== 'Safari' && !/iPhone|iPad/.test(on), isMac: on === 'a Mac', isAndroid: on === 'Android' });
  return { key, name: `${which} on ${on}`, kind: 'browser' };
})();
if (may.asks) {
  $('.allow').textContent = may.isAndroid ? `If your phone asks whether ${may.which} may find nearby devices, allow it.` : `If ${may.isMac ? 'this Mac' : 'it'} asks whether ${may.which} may find devices on your network, allow it.`;
  // So that it asks now, and not when a code is running out: this looks for nobody, and is gone after some seconds.
  if (may.isMac || may.isAndroid) try { const p = new RTCPeerConnection(); p.createDataChannel('none'); p.setLocalDescription().catch(() => {}); setTimeout(() => p.close(), 8000); } catch { /* it has none, and says so when it is needed */ }
}
const WHY = {
  NO_ROOM: 'That code isn’t there any more. Your iPhone can show a new one.', USED: 'That code has been used already. Your iPhone can show a new one.',
  TOO_MANY: 'That was a lot of tries. Wait a little while, then try again.', NOT_THEM: 'Somebody else answered, so I stopped. Try with a new code.',
  NO_WAY: may.isMac && may.asks ? `I found your iPhone, but ${may.which} couldn’t get to it. Put both on the same Wi-Fi, and allow ${may.which} in System Settings, Privacy & Security, Local Network. Then try with a new code.`
    : may.isAndroid ? `I found your iPhone, but ${may.which} couldn’t get to it. Put both on the same Wi-Fi. On a newer Android, also allow Nearby devices for it: Settings, Apps, ${may.which}, Permissions. Then try with a new code.` : 'I found your iPhone, but not a way straight to it. Put both on the same Wi-Fi, and try with a new code.', OFFLINE: 'I can’t get to the internet. It is only needed to find each other.',
};

const go = p => { if (body.dataset.page !== p) { body.dataset.page = p; $('meta[name=theme-color]').content = getComputedStyle(body).backgroundColor; scrollTo(0, 0); wake(); inside(['before', 'live', 'after'].includes(p)); } };

/** Android's swipe back, and a browser's own arrow: out of an exercise it is what the cross does (a pause first), and not the way off this page. */
let isInside = history.state === 'inside';
function inside(is) { if (is === isInside) return; isInside = is; if (is) history.pushState('inside', ''); else history.back(); }
addEventListener('popstate', () => { if (!isInside || location.hash || history.state === 'inside') return; isInside = false; const p = body.dataset.page; $(p === 'after' ? '.after .done' : p === 'before' ? '.before .close' : '.buttons .close').click(); if (p === 'live') inside(true); });

async function connect(code) {
  looking?.abort(); const stop = looking = new AbortController();
  $('.why').textContent = ''; $('#code').blur(); go('finding');
  const lead = $('.finding .lead'); lead.textContent = 'Keep the app open on it.'; if (may.asks) setTimeout(() => { if (looking === stop) lead.textContent = $('.allow').textContent; }, 4000);
  try { const l = await join({ code, device: me, signal: stop.signal }); if (stop.signal.aborted) return l.close('another code'); begin(l); }
  catch (e) { if (stop.signal.aborted) return; go('join'); $('#code').value = ''; typed(); $('.why').textContent = WHY[e.why] ?? 'That didn’t work. Try with a new code.'; $('#code').focus(); }
}
/** After a line was lost, or the page was loaded again: with what the two kept, and no code. */
async function back() {
  looking?.abort(); const stop = looking = new AbortController(), began = performance.now();
  while (!stop.signal.aborted && kept.again) {
    try { const l = await join({ again: kept.again, device: me, signal: stop.signal }); if (stop.signal.aborted) return l.close('another code'); return begin(l); }
    catch (e) { if (stop.signal.aborted) return; await new Promise(r => setTimeout(r, e.why === 'TOO_MANY' ? 15_000 : 1000)); if (performance.now() - began > 600_000) break; }
  }
  if (!stop.signal.aborted) { leave(); $('.why').textContent = theirs('Your iPhone didn’t come back. Try with a new code.'); }
}
function begin(l) {
  line = l; kept.again = l.again; names(l.other?.kind); phone = l.other?.name || 'Your iPhone'; sleeping = false; away(false); $('.with').textContent = `With ${phone}`;
  l.hears = (lane, bytes) => { numbers.bytes += bytes.length; const m = read(bytes); if (m) hear(m); };
  l.lost.then(why => { if (line === l) gone(why); });
  tell('hello', { speaks: 1, least: 1, device: me, can: hasCamera() ? ['screen', 'eye'] : ['screen'] });
  opensH264().then(can => { if (!can) ask('stills', { on: true }); });
  wish(); if (role === 'eye') ask('eye', { on: true }); if (sound.isOn) ask('sound', { on: true });
  clips.forEach((c, id) => { if (!c) clips.delete(id); });
  if (body.dataset.page === 'finding') show(page);
}
let left = null, sleeping = false;
/** Over everything while the phone can't be heard, or its app is behind another one. */
function away(is) { $('.away').hidden = !is; $('.away p').textContent = sleeping ? 'The app isn’t open on it any more. Open it again, and it goes on.' : 'I’m looking for it. Keep the app open on it.'; }
function gone() {
  line = null; sharp = null;
  // Said goodbye: there is nobody to look for.
  if (left) { const why = left; left = null; leave(); $('.why').textContent = why; return; }
  if (body.dataset.page === 'finding') go('finding'); else away(true);
  back();
}
function leave() {
  looking?.abort(); if (line) { tell('bye', { why: 'closed' }); const l = line; line = null; setTimeout(() => l.close('left'), 200); }
  kept.again = null; role = 'screen'; camera.stop(); sound.stop(); pictures.clear(); page = { page: 'none' }; list = null; clips.clear(); sleeping = false; away(false); free(); go('join'); typed();
}

// What it says -------------------------------------------------------------------------------------------------------------------------------
function hear(m) {
  switch (m.kind) {
    case 'joints': numbers.joints++; pictures.take(m); break;
    case 'marks': case 'picture': case 'still': pictures.take(m); break;
    case 'sound': sound.take(m); break;
    case 'page': show(m); break;
    case 'list': list = m; lists(); break;
    case 'clip': clips.set(m.clip.id, opened(m.clip)); wake(); break;
    case 'hello': if (sleeping) { sleeping = false; away(false); } phone = m.device?.name || phone; $('.with').textContent = `With ${phone}`; break;
    case 'be': be(m.role); break;
    case 'wish': camera.wish = { ...camera.wish, ...m, pictures: m.pictures ?? null }; break;
    case 'order': if (m.order === 'flip') camera.flip(); else if (m.order === 'fresh') camera.key = camera.film.key = true; break;
    case 'ping': tell('pong', { at: m.at, theirs: performance.now() / 1000 }); break;
    case 'pong': numbers.trip = performance.now() - m.at * 1000; break;
    case 'bye': if (m.why === 'asleep') { sleeping = true; away(true); break; }
      left = theirs(m.why === 'taken' ? 'Your iPhone works with another device now.' : m.why === 'version' ? 'The app on your iPhone is another version than this page. Update it, and try again.' : 'Your iPhone has closed it.'); break;
  }
}
/** Ten times in two seconds it says how far it has got, so that what is sent suits the line. */
setInterval(() => { if (!line) return; const g = pictures.got, k = g.joints + '|' + g.pictures; if (k !== seenGot) { seenGot = k; tell('got', g); } }, 200);
setInterval(() => { if (line) tell('ping', { at: performance.now() / 1000 }); }, 2000);

/** How large a picture is of any use here, and the shape of its place. */
let wished = '';
function wish() {
  if (role === 'eye' || !line) return;
  const v = $('.view').getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2), w = v.width || innerWidth, h = v.height || innerHeight, pictures = clamp(Math.round(Math.max(w, h) * dpr / 160) * 160, 640, 1280);
  tell('wish', { watches: true, hands: true, pictures, shape: Math.round(w / h * 100) / 100 });
}

function be(what) {
  if (what === role) return;
  role = what; if (what !== 'eye') camera.stop(); $('.live').classList.toggle('eye', what === 'eye'); pictures.clear(); numbers.n = what === 'eye' ? camera.sent : pictures.count; show(page);
  // Over a line that is newer than its camera, the app has never heard how large a picture is of use here.
  wish();
}

// The page -----------------------------------------------------------------------------------------------------------------------------------
const live = $('.live'), panel = $('.panel');
function show(p) {
  const was = page; page = p;
  if (!line && !pretends) return;
  if (p.page === 'none' || p.page === 'before') { if (role === 'eye') return watching(p); }
  if (p.page === 'none') { free(); sharp = null; lists(); $('.list .needs').textContent = p.needs ?? ''; $('.choose').inert = !!p.needs; return go('list'); }
  need(p.clip);
  if (p.page === 'before') return before(p);
  if (p.page === 'after') { free(); after(p, was.page !== 'after'); return go('after'); }
  doing(p, was);
}
function watching(p) { doing({ page: 'doing', title: p.title ?? 'This is the camera', words: 'I’m following along.', note: `${p.page === 'before' ? 'Start it' : 'Choose one'} on your ${phone.replace(/^Your /, '')}`, isIdle: true }, page); }

function lists() {
  if (!list) return;
  const fill = (ul, items, make) => { ul.replaceChildren(...items.map(i => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), a = document.createElement('i'); b.type = 'button'; n.textContent = i.name; a.textContent = i.about; if (make) b.append(make(i)); b.append(n, a); b.onclick = () => { buzz(); ask('open', { id: i.id }); }; li.append(b); return li; })); };
  const key = JSON.stringify(list); if (lists.key === key) return; lists.key = key;
  fill($('.routines ul'), list.routines ?? []); $('.routines').hidden = !list.routines?.length; $('.ex').hidden = !list.exercises?.length;
  $('.none').hidden = !!(list.exercises?.length || list.routines?.length);
  fill($('.cards'), list.exercises ?? [], i => { const c = document.createElement('canvas'); acts(c, () => i.id, { every: 40, offset: Math.random() * 4 }); return c; });
}

function before(p) {
  const b = $('.before'), rows = (ul, all) => ul.replaceChildren(...all.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
  $('h1', b).textContent = p.title ?? ''; $('.about', b).textContent = p.about ?? '';
  $('.ready', b).hidden = !p.ready?.length; rows($('.ready ul', b), p.ready ?? []); $('.stand', b).hidden = !p.stand; $('.stand p', b).textContent = p.stand ?? '';
  $('.care', b).textContent = p.care ?? ''; $('.needs', b).textContent = p.needs ?? ''; $('.start', b).disabled = !!p.needs; free(); go('before');
}

function after(p, isNew) {
  const a = $('.after'), d = p.done ?? { title: 'Done.', parts: [], counted: 0 };
  $('h1', a).textContent = d.title; $('.awake', a).hidden = !d.counted; $('.kept', a).hidden = !!p.isPretend && !pretends;
  $('.parts', a).replaceChildren(...d.parts.map(q => { const li = document.createElement('li'), n = document.createElement('b'), c = document.createElement('span'); n.textContent = q.name; c.textContent = q.count; li.append(n, c); return li; }));
  if (isNew) { pictures.clear(); woke.at = performance.now(); if (document.fullscreenElement && body.dataset.full) document.exitFullscreen().catch(() => {}); }
}

/** An app from before build 54 has one number for the reps and the seconds alike: "6 of 10", then "4 seconds left". Here each has its place, so what it said of the reps last is kept. */
let before54 = { done: 0 };
function told(p) {
  if (p.reps || p.seconds || p.count === undefined || p.count === null) return p;
  const [, n, of] = /^(\d+) (?:of (\d+)|done)/.exec(p.spoken ?? '') ?? []; if (n !== undefined) before54 = { done: +n, ...(of ? { of: +of } : {}) };
  const r = before54, some = r.of ? Math.ceil(r.of / 12) : 1, parts = r.of ? Array.from({ length: Math.ceil(r.of / some) }, () => ({ reps: some, wide: 1 })) : [], seconds = n === undefined ? { left: p.count, gone: p.filled ?? 0 } : undefined;
  return { ...p, hasSeconds: !!seconds, seconds, ...(p.page === 'breather' ? {} : { reps: r, hills: { parts, at: r.done / some }, isAwake: !p.starts && p.note !== 'He’s only dozing' && p.words !== 'Opa!' }) };
}
function doing(p, was) {
  p = told(p);
  const put = (s, t, o = live) => { const el = $(s, o); if (el.textContent !== (t ?? '')) el.textContent = t ?? ''; return el; }, on = (c, v) => live.classList.toggle(c, !!v);
  if (body.dataset.page !== 'live') { trek.n = null; go('live'); hold(); arrange(); }
  put('.name h1', p.page === 'breather' ? '' : p.title); put('.place', p.place);
  put('.says', p.isPretend ? 'An example, by somebody made up' : p.isFilming ? 'Recording' : role === 'eye' ? 'This is the camera' : '');
  const way = $('.way', live), w = p.way, wKey = JSON.stringify(w ?? 0);
  if (way.dataset.of !== wKey) {
    way.dataset.of = wKey; way.replaceChildren();
    if (w) { for (const c of w.arrows ?? []) { const a = document.createElement('canvas'); a.width = a.height = 60; a.style.cssText = 'width:26px;height:26px;flex:none'; const g = a.getContext('2d'); g.scale(60 / 26, 60 / 26); roundArrow(g, 13, 13, 9.5, c); way.append(a); } const t = document.createElement('span'); t.textContent = w.isNext ? 'Next, ' + w.name.charAt(0).toLowerCase() + w.name.slice(1) : w.name; if (w.path) { const s = document.createElement('small'); s.textContent = w.path; t.append(s); } way.append(t); }
  }
  put('.tells', p.paused === undefined ? p.tells : ''); put('.now', p.press?.words).hidden = !p.press || p.paused !== undefined || p.page === 'breather'; $('.now', live).dataset.order = p.press?.order ?? '';
  on('starting', p.starts && p.page === 'doing'); on('resting-between', p.page === 'breather'); on('is-paused', p.paused !== undefined); on('is-troubled', p.trouble); on('is-idle', p.isIdle);
  if (p.page === 'breather') { const b = $('.breather'); put('h1', p.title, b); put('.about', p.about, b); put('.ready', p.ready?.join(' '), b); }
  put('p', p.paused && p.paused !== 'Paused' ? p.paused : '', $('.waits')); if (p.trouble) { put('h1', p.trouble.title, $('.trouble')); put('p', p.trouble.words, $('.trouble')); }
  if (p.page === 'asking') { on('is-paused', false); }
  const words = p.words ?? '', note = p.note ?? '';
  if ($('.words', live).textContent !== words || $('.note', live).textContent !== note) says(words, note);
  const r = p.reps, sec = p.seconds, has = (c, v) => panel.classList.toggle(c, !!v), lasts = $('.lasts', panel), wide = panel.classList.contains('has-seconds');
  has('has-seconds', p.hasSeconds || sec); has('counts', sec); has('held-up', sec?.isHeldUp); if (wide !== panel.classList.contains('has-seconds')) fit();
  if (sec) { put('b', String(sec.left), $('.seconds')).classList.toggle('long', sec.left > 9); put('i', 'sec', $('.seconds')); $('.seconds').style.setProperty('--gone', clamp(sec.gone) * 100); }
  $('.count', panel).hidden = !r; if (r) { put('b', String(r.done), $('.count', panel)); put('.of', r.of ? `of ${r.of}${r.isOfSets ? ' sets' : ''}` : 'No number set', panel).classList.toggle('none', !r.of); }
  if (lasts.dataset.of !== (p.lasts ?? '')) { lasts.dataset.of = p.lasts ?? ''; const [a, ...more] = (p.lasts ?? '').split(' '); lasts.replaceChildren(...[a, more.join(' ')].filter(Boolean).map((t, i) => { const e = document.createElement('span'); e.textContent = i ? t : t + ' '; return e; })); }
  trek.to = p.hills; trek.wake = p.isAwake ? 1 : 0;
  const wider = $('.wide', $('.buttons')); wider.setAttribute('aria-pressed', String(!!p.isWide));
  // Only where the camera in the app has something wider, and never for this browser's own.
  for (const [s, hide] of [['.wide', role === 'eye' || p.isWide == null], ['.flip', p.isPretend && !pretends], ['.sound', role === 'eye'], ['.pause', p.isIdle], ['.close', false]]) $(s, $('.buttons')).hidden = !!hide;
  if (p.title !== was.title || p.page !== was.page) over.lay = {};
}

// Where things are ---------------------------------------------------------------------------------------------------------------------------
let shape = .5625;
const set = all => { for (const [k, v] of Object.entries(all)) live.style.setProperty('--' + k, typeof v === 'number' ? v + 'px' : v); };
/** The picture and the panel share the room: over each other when it is tall, side by side when it is wide, and the panel has what the picture leaves. */
function arrange() {
  const w = innerWidth, h = innerHeight, tall = w / h < .92;
  live.classList.toggle('beside', !tall);
  if (tall) {
    const foot = clamp(h * .345, 226, 300); set({ foot: `calc(${foot}px + var(--b))`, hills: clamp(h * .105, 62, 92), number: clamp(foot * .255, 56, 78), round: clamp(foot * .33, 78, 98) }); live.classList.remove('roomy', 'low-wide');
  } else {
    const least = h < 480 ? 236 : 320, side = clamp(w - h * shape * 1.02, least, w * (shape > 1 ? .4 : .62)), roomy = side > 380 && h > 620;
    set({ panel: side, hills: clamp(h * .17, 66, 170), number: h < 480 ? 62 : Math.min(side * .27, h * .2, 280), round: h < 480 ? 78 : clamp(side * .25, 88, 210) }); live.classList.toggle('roomy', roomy); live.classList.toggle('low-wide', h < 480);
  }
  const s = getComputedStyle(panel), at = $('.hills', live).getBoundingClientRect(); trek.edges = { right: tall ? parseFloat(s.paddingRight) - 18 : 0, left: tall ? parseFloat(s.paddingLeft) - 18 : 0, bottom: at.height - parseFloat(live.style.getPropertyValue('--hills')) };
  fit(); const now = [w, h].join(); if (wished !== now) { wished = now; wish(); }
}
/** The words are as large as their place lets them be: they are read from where somebody stands to be filmed. */
function fit() {
  if (body.dataset.page !== 'live') return;
  const said = $('.said', live), words = $('.words', live), box = panel.getBoundingClientRect(), side = live.classList.contains('beside'), low = live.classList.contains('low-wide'), most = live.classList.contains('roomy') ? box.height * .36 : $('.head', live).clientHeight;
  let size = side ? low ? 34 : clamp(box.width * .12, 30, 76) : clamp(innerWidth * .104, 28, 44);
  for (; size > 17; size -= size > 40 ? 2 : 1) { words.style.setProperty('--loud', size + 'px'); if (said.offsetHeight <= most && words.scrollWidth <= words.clientWidth + 1) break; }
}
/** Word after word comes up from below, each of them whole, and what was there is gone at once: the app's own way (`WordsIn`, App/Design/Steady.swift). With less motion they only fade. */
function says(words, note) {
  const all = words.split(' ').filter(Boolean).map(w => Object.assign(document.createElement('span'), { textContent: w })), under = $('.note', live), calm = still.matches;
  under.textContent = note;
  $('.words', live).replaceChildren(...all.flatMap((e, n) => n ? [' ', e] : [e])); fit();
  [...all, under].forEach((e, n) => e.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(16px)', filter: 'blur(5px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: calm ? 150 : 240, delay: calm ? 0 : n * Math.min(40, 180 / all.length), easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
}
addEventListener('resize', arrange); document.fonts?.ready.then(() => { arrange(); wake(); });

// Drawn on one clock -------------------------------------------------------------------------------------------------------------------------
const scenes = new Set(), views = new IntersectionObserver(all => { for (const e of all) { const s = e.target.scene; if (s) { s.on = e.isIntersecting; if (s.on) { s.fresh = true; wake(); } } } }, { rootMargin: '60px' });
/** `draw(g, w, h, now, step)`: false means it has nothing that moves, and 'now' that the next one can't wait for `every`. */
function scene(canvas, draw, { every = 0 } = {}) {
  const s = { canvas, g: canvas.getContext('2d'), draw, every, last: 0, on: false, fresh: true, w: 0, h: 0 }; canvas.scene = s; scenes.add(s);
  new ResizeObserver(() => { s.fresh = true; wake(); }).observe(canvas); views.observe(canvas); return s;
}
let runs = false, last = 0;
function wake() { if (!runs) { runs = true; last = performance.now(); requestAnimationFrame(tick); } }
function tick(t) {
  const step = Math.min((t - last) / 1000, .1); last = t; let any = false;
  for (const s of scenes) {
    if (!s.canvas.isConnected) { scenes.delete(s); views.unobserve(s.canvas); continue; }
    if (!s.on) continue;
    if (s.every && t - s.last < s.every && !s.fresh && !s.busy) { any = true; continue; }
    if (s.fresh) { const w = s.canvas.clientWidth, h = s.canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * d), H = Math.round(h * d); if (s.canvas.width !== W || s.canvas.height !== H) { s.canvas.width = W; s.canvas.height = H; } Object.assign(s, { w, h, d }); }
    if (!s.w || !s.h) continue;
    s.g.setTransform(s.d, 0, 0, s.d, 0, 0);
    const more = s.draw(s.g, s.w, s.h, t / 1000, s.every ? (t - s.last) / 1000 : step); s.busy = more === 'now'; if (more !== false) any = true;
    s.last = t; s.fresh = false;
  }
  if (any) requestAnimationFrame(tick); else runs = false;
}

/** The figure of an exercise. It is asked for when it is first seen, and the app makes it then. */
const need = id => { if (id && !clips.has(id) && (line || pretends)) { clips.set(id, null); ask('clip', { id }); } return id ? clips.get(id) : null; };
/** It does the exercise, over and over. `turn` is by how much somebody has turned it. When it is the same one done another way by now (they sat down, or it is the other arm), the figure goes over to that in
 * one movement, and what it shows goes on all the while: `LikeFigure` in the app. */
function acts(canvas, which, { yellow = false, every = 0, offset = 0, holds = false, turn = () => 0 } = {}) {
  let on = null, was = null, size = '', lay = {}; const own = id => id?.split('~')[0], sits = c => c.parts[0].stool.length + c.parts[0].table.length;
  return scene(canvas, (g, w, h, now) => {
    const look = clip => { const up = clip.parts[0].fades; return eye(clip, { x: w * .1, y: h * (up ? .13 : .07), w: w * .8, h: h * (up ? .87 : .86) }, { around: clip.around ?? -30, above: clip.above ?? 3, foot: true }); };
    const id = which(), next = need(id), isSame = on && own(on.clip.id) === own(id); g.clearRect(0, 0, w, h);
    // Until the next one has come, the one before it goes on.
    if (!next && !isSame) { on = was = null; return line || pretends ? true : false; }
    if (next && next !== on?.clip) {
      was = isSame && !still.matches ? { ...on, since: now, over: sits(on.clip) === sits(next) ? .7 : 1.1 } : null; if (isSame && still.matches) canvas.animate([{ opacity: 0 }, { opacity: 1 }], 350);
      on = { clip: next, e: look(next) }; lay = {};
    }
    if (size !== w + '|' + h) { size = w + '|' + h; on.e = look(on.clip); if (was) was.e = look(was.clip); lay = {}; }
    const gone = was ? (now - was.since) / was.over : 1; if (gone >= 1) was = null;
    const time = still.matches ? on.clip.parts[0].steps[0]?.[1] ?? 0 : now + offset, a = turn() * Math.PI / 180, turned = e => ({ ...e, ca: e.ca * Math.cos(a) - e.sa * Math.sin(a), sa: e.sa * Math.cos(a) + e.ca * Math.sin(a) });
    const [p, t] = holds ? [on.clip.parts[0], 0] : moment(on.clip, time), [q, u] = was ? holds ? [was.clip.parts[0], 0] : moment(was.clip, time) : [], ink = yellow ? onYellow(YELLOW) : onStage;
    const { J } = figure(g, p, t, turned(on.e), ink, yellow ? YELLOW : INK, { from: was && { p: q, t: u, e: turned(was.e), x: ease(gone) } });
    if (yellow && p.bed) miceIn(g, J, p, awake(p, t), lay);
    return was ? 'now' : !(holds || (still.matches && !turn()));
  }, { every });
}

// He wakes letter by letter
let sleeps = 0;
scene($('.sleeper'), (g, w, h, now, step) => {
  const n = asCode($('#code').value).length / 8, to = body.dataset.page === 'join' ? n : 1; sleeps = still.matches ? to : mix(sleeps, to, 1 - Math.exp(-step * 7));
  const breath = still.matches ? 0 : Math.max(0, Math.sin(now * 1.5)) * .1 * (1 - sleeps); lies(g, w, h, sleeps, breath); return !still.matches;
});
function lies(g, w, h, wake, breath, ink) {
  const up = upOf(wake), k = Math.min(w / 300, h / 236), turn = -Math.PI / 2 * (1 - up);
  g.clearRect(0, 0, w, h); g.save(); g.translate(w / 2 + (6 - 36 * up) * k, h - 3); g.scale(k, k * (1 + breath * .5 * (1 - up))); g.translate(0, -groundOf(wake, wake, turn)); g.rotate(turn); mouse(g, wake, wake, ink); g.restore();
}
const runsRound = (canvas, ink) => scene(canvas, (g, w, h, now) => { g.clearRect(0, 0, w, h); ring(g, w / 2, h / 2, Math.min(w, h) * .33, still.matches ? .6 : (now * .32) % 1, ink); return !still.matches; });
runsRound($('.runner'), INK); runsRound($('.away canvas'), YELLOW);
const woke = { at: 0 };
scene($('.awake'), (g, w, h) => { const t = clamp((performance.now() - woke.at) / 600), up = still.matches ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; lies(g, w, h, clamp(up, 0, 1.06), 0, {}); return t < 1; });

// The figure before it can be taken hold of, and goes back by itself
{ let turn = 0, held = null; const c = $('.acts canvas');
  acts(c, () => page.clip, { turn: () => { if (!held && turn) turn = Math.abs(turn) < .3 ? 0 : turn * .95; return turn; } });
  c.addEventListener('pointerdown', e => { held = { x: e.clientX, turn }; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (held) turn = held.turn + (e.clientX - held.x) * .45; }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => held = null); }
acts($('.starts canvas'), () => page.clip, { holds: true, every: 200 }); acts($('.breather canvas'), () => page.clip); acts($('.panel .figure'), () => page.clip, { yellow: true });
/** The mouse on his way: where the app says he is, a little after it. Another number is another land. */
const trek = { n: null, at: 0, up: 0, wake: 0, to: null, edges: {} };
scene($('.hills', live), (g, w, h, now, step) => {
  g.clearRect(0, 0, w, h); const to = trek.to; if (!to) return; const near = (a, b, k) => still.matches || Math.abs(a - b) < .002 ? b : mix(a, b, 1 - Math.exp(-step * k));
  if (trek.n !== to.parts.length) Object.assign(trek, { n: to.parts.length, at: to.at, up: trek.wake });
  trek.at = near(trek.at, to.at, 7); trek.up = near(trek.up, trek.wake, 6); hills(g, w, h, to.parts, trek.at, trek.up, trek.edges);
});

/** What the camera sees, with everything that is drawn on the person. */
let sharp = null, dims = 0;
scene($('.picture'), (g, w, h, now, step) => {
  g.fillStyle = INK; g.fillRect(0, 0, w, h); const s = role === 'eye' ? own() : pictures.now, f = s.f, a = s.image && s.w ? s.w / s.h : f?.aspect;
  if (!a) return;
  if (Math.abs(a - shape) > .02) { shape = a; arrange(); }
  const r = covering(w, h, a), mirrored = role === 'eye' ? camera.isFront : !!page.isMirrored;
  // While none comes, the last one gives way to the lines alone.
  dims = clamp(dims + step * (s.isLate ? 2 : -4)); if (s.image) {
    g.save(); if (mirrored) { g.translate(w, 0); g.scale(-1, 1); } g.globalAlpha = 1 - dims * .82; try { g.drawImage(s.image, mirrored ? w - r.x - r.w : r.x, r.y, r.w, r.h); } catch { /* it is closed */ } g.restore();
  }
  if (f && page.page === 'doing' && page.paused === undefined) over.draw(g, { f, m: s.m, p: { ...page, isMirrored: mirrored }, r, w, h, top: Math.min(116, h * .22), dt: step });
});
const camera = new Camera({ video: $('.own'), sends: (k, m) => { numbers.bytes += m.body?.length ?? 0; tell(k, m); }, waiting: () => line?.waiting('pictures') ?? 0, tells: (how, why) => { if (role === 'eye' && (how === 'refused' || how === 'failed')) { role = 'screen'; ask('eye', { on: false }); $('.with').textContent = 'This browser may not use the camera. Allow it in its settings.'; $('.live').classList.remove('eye'); show(page); } } });
const own = () => { const { f, m } = pictures.now, v = camera.video, c = camera.stream && f ? camera.of(f.time) : null; return c ? { image: c, w: c.width, h: c.height, f, m } : { image: camera.stream ? v : null, w: v.videoWidth, h: v.videoHeight, f, m }; };

// Awake for as long as somebody exercises
let lock = null;
async function hold() { try { lock ??= await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => lock = null, { once: true }); } catch { lock = null; } }
function free() { lock?.release().catch(() => {}); lock = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && body.dataset.page === 'live') hold(); wake(); });

// What is pressed ----------------------------------------------------------------------------------------------------------------------------
for (const [s, n] of [['.wide', 'wide'], ['.flip', 'flip'], ['.sound', 'quiet'], ['.pause', 'pause'], ['.close', 'x']]) for (const b of $$(`button${s}`)) b.innerHTML = icon(n);
const code = $('#code'), typed = () => { const c = asCode(code.value); code.value = c.length > 4 ? spoken(c) : c; $('.ask .press').disabled = !isCode(c); wake(); return c; };
code.addEventListener('input', () => { const c = typed(); $('.why').textContent = ''; if (isCode(c)) connect(c); });
$('.ask form').addEventListener('submit', e => { e.preventDefault(); const c = typed(); if (isCode(c)) connect(c); });
$('.finding .stop').onclick = leave; $('.away .new').onclick = leave; $('.leave').onclick = leave;
$('.before .start').onclick = () => { order('start'); if (matchMedia('(pointer: coarse)').matches && document.fullscreenEnabled) { body.dataset.full = '1'; document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } };
$('.before .close').onclick = () => { buzz(); ask('close'); }; $('.after .done').onclick = () => { buzz(); ask('close'); };
const paused = () => page.paused !== undefined, pause = () => { if (body.dataset.page === 'live' && !page.isIdle && page.page === 'doing') order(paused() ? 'resume' : 'pause'); };
$('.buttons .pause').onclick = pause; $('.buttons .wide').onclick = () => order('widen'); $('.buttons .flip').onclick = () => { if (role === 'eye') { buzz(); camera.flip(); } else order('flip'); };
$('.buttons .close').onclick = () => { if (role === 'eye' && page.page !== 'doing') { buzz(); ask('eye', { on: false }); be('screen'); } else if (page.page === 'doing' && !paused()) order('pause'); else ask('close'); };
$('.buttons .sound').onclick = async e => { const on = !sound.isOn, b = e.currentTarget; buzz(); if (on) { if (!await sound.start()) return; } else sound.stop(); b.innerHTML = icon(on ? 'sound' : 'quiet'); b.setAttribute('aria-pressed', on); ask('sound', { on }); };
$('.waits .on').onclick = () => order('resume'); $('.waits .turn').onclick = () => order('flip'); $('.waits .end').onclick = () => order('end');
$('.live .now').onclick = e => order(e.currentTarget.dataset.order); $('.breather .go').onclick = () => order('skipBreather'); panel.onclick = pause; $('.picture').onclick = pause;
$('.be-eye').hidden = !hasCamera(); $('.be-eye').onclick = async () => { buzz(); role = 'eye'; if (await camera.start()) return; live.classList.add('eye'); pictures.clear(); ask('eye', { on: true }); show(page); };
addEventListener('keydown', e => {
  if (e.target.closest?.('input')) return;
  if (e.key === 'n' && !e.metaKey && !e.ctrlKey) $('.numbers').hidden = !$('.numbers').hidden;
  if (body.dataset.page !== 'live' || e.target.closest?.('button')) return;
  if (e.key === ' ' || e.key === 'Escape') { e.preventDefault(); pause(); } else if (e.key === 'Enter' && !$('.live .now').hidden) $('.live .now').click();
});
addEventListener('pagehide', () => { if (line) line.close('the page is gone'); });
$('.numbers').hidden = !asks.has('numbers');
/** How the line is, once a second: what comes, or, while this is the camera, what goes and when it is back with its joints. */
setInterval(() => {
  if ($('.numbers').hidden) return;
  const t = performance.now(), s = (t - numbers.at) / 1000, isEye = role === 'eye', count = isEye ? camera.sent : pictures.count, a = (n, d = 0) => (n / s).toFixed(d), { w = 0, h = 0 } = isEye ? { w: camera.kept.at(-1)?.c.width, h: camera.kept.at(-1)?.c.height } : pictures;
  const late = !isEye ? `picture ${pictures.last && pictures.time ? Math.round((pictures.last.time - pictures.time) * 1000) : 0} ms after its joints` : camera.holds ? `each shown ${Math.round(camera.late * 1000)} ms after it was taken, with its joints` : 'the joints come too late for their picture';
  $('.numbers').textContent = [`${a(Math.max(count - numbers.n, 0))} pictures, ${a(numbers.joints)} joints a second`, `${w} x ${h}, ${a(numbers.bytes * 8 / 1e6, 2)} Mbit/s`, `there and back ${numbers.trip?.toFixed(0) ?? '?'} ms, ${late}`,
    ...(sound.isOn && sound.is ? [`sound: ${a(sound.came - (numbers.heard ?? 0))} pieces a second, ${Math.round(sound.is.ahead * 1000)} ms ahead, ${sound.is.gaps} gaps`] : [])].join('\n');
  Object.assign(numbers, { at: t, n: count, bytes: 0, joints: 0, heard: sound.came });
}, 1000);

// To begin -----------------------------------------------------------------------------------------------------------------------------------
const pretends = asks.has('pretend');
typed(); arrange();
if (pretends) import('./pretend.js').then(({ Pretend, pair }) => { const [a, b] = pair(); new Pretend(b); begin(a); show(page); });
else {
  // The square's address has the code behind its #, which never leaves this device.
  const given = asCode(decodeURIComponent(location.hash.slice(1))); if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  if (isCode(given)) { code.value = spoken(given); connect(given); } else if (kept.again) { go('finding'); back(); } else if (matchMedia('(pointer: fine)').matches) code.focus();
}
addEventListener('hashchange', () => { const given = asCode(decodeURIComponent(location.hash.slice(1))); history.replaceState(null, '', location.pathname + location.search); if (isCode(given)) { if (line) { const l = line; line = null; l.close('another code'); } connect(given); } });
