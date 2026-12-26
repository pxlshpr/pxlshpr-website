// The task board: one card, moved by three commands, in whatever you keep tasks in.
import { PX, INK, clamp, lerp, ease, part, box, critter, blinkAt, text, tick } from './draw.js';
import { scene, choose, still } from './scene.js';

const COLS = ['To do', 'Doing', 'Testing', 'Done'], cx = i => 49 + i * 86.7;
export const MANAGERS = {
  github: { card: '#42', rows: [['Read', 'gh issue view 42 --json title,body,comments'], ['Move', 'gh issue edit 42 --add-label doing'], ['Close', 'gh issue close 42 --reason completed']], note: 'The default. It only needs the gh command, signed in.' },
  linear: { card: 'APP-42', rows: [['Add', 'claude mcp add --transport http linear-server https://mcp.linear.app/mcp'], ['Read', '“Get issue APP-42”'], ['Move', '“Set APP-42 to In Progress”'], ['Close', '“Set APP-42 to Done”']], note: 'Linear’s own server. Add it once, type /mcp to sign in, and plain words do the rest.' },
  jira: { card: 'APP-42', rows: [['Add', 'claude mcp add --transport http atlassian https://mcp.atlassian.com/v2/mcp'], ['Read', 'getJiraIssue'], ['Move', 'transitionJiraIssue'], ['Close', 'transitionJiraIssue, to Done']], note: 'Atlassian’s own server. Add it once and type /mcp to sign in.' },
  notion: { card: '42', rows: [['Add', 'claude mcp add --transport http notion https://mcp.notion.com/mcp'], ['Read', '“Open task 42 in my Tasks list”'], ['Move', '“Set its status to Doing”'], ['Close', '“Set its status to Done”']], note: 'Notion’s own server. It works with whatever columns your list has.' },
  text: { card: '42', rows: [['Read', '- [ ] 42 Search by photo'], ['Move', '- [/] 42 Search by photo'], ['Close', '- [x] 42 Search by photo']], note: 'A list in tasks.md. No account, no app, and it is in git with the rest.' },
  none: { card: 'login', rows: [['Type', '/cw make the login button bigger']], note: 'Then the line you type is the task. The clone gets a short name from it, like login-button.' },
};

export function initTasks(root) {
  const host = root.querySelector('.play'), out = root.querySelector('.runs');
  let at = 0, to = 0, t = 9, read = false, tag = '#42', flip = 1, auto = [];
  const others = [[[0, 'pink'], [1, 'orange']], [[0, 'teal']], [[0, 'purple']], [[0, 'pink'], [1, 'teal']]];

  const s = scene(host, 358, 318, (g, { C, T, dt }) => {
    t += still.matches ? 9 : dt; flip = Math.min(1, flip + dt * 4);
    const lead = read ? 1.5 : .25, p = ease.io(part(t, lead, lead + .8)), moving = t < lead + .8 && at !== to, x = lerp(cx(at), cx(to), p), done = to === 3 && !moving;
    for (let i = 0; i < 4; i++) { g.globalAlpha = .5; box(g, cx(i) - 41, 40, 82, 268, 10, C.line); g.globalAlpha = 1; text(g, COLS[i], cx(i), 28, 20, i === (p > .5 ? to : at) ? C.ink : C.soft, { a: 'center' }); }
    const here = i => (i === at && !moving && at === to) || (i === to && p > .7) || (i === at && moving && p < .3);
    others.forEach((list, i) => list.forEach(([j, c], n) => { const y = 50 + (here(i) ? 62 : 0) * 1 + n * 54; box(g, cx(i) - 34, y, 68, 46, 7, C.panel); box(g, cx(i) - 34, y, 6, 46, [7, 0, 0, 7], PX[c]); g.fillStyle = C.line; box(g, cx(i) - 20, y + 13, 42, 5, 2.5, C.line); box(g, cx(i) - 20, y + 25, 28, 5, 2.5, C.line); void j; if (i === 3) tick(g, cx(i) + 22, y + 34, 11, PX.teal); }));
    // the card and the one carrying it
    const lift = Math.sin(p * Math.PI) * (moving ? 1 : 0), y = 50 + 26 - lift * 10, big = read && t < lead ? ease.back(part(t, .1, .4)) - ease.io(part(t, lead - .3, lead)) : 0, z = 1 + big * .28;
    g.save(); g.translate(x, y); g.rotate(lift * .07); g.scale(z, z * Math.abs(Math.cos((1 - flip) * Math.PI / 2)));
    box(g, -38, -28, 76, 56, 8, C.panel); box(g, -36, -26, 72, 52, 7, PX.purple); g.font = '700 26px Handjet'; const w = g.measureText(tag).width; text(g, tag, 0, -1, Math.min(26, 26 * 62 / w), INK, { w: 700, a: 'center' });
    for (let i = 0; i < 2; i++) { const on = read ? part(t, .35 + i * .45, .75 + i * .45) : 1, bw = [50, 32][i]; g.globalAlpha = .28; box(g, -25, 8 + i * 9, bw, 4.5, 2, INK); g.globalAlpha = 1; box(g, -25, 8 + i * 9, bw * on, 4.5, 2, INK); } g.restore(); if (done) { const q = ease.back(part(t, lead + .8, lead + 1.1)); box(g, x + 31 - 11 * q, y - 29 - 11 * q, 22 * q, 22 * q, 5, PX.teal, C.panel, 2.5); if (q > .6) tick(g, x + 31, y - 28.5, 13, INK); }
    const hop = moving && p > 0 ? Math.abs(Math.sin(p * Math.PI * Math.max(2, Math.abs(to - at) * 2))) * 14 : 0, cy = 262 - hop, reading = read && t < lead;
    critter(g, x, cy, 50, PX.purple, { mood: reading ? 'read' : done ? 'happy' : 'ok', ly: reading ? -.9 : -.3, lx: reading ? Math.sin(T * 6) * .6 : moving ? Math.sign(to - at) : 0, blink: blinkAt(T, 1), rim: C.panel });
    if (p > 0 && p < 1 && moving) for (let i = 0; i < 3; i++) box(g, x - Math.sign(to - at) * (34 + i * 11), 284 - i * 2, 6 - i, 6 - i, 1, PX.purple);
  }, { max: 1.5, seen: () => { if (!still.matches) auto = [setTimeout(() => go(1), 500), setTimeout(() => go(2), 3600), setTimeout(() => go(3), 5800)]; else go(1); } });

  const cmds = [...root.querySelectorAll('.cmds button')];
  function go(i) { at = t < 9 && at !== to ? to : to; to = i; read = i === 1; t = at === to ? 9 : 0; cmds.forEach((b, j) => b.setAttribute('aria-pressed', String(j + 1 === i))); s.paint(0); }
  cmds.forEach((b, i) => b.addEventListener('click', () => { auto.forEach(clearTimeout); go(i + 1); }));

  const list = v => { const m = MANAGERS[v]; tag = m.card; flip = still.matches ? 1 : 0; out.replaceChildren(...m.rows.map(([a, b]) => { const d = document.createElement('div'); d.append(Object.assign(document.createElement('dt'), { textContent: a }), Object.assign(document.createElement('dd'), { textContent: b })); return d; })); root.querySelector('.note').textContent = m.note; s.paint(0); };
  choose(root.querySelector('.picks'), list); list('github'); void clamp;
}
