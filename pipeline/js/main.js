import { readTheme, still, fit, box, cursor, theme, LOGO, PX } from './draw.js';
import { createStage } from './stage.js';
import { createInside } from './cell.js';
import { initClone } from './clone.js';
import { initTasks } from './tasks.js';
import { initMerge } from './merge.js';
import { initBuild } from './build.js';
import { initTime } from './time.js';
import { initTake } from './take.js';
import { initEnd } from './end.js';

const $ = q => document.querySelector(q);
readTheme();
await Promise.race([Promise.all(['600 20px Handjet', '700 20px Handjet', '500 13px "Space Grotesk"', '500 13px "JetBrains Mono"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]);

const stage = createStage($('#stage'), { onCell: i => inside.open(i), onNode });
const inside = createInside($('#inside'), stage);
const hero = $('.hero'), light = () => hero.classList.add('lit');
if (still.matches) { stage.settle(); light(); } else stage.open(light); // the click in the opening is what fills in the title
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => requestAnimationFrame(() => { readTheme(); stage.repaint(); mark(); }));

// ---- The bar: the logo and one link. It slims down and steps aside while you read on ----
const bar = $('.bar'), logo = bar.querySelector('canvas');
function mark() { const k = 30 / 116, g = fit(logo, 28, 30); g.clearRect(0, 0, 28, 30); for (const p of LOGO) box(g, (p.x - 40) * k, (p.y - 45) * k, 22 * k, 22 * k, 4 * k, PX[p.c]); cursor(g, 69.6 * k, 55.8 * k, 60 * k, { rim: bar.classList.contains('slim') ? theme.ink : theme.ground }); }
let seenY = scrollY, quiet = 0; mark(); // quiet: until when a scroll is the page's own doing
function follow() {
  const y = Math.max(0, scrollY), on = bar.classList.contains('slim');
  if (!on && y > 130) { bar.classList.add('slim'); mark(); requestAnimationFrame(() => bar.classList.add('ease')); } else if (on && y <= 60) { bar.classList.remove('slim', 'ease', 'show'); mark(); }
  if (Math.abs(y - seenY) > 6) { bar.classList.toggle('show', y > 130 && y < seenY && performance.now() > quiet); seenY = y; }
}
addEventListener('scroll', follow, { passive: true }); follow();

// ---- The stage's controls ----
const play = $('#play'), fast = $('#fast'), tester = $('#tester'), rail = $('#moments'), cards = [...rail.children];
play.addEventListener('click', () => { stage.paused = !stage.paused; });
fast.addEventListener('click', () => { stage.speed = stage.speed > 1 ? 1 : 2.5; });
tester.addEventListener('click', () => { stage.manual = !stage.manual; });
stage.onChange(() => { play.textContent = stage.paused ? 'Play' : 'Pause'; fast.setAttribute('aria-pressed', String(stage.speed > 1)); tester.setAttribute('aria-pressed', String(stage.manual)); });
let off = 0;
const soft = () => (still.matches ? 'auto' : 'smooth');
function moment(id, along) {
  stage.play(id); cards.forEach(b => b.setAttribute('aria-pressed', String(b.value === id)));
  clearTimeout(off); off = setTimeout(() => cards.forEach(b => b.setAttribute('aria-pressed', 'false')), 7500);
  if (along) { const b = cards.find(c => c.value === id); rail.scrollTo({ left: b.offsetLeft - 16, behavior: soft() }); }
  // show the card and what it lights up at the same time; if both don't fit, what lights up wins
  const down = rail.getBoundingClientRect().bottom - innerHeight + 14, top = stage.canvas.getBoundingClientRect().top + stage.top(id) - 14, by = Math.min(down, top);
  if (Math.abs(by) > 8) { quiet = performance.now() + 1200; scrollBy({ top: by, behavior: soft() }); }
}
cards.forEach(b => b.addEventListener('click', () => moment(b.value)));
function onNode(n) { moment({ chat: 'full', build: 'ahead', phone: 'pass', ledger: 'find', main: 'rest' }[n], true); }

// ---- Going inside from the page: use whichever cell is busy ----
$('#goin').addEventListener('click', () => {
  const s = stage.sim.s, i = s.cells.findIndex(c => c != null && s.tasks[c].st !== 'hop' && s.tasks[c].st !== 'landing');
  if (i < 0) stage.play('ahead'); const b = $('#goin').getBoundingClientRect(); setTimeout(() => inside.open(Math.max(0, i), { x: b.left, y: b.top, w: b.width, h: b.height }), i < 0 ? 500 : 0);
});
const cw = $('.cw'); new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); setTimeout(() => cw.classList.add('on'), 700); } }, { threshold: .9 }).observe(cw);
cw.addEventListener('click', () => { cw.classList.remove('on'); setTimeout(() => cw.classList.add('on'), 750); });

initClone($('#clone')); initTasks($('#tasks')); initMerge($('#merge')); initBuild($('#builds')); initTime($('#time')); initTake($('#take')); initEnd($('.home10'));
