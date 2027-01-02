#!/usr/bin/env node
// Makes the site: node make/site.mjs [OUT]. Every app is a folder in apps/ with one app.json; nothing else has to change for a new one.
import { glidekeys } from './glidekeys.mjs';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..'), out = path.resolve(process.argv[2] || root + '/out');
const read = f => fs.readFileSync(path.join(root, f), 'utf8'), has = f => fs.existsSync(path.join(root, f));
const put = (f, s) => { f = path.join(out, f); fs.mkdirSync(path.dirname(f), { recursive: true }); if (!fs.existsSync(f) || Buffer.compare(fs.readFileSync(f), Buffer.from(s))) fs.writeFileSync(f, s); };
const copy = (a, b) => fs.cpSync(path.join(root, a), path.join(out, b), { recursive: true });
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const bad = m => { console.error('✗ ' + m); process.exit(1); };

const apps = fs.readdirSync(root + '/apps').filter(n => has(`apps/${n}/app.json`)).map(id => {
  try { return { id, ...JSON.parse(read(`apps/${id}/app.json`)) }; } catch (e) { bad(`apps/${id}/app.json: ${e.message}`); }
}).sort((a, b) => a.order - b.order);
const at = a => `/${a.address || a.id}${has(`apps/${a.id}/website`) ? '/journey' : ''}`; // an app with a website of its own here has that at /<id>, and its page of the journey one step in; one renamed since has its page at `address`, its pictures and days stay under <id>
const size = f => { // width and height of a webp, so that nothing jumps while it loads
  const b = fs.readFileSync(path.join(root, f)), k = b.toString('latin1', 12, 16);
  if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (k === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, (n >> 14 & 0x3fff) + 1]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
};
const pic = (id, src, alt = '', more = '') => { const f = `apps/${id}/art/${src}.webp`; if (!has(f)) bad(`${id}: no picture art/${src}.webp`); const [w, h] = size(f); return `<img src="/${id}/${src}.webp" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async"${more}>`; };

/* ---- shared pieces ---- */
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * k + parseInt(b.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, 0)).join('');
const HUES = [...apps.map(a => [a.id, a.hue, a.deep]), ['purple', '#C084FC', '#2C1554'], ['teal', '#2DD4BF', '#0A3436'], ['gold', '#FBBF24', '#362709']].map(([n, h, d]) => {
  const c = `.hue.c-${n}`, dark = `--app: ${h}; --ground: ${d}; --ink: #F3EEFF; --soft: ${mix(h, '#F3EEFF', .45)}; --line: ${mix(h, d, .45)}; --panel: #1A0D30; --head: ${h};`;
  return `.c-${n} { --app: ${h}; }\n${c} { --ground: ${h}; --ink: #1F1235; --soft: ${mix(h, '#1F1235', .34)}; --line: ${mix(h, '#1F1235', .72)}; --panel: #ffffff; }\n@night { ${c} { ${dark} } }`;
}).join('\n');
const css = read('src/site.css').replace(/^HUES$/m, () => HUES).replace(/@night \{([^]*?\} )\}\n/g, (_, b) => {
  const dark = b.replace(/(^|\} ?)\s*([^{}]+)\{/g, (_, a, s) => `${a} ${s.trim() === ':root' ? ':root.dark' : s.split(',').map(x => '.dark ' + x.trim()).join(', ')} {`);
  return `@media (prefers-color-scheme: dark) {${b}}\n${dark}\n`;
}).replace(':root.dark { --ground: #170C2B;', ':root.dark { color-scheme: dark; --ground: #170C2B;');
const tag = createHash('sha1').update(css + fs.readdirSync(root + '/src/js').map(f => read('src/js/' + f)).join('')).digest('hex').slice(0, 8);
export const crew = (c, awake = true) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><style>.e{animation:b 4.7s infinite;transform-origin:0 12.5px}@keyframes b{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}</style><rect width="28" height="28" rx="6" fill="${c}"/>${awake ? '<path class="e" fill="#1F1235" d="M8 8h4v9H8zM16 8h4v9h-4z"/>' : '<path fill="#1F1235" d="M6 13h6v3H6zM16 13h6v3h-6z"/>'}</svg>`);
const pips = n => `<div class="pips" role="img" aria-label="${['', 'an idea', 'being built', 'in testing', 'released'][n]}, step ${n} of 4">${[1, 2, 3, 4].map(i => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</div>`;
const page = ({ title, words, url, body, script = '', icon = '' }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(words)}">
<link rel="canonical" href="https://pxlshpr.app${url}">
<meta property="og:type" content="website"><meta property="og:url" content="https://pxlshpr.app${url}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(words)}">
<meta property="og:image" content="https://pxlshpr.app${icon || '/og.png'}">
<meta name="theme-color" content="#F3EFFC" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#170C2B" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/ship/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/ship/tile-180.png">
<link rel="preload" href="/fonts/handjet.woff2" as="font" type="font/woff2" crossorigin>
<meta name="record" content="https://raw.githubusercontent.com/pxlshpr/pxlshpr-website/live/">
<link rel="stylesheet" href="/site.css?${tag}">
<script>if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.className = 'js';</script>
${script}
</head>
<body>
${body}
</body>
</html>
`;
const mod = f => `<script type="module" src="/js/${f}?${tag}"></script>`;
const bar = (to, words, pale) => `<header class="bar${pale ? ' pale' : ''}"><a class="home" href="/" aria-label="pxlshpr, home"><img src="/ship/ship.svg" alt="" width="30" height="32"><span>pxlshpr</span></a><a class="to" href="${to}">${words}</a></header>`;
const end = `<footer class="end sec"><div class="tow" aria-hidden="true">${[...apps].reverse().map(a => `<img class="crate" src="${crew(a.hue)}" alt=""><i></i>`).join('')}<img class="pull" src="/ship/ship.svg" alt=""></div><p>Made by hand and by Claude, one pixel at a time.</p></footer>`;
// What the scripts need to know of the apps
const known = Object.fromEntries([...apps.map(a => [a.id, { n: a.name, c: a.hue, i: `/${a.id}/icon.webp`, u: at(a) }]), ['flick', { n: 'Flick', c: '#8FD14F', i: crew('#8FD14F'), u: '/flick' }], ['unposted', { n: 'Unposted', c: '#38BDF8', i: crew('#38BDF8'), u: '/unposted' }], ['site', { n: 'This site', c: '#8FA3FF', i: '/ship/tile-180.png', u: '/' }], ['other', { n: 'Other things', c: '#7A6A9E' }]]);
const facts = `<script type="application/json" id="apps">${JSON.stringify(known)}</script>`;

/* ---- home ---- */
const big = apps[0], tile = a => `<a class="app hue c-${a.id}" href="${at(a)}" data-app="${a.id}"><img class="icon" src="/${a.id}/icon.webp" alt="" width="58" height="58"><img class="crew" src="${crew(a.hue)}" data-asleep="${crew(a.hue, false)}" alt=""><h3>${esc(a.name)}</h3><p>${esc(a.line)}</p><div class="stand">${pips(a.stage)}<b>${esc(a.status)}</b></div></a>`;
put('index.html', page({ title: 'pxlshpr: shipping experiences, one pixel at a time', words: 'Ahmed Ragheb Khalaf designs and builds apps you enjoy using. See everything in the works, how each one began, and what is being worked on today.', url: '/', script: facts + mod('home.js'), body: `
${bar('#me', 'Who I am')}
<section class="hero">
  <div class="stage" id="stage"><img src="/face.webp" alt="Ahmed Ragheb Khalaf" width="260" height="260"><canvas aria-hidden="true"></canvas></div>
  <div class="wrap"><h1>Shipping experiences, one pixel at a time</h1>
  <p class="lead">I’m Ahmed. I design how an app feels to use, then I build it, and I don’t let go until it feels right in the hand.</p>
  <a class="now tint" id="now" href="/record" hidden><img alt=""><span></span></a></div>
</section>
<section class="sec first" id="apps-list"><div class="wrap">
  <h2>What I’m building</h2>
  <div class="apps">
  <a class="app wide hue c-${big.id}" href="${at(big)}" data-app="${big.id}"><div><img class="icon" src="/${big.id}/icon.webp" alt="" width="76" height="76"><h3>${esc(big.name)}</h3><p>${esc(big.line)}</p><div class="stand">${pips(big.stage)}<b>${esc(big.status)}</b></div></div><img class="crew" src="${crew(big.hue)}" data-asleep="${crew(big.hue, false)}" alt=""><div class="shot">${pic(big.id, big.shots[0].src, big.shots[0].alt)}</div></a>
  ${apps.slice(1).map(tile).join('\n  ')}
  ${apps.length % 2 ? '' : '<a class="app yours" href="/idea"><h3>The next one</h3><p>Maybe it’s yours. Tell me about it.</p></a>'}
  </div>
  <div class="key soft"><span><img src="${crew('#C084FC')}" alt="">worked on today</span><span><img src="${crew('#D5CAEE', false)}" alt="">having a rest</span></div>
</div></section>
<section class="sec space" id="work"><div class="wrap">
  <h2>Proof of work</h2>
  <p>A square for every day since 2020, in the colours of the apps I was on. It fills itself in while I work.</p></div>
  <div class="years" id="years" tabindex="0" aria-label="Days of work, by year"></div>
  <div class="wrap"><div class="legend" id="legend"></div><div class="slide" id="slide" hidden></div><div class="day" id="day" hidden></div>
  <div class="gos"><a class="go" href="/record">Every day, hour by hour</a></div></div>
</section>
<section class="sec"><div class="wrap">
  <h2>How I ship ten tasks at once</h2>
  <img src="/pipeline-ten.svg" alt="" width="312" height="64">
  <p>Every task gets its own Claude chat and its own copy of the project. One more chat runs the line. All I do is test.</p>
  <div class="gos"><a class="go" href="/pipeline">See it run</a></div>
</div></section>
<section class="sec hue c-teal"><div class="wrap">
  <h2>Free to use</h2>
  <p>I build these for my own apps and sites. Take them for yours.</p>
  <div class="tools"><div>
  <img class="strip" src="/unposted/strip.svg" alt="" width="440" height="104">
  <h3>Unposted</h3><p>See your post in Instagram before you post it: on every phone, and one design against another.</p>
  <code class="one">npx github:pxlshpr/Unposted ./posts</code>
  <div class="gos"><a class="go" href="/unposted">Try it</a><a class="go second tint" href="/unposted/about">How it works</a></div>
  </div><div>
  <img class="strip" src="/flick-strip.svg" alt="" width="440" height="104">
  <h3>Flick</h3><p>A web player for short videos. It starts at once, and jumps at once.</p>
  <code class="one">&lt;flick-video src="film.mp4"&gt;</code>
  <div class="gos"><a class="go" href="/flick">Try it</a><a class="go second tint" href="/flick/developers">How it works</a></div>
  </div></div>
  <div class="small"><a href="/glidekeys"><b>GlideKeys</b><span>A floating keyboard for one thumb, swiped. In my own apps first.</span></a><a href="https://github.com/pxlshpr/GlassNumPad"><b>GlassNumPad</b><span>A number pad in glass for SwiftUI, with a calculator inside.</span></a><a href="https://github.com/pxlshpr/PhotoPicker"><b>PhotoPicker</b><span>A photo and video picker for SwiftUI that is yours to shape.</span></a><a href="https://github.com/pxlshpr/Shipyard"><b>Shipyard</b><span>The charts, sliders and buttons my own apps share.</span></a></div>
</div></section>
<section class="sec hue c-gold" id="me"><div class="wrap">
  <h2>Hi, I’m Ahmed</h2>
  <p>Ahmed Ragheb Khalaf, user experience designer and engineer. I have a degree in software engineering from the University of Western Australia, and these days I make iOS apps.</p>
  <p>I care most about the part you feel: how a sheet follows your thumb, what a button does before you let go. pxlshpr is short for pixel shipper.</p>
  <div class="gos"><a class="go" href="/idea">Tell me your idea</a><a class="go second tint" href="https://instagram.com/ahmdrghb">Instagram</a><a class="go second tint" href="https://github.com/pxlshpr">GitHub</a></div>
</div></section>
${end}` }));

/* ---- an app's page ---- */
const versus = (id, p, i) => { const f = p.then[0], src = x => `/${id}/${x.src}.webp`; return `<div class="versus${p.shape ? ' ' + p.shape : ''}"><h3>${esc(p.title)}</h3>
  ${p.then.length > 1 ? `<div class="picks" role="radiogroup" aria-label="Which one to compare">${p.then.map((x, n) => `<label class="tint"><input type="radio" name="then-${i}" data-src="${src(x)}" data-when="${esc(x.when)}" data-words="${esc(x.words)}"${n ? '' : ' checked'}><span>${esc(x.tab)}</span></label>`).join('')}</div>` : ''}
  <div class="pane">${pic(id, p.now.src, p.now.when, ' draggable="false"')}${pic(id, f.src, f.when, ' class="old" draggable="false"')}<div class="pull" aria-hidden="true"><img src="${line}" alt=""><img src="/ship/ship.svg" alt="" width="45" height="48"></div></div>
  <input type="range" min="0" max="100" value="50" aria-label="${esc(p.title)}: how much of then, and how much of now">
  <div class="sides"><b class="when" aria-live="polite">${esc(f.when)}</b><b>${esc(p.now.when)}</b></div><p class="about">${esc(f.words)}</p>${p.link ? `<div class="gos"><a class="go second tint" href="${p.link.url}">${esc(p.link.words)}</a></div>` : ''}</div>`; };
const line = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 8 8" preserveAspectRatio="none"><path fill="#1F1235" d="M0 0h8v8H0z"/><path fill="#fff" d="M2 0h4v8H2z"/></svg>');
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const when = d => { const [y, m, n] = d.slice(0, 10).split('-').map(Number); return n ? `${n} ${MONTH[m - 1].slice(0, 3)} ${y}` : `${MONTH[m - 1]} ${y}`; };
const spell = n => n >= 60 ? `${Math.round(n / 30.4)} months` : `${Math.round(n / 7)} weeks`;
const on = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return .3 * r + .59 * g + .11 * b > 140 ? '#1F1235' : '#FFFFFF'; };
for (const [n, a] of apps.entries()) {
  const t = a.timeline, L = a.links || {}, b = a.brand || {}, last = t.findLastIndex(s => s.kind !== 'next');
  t.forEach((s, i) => { if (s.kind !== 'next' && !s.at) bad(`${a.id}: "${s.title}" has no date`); if (i && s.at && t[i - 1].at && s.at < t[i - 1].at) bad(`${a.id}: "${s.title}" is out of order`); });
  const stop = (s, i) => `<li class="${s.kind || 'done'}${s.big ? ' big' : ''}${i === last ? ' here' : ''}">${s.era ? `<b class="era">${esc(s.era)}</b>` : ''}<time${s.at ? ` datetime="${s.at}"` : ''}>${s.kind === 'break' ? spell((Date.parse(s.until) - Date.parse(s.at)) / 864e5) : s.at ? when(s.at) : i === last + 1 ? 'Next' : 'Later'}</time><h3>${esc(s.title)}</h3>${s.words ? `<p>${esc(s.words)}</p>` : ''}${s.pic ? pic(a.id, s.pic) : ''}</li>`;
  const act = L.store ? `<a class="go" href="${L.store}">Get it on the App Store</a>` : L.testflight && a.testing?.open ? `<a class="go" href="${L.testflight}">Try it on TestFlight</a>` : '';
  const g = a.began, NOW = { done: 'made', doing: 'being made', later: 'to come' };
  if (g) g.points.forEach(x => { if (!NOW[x.now]) bad(`${a.id}: "${x.title}" is neither done, doing nor later`); });
  let k = 0; const turn = () => k++ % 2 ? '' : ` hue c-${a.id}`;
  const nm = b.names || [], next = apps[(n + 1) % apps.length];
  put(`${at(a).slice(1)}/index.html`, page({ title: `${a.name}: ${a.line}`, words: a.about, url: at(a), icon: `/${a.id}/icon.webp`, script: facts + mod('app.js') + (b.film ? mod('flick.js') : '') + (a.versus ? mod('then.js') : ''), body: `
${bar('/#apps-list', 'All apps')}
<main data-app="${a.id}" class="c-${a.id}">
<section class="sec first head hue c-${a.id}"><div class="wrap">
  <img class="icon" src="/${a.id}/icon.webp" alt="" width="112" height="112">
  <h1>${esc(a.name)}</h1><p class="line">${esc(a.line)}</p><p>${esc(a.about)}</p>
  ${pips(a.stage)}<b>${esc(a.status)}</b>
  ${act || L.site ? `<div class="gos">${act}${L.site ? `<a class="go${act ? ' second tint' : ''}" href="${L.site}">Website</a>` : ''}</div>` : ''}
  ${a.testing?.words ? `<p class="note">${esc(a.testing.words)}</p>` : ''}
</div></section>
<section class="sec" id="story"><div class="wrap"><h2>The journey</h2></div>
  <div class="ride" tabindex="0" aria-label="Timeline of ${esc(a.name)}"><ol>${t.map(stop).join('')}</ol><div class="flyer" aria-hidden="true"><img src="/ship/ship.svg" alt=""></div></div>
</section>
${a.versus ? `<section class="sec${turn()}" id="then"><div class="wrap"><h2>Then and now</h2><p>${esc(a.versus.words)}</p><div class="pairs">${a.versus.pairs.map((p, i) => versus(a.id, p, i)).join('')}</div></div></section>` : ''}
${a.shots?.length ? `<section class="sec${turn()}"><div class="wrap"><h2>In your hand</h2></div><div class="rail shots" tabindex="0">${a.shots.map(s => pic(a.id, s.src, s.alt)).join('')}</div></section>` : ''}
${g ? `<section class="sec${turn()}" id="began"><div class="wrap"><h2>How it began</h2><p>${esc(g.words)}</p>
  <div class="began"><header><b>${when(g.at)}, ${g.at.slice(11)}</b><span class="soft" data-ago="${g.at}"></span></header>
  <ul>${g.points.map(x => `<li><i class="${x.now}" title="${NOW[x.now]}"></i><h3>${esc(x.title)}</h3><p>${esc(x.words)}</p></li>`).join('')}</ul>
  <footer>${Object.keys(NOW).filter(k => g.points.some(x => x.now === k)).map(k => `<span><i class="${k}"></i>${NOW[k]}</span>`).join('')}</footer></div></div></section>` : ''}
${nm.length || b.pictures?.length ? `<section class="sec${turn()}" id="look"><div class="wrap"><h2>${nm.some(x => x.line) ? 'Finding its name' : 'Finding its face'}</h2>${b.intro ? `<p>${esc(b.intro)}</p>` : ''}${b.said ? `<p>Said ${esc(b.said)}.</p>` : ''}</div>
  <div class="rail names" tabindex="0">${nm.map(x => x.pic ? `<div class="iconcard">${pic(a.id, x.pic)}${x.picked ? '<i class="picked">picked</i>' : ''}<b>${esc(x.name)}</b>${x.when ? `<small>${esc(x.when)}</small>` : ''}</div>` : `<div class="namecard" style="background:${x.bg};color:${x.fg}">${x.picked ? '<i class="picked">picked</i>' : ''}<b>${esc(x.name)}</b><strong>${esc(x.line || '')}</strong><span>${esc(x.words || '')}</span></div>`).join('')}</div>
  <div class="wrap">${b.film ? `<div class="film"><flick-video src="/${a.id}/film/"></flick-video><p>${esc(b.filmWords || 'How it moves')}</p></div>` : ''}
  ${b.colours?.length ? `<div class="colours">${b.colours.map(c => `<button type="button" style="background:${c};color:${on(c)}" data-copy="${c}">${c}</button>`).join('')}</div>` : ''}</div>
  ${b.pictures?.length ? `<div class="rail papers" tabindex="0">${b.pictures.map(p => { const [w, h] = size(`apps/${a.id}/art/${p.src}.webp`); return `<button type="button"${w > h ? ' class="flat"' : ''} data-big="/${a.id}/${p.src}.webp">${pic(a.id, p.src, p.words)}<span>${esc(p.words)}</span></button>`; }).join('')}</div>` : ''}
</section>` : ''}
<section class="sec space" id="work"><div class="wrap"><h2>Days on ${esc(a.name)}</h2><p id="tally"></p></div><div class="years" id="years" tabindex="0" aria-label="Days of work, by year"></div>
  <div class="wrap"><div class="day" id="day" hidden></div></div></section>
</main>
<section class="sec hue c-${next.id}"><div class="wrap"><a class="nextapp" href="${at(next)}"><img src="/${next.id}/icon.webp" alt="" width="76" height="76"><div><span>Next</span><b>${esc(next.name)}</b></div></a></div></section>
${end}
<dialog aria-label="Picture"><button type="button" aria-label="Close"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="3"><path d="M2 2l14 14M16 2L2 16"/></svg></button><img alt=""></dialog>` }));
  if (has(`apps/${a.id}/art`)) fs.cpSync(`${root}/apps/${a.id}/art`, `${out}/${a.id}`, { recursive: true }); copy(`apps/${a.id}/icon.webp`, `${a.id}/icon.webp`); if (has(`apps/${a.id}/website`)) copy(`apps/${a.id}/website`, a.id); if (has(`apps/${a.id}/film`)) copy(`apps/${a.id}/film`, `${a.id}/film`);
}

/* ---- the record ---- */
put('record/index.html', page({ title: 'Proof of work', words: 'Every day of work since 2020: which app, from when to when, and what got done.', url: '/record', script: facts + mod('record.js'), body: `
${bar('/#apps-list', 'All apps', true)}
<section class="sec first space" style="padding-top:92px"><div class="wrap"><h1>Proof of work</h1>
  <p class="lead">A square for every day, in the colours of the apps I was on. The brighter the square, the longer the day. Tap one to see what I did that day.</p></div>
  <div class="years" id="years" tabindex="0" aria-label="Days of work, by year"></div>
  <div class="wrap"><div class="legend" id="legend"></div><div class="slide" id="slide" hidden></div><div class="day" id="day" hidden></div><p class="soft" id="fresh" style="margin-top:14px;font-size:15px"></p></div>
</section>
<section class="sec" id="stories" hidden><div class="wrap"><h2>Month by month</h2><p>What each month was about, told from its days. Tap a title to see them.</p></div></section>
<section class="sec hue c-teal"><div class="wrap"><h2>In numbers</h2><div class="tally" id="tally"></div></div></section>
<section class="sec hue c-gold"><div class="wrap"><h2>How it keeps itself</h2>
  <p>A small script looks every five minutes at when code was saved and when my chats with Claude were running. It writes down three things: which app, from when to when, and what kind of work.</p>
  <p>Each night, Claude reads what was saved that day and writes one line for each app. It went back over every day since 2020 once, too. Today has only the kind of work until then. When a month is over, it turns the month’s lines into a short story.</p>
  <p>A bar is work going on, by me or by the chats I run. A dark dot in it is a moment I said something. Days before November 2026 only know when code was saved, so they have no dots.</p>
  <p>Anything that isn’t on this site shows up as “other things”, and stays there.</p></div></section>
${end}` }));

/* ---- your idea ---- */
const pick = (name, list, many) => `<div class="picks">${list.map(x => `<label class="tint"><input type="${many ? 'checkbox' : 'radio'}" name="${name}" value="${x}"><span>${x}</span></label>`).join('')}</div>`;
const inks = ['#C084FC', '#F472B6', '#FF7A6B', '#FB923C', '#FBBF24', '#8FD14F', '#2DD4BF', '#7DB2FF'];
put('idea/index.html', page({ title: 'Your idea', words: 'Got an app in mind? Tell me about it. A sentence is enough.', url: '/idea', script: facts + mod('idea.js'), body: `
${bar('/#apps-list', 'All apps', true)}
<main class="idea">
<section class="sec first space" style="padding-top:92px"><div class="wrap"><h1>What’s your idea?</h1>
  <p class="lead">Tell me about an app you wish existed. A sentence is enough. I read every one myself.</p></div>
  <div class="pad" aria-hidden="true"><div class="cargo"><img class="tug" src="/ship/ship.svg" alt=""><i></i><img class="box" src="${crew('#C084FC', false)}" alt=""></div></div>
</section>
<section class="sec"><div class="wrap"><form novalidate>
  <label class="field"><b>The idea</b><textarea name="idea" rows="5" maxlength="4000" required placeholder="An app that…"></textarea></label>
  <fieldset><legend>Where would it live?</legend>${pick('where', ['iPhone', 'iPad', 'Apple Watch', 'Mac', 'The web', 'Not sure yet'], true)}</fieldset>
  <fieldset><legend>How far is it?</legend>${pick('far', ['Just a thought', 'Notes or sketches', 'It exists already'])}</fieldset>
  <fieldset><legend>Give it a colour</legend><div class="inks">${inks.map((c, i) => `<label><input type="radio" name="hue" value="${c}"${i ? '' : ' checked'} aria-label="Colour ${i + 1}"><img src="${crew(c)}" alt=""></label>`).join('')}</div></fieldset>
  <label class="field"><b>Your name</b><input name="name" maxlength="80" autocomplete="name"></label>
  <label class="field"><b>How can I reach you?</b><input name="reach" maxlength="120" required autocapitalize="off" placeholder="Email, Instagram or WhatsApp"></label>
  <label class="trap" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
  <p class="oops" role="alert" hidden></p>
  <button class="go" type="submit">Send it up</button>
  <p class="soft">It goes to me and nobody else, so I can answer you. Ask me to delete it and I will.</p>
</form>
<div class="sent" tabindex="-1" hidden><h2>It’s on its way</h2><p class="lead"></p><blockquote></blockquote><div class="gos"><a class="go" href="/">See what I’m building</a><button class="go second tint" type="button">Tell me another</button></div></div>
</div></section></main>
${end}` }));

/* ---- my floating keyboard ---- */
put('glidekeys/index.html', page({ title: 'GlideKeys: a floating keyboard you swipe', words: 'A small keyboard that floats over an iPhone app. Put it where your thumb is, and swipe your words.', url: '/glidekeys', body: bar('/', 'All my work', true) + glidekeys + end }));

/* ---- everything else as it is ---- */
put('site.css', css); copy('src/js', 'js'); copy('src/fonts', 'fonts'); copy('src/ship', 'ship'); copy('src/face.webp', 'face.webp'); copy('src/og.png', 'og.png');
for (const f of ['api', 'package.json', 'pipeline', 'flick', 'unposted', 'glidekeys', 'cctv', 'lazeez-wa', 'chunes-benchmarks', 'chunes-benchmarks2', 'nutrikit-benchmarks', 'pipeline-ten.svg', 'pipeline-ten-light.svg', 'flick-strip.svg', 'robots.txt', 'vercel.json']) if (has(f)) copy(f, f);
if (has('unposted')) { // GSAP moves Unposted's pages. It is free to use but not mine to hand on, so it isn't in this repo: npm gives it, once, into a cache
  const v = '3.15.1', kept = path.join(os.homedir(), '.cache/pxlshpr-site', `gsap-${v}.js`), t = kept.replace('.js', '');
  if (!fs.existsSync(kept)) { fs.mkdirSync(t, { recursive: true }); execFileSync('npm', ['pack', `gsap@${v}`, '--silent', '--pack-destination', t], { stdio: ['ignore', 'ignore', 'inherit'] }); execFileSync('tar', ['-xzf', `${t}/gsap-${v}.tgz`, '-C', t]); fs.renameSync(t + '/package/dist/gsap.min.js', kept); fs.rmSync(t, { recursive: true }); }
  fs.copyFileSync(kept, out + '/unposted/gsap.js');
}
console.log(`✓ ${apps.length} apps → ${path.relative(process.cwd(), out)}`);
