// The skills themselves: how to get them, and all of their text to read first.
import { choose, still } from './scene.js';

const AT = 'https://pxlshpr.app/pipeline/skills.tgz', DIR = '/pipeline/skills/';
const WAYS = {
  term: { text: `mkdir -p ~/.claude/skills && curl -fsSL ${AT} | tar -xzkf - -C ~/.claude/skills`, note: 'It unpacks eight folders of text files, and never replaces a skill you already have. Nothing runs until you type a command.' },
  ask: { text: `Install the skills in ${AT} into ~/.claude/skills. If I already have one with the same name, leave mine alone and tell me. Then read cw/SKILL.md and tell me how to start my first task.`, note: 'Paste this into Claude Code and it does the rest.' },
  files: { text: '', note: 'The folders go in ~/.claude/skills, or in .claude/skills inside one project. They follow the open Agent Skills format, so Codex and GitHub Copilot can read them too. For any other agent, paste the message in: it holds every file, and says what to do with them.' },
};
const SKILLS = {
  cw: ['Makes a clone for one task, and starts on it.', 'clone.sh'],
  work: ['Reads the task, tells you the plan, and does it in small pushed commits.', 'task-managers.md', 'tick.sh'],
  b: ['Builds into the clone’s own folder, one at a time on your machine.', 'turn.sh'],
  r: ['Runs the last build again, without building.'],
  br: ['Builds, then runs it.'],
  merge: ['Lands the work, settles clashes, closes the task and deletes the clone.', 'land.sh', 'sweep.sh', 'turn.sh'],
  abandon: ['Gives up on a clone, and keeps one file that can bring it back.', 'sweep.sh'],
  pipeline: ['Runs the whole line from one chat.', 'clones.sh', 'trial.sh'],
};

const kept = {}, load = f => kept[f] ||= fetch(DIR + f).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch(e => { delete kept[f]; throw e; });
async function copy(text, b) {
  const was = b.dataset.was ||= b.textContent; let ok = true;
  try { await navigator.clipboard.writeText(text); } catch {
    const t = Object.assign(document.createElement('textarea'), { value: text, readOnly: true }); t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove();
  }
  b.textContent = ok ? 'Copied' : 'Select the text and copy it by hand'; clearTimeout(b.timer); b.timer = setTimeout(() => { b.textContent = was; }, 1800);
}

// Break the command between its parts, never inside one.
function words(pre, text, whole) { pre.replaceChildren(...(whole ? text.split(' ').flatMap((w, i) => [i ? ' ' : '', Object.assign(document.createElement('span'), { textContent: w })]) : [text])); }

export function initTake(root) {
  const $ = q => root.querySelector(q), pre = $('.slab pre'), note = $('.slab + .said'), all = $('.all'), msg = $('.msg'), cp = $('.copy');
  words(pre, WAYS.term.text, true);
  const way = v => { words(pre, WAYS[v].text, v === 'term'); note.textContent = WAYS[v].note; pre.hidden = cp.hidden = v === 'files'; all.hidden = msg.hidden = v !== 'files'; };
  choose($('.switch'), way, 'aria-checked');
  cp.addEventListener('click', () => copy(pre.textContent, cp));
  let whole = ''; msg.addEventListener('click', async () => copy(whole || (whole = await load('all.md')), msg));

  // ---- The reader ----
  const picks = $('.names'), about = $('.about'), tabs = $('.tabs'), src = $('.src'), sheet = $('.sheet'), more = $('.more'), save = $('.save'), cp2 = $('.copy2'); let now = '', text = '';
  async function open(name, file = 'SKILL.md') {
    now = `${name}/${file}`; about.textContent = SKILLS[name][0];
    const files = ['SKILL.md', ...SKILLS[name].slice(1)]; tabs.hidden = files.length < 2;
    tabs.replaceChildren(...files.map(f => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: f }); b.setAttribute('aria-pressed', String(f === file)); b.addEventListener('click', () => open(name, f)); return b; }));
    save.href = DIR + now; save.download = file === 'SKILL.md' ? `${name}-SKILL.md` : file;
    const mine = now; try { text = await load(now); } catch { text = ''; }
    if (mine !== now) return;
    if (!text) { src.textContent = 'It didn’t load. Check your connection, then tap the name again.'; sheet.classList.add('full'); more.hidden = true; return; }
    paint(src, text, file.endsWith('.md')); const n = text.trimEnd().split('\n').length; sheet.classList.toggle('full', n < 16); more.hidden = n < 16; more.textContent = `Show all ${n} lines`; more.dataset.n = n;
  }
  more.addEventListener('click', () => { const f = sheet.classList.toggle('full'); more.textContent = f ? 'Show less' : `Show all ${more.dataset.n} lines`; if (!f) sheet.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' }); });
  cp2.addEventListener('click', () => copy(text, cp2));
  choose(picks, v => open(v));
  new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); open('cw'); load('all.md').then(t => { whole = t; }, () => {}); } }, { rootMargin: '500px' }).observe(root);
}

// The file as it is, with headings, commands and comments easier to spot.
function paint(host, text, md) {
  let code = false; host.scrollLeft = 0;
  host.replaceChildren(...text.trimEnd().split('\n').map(line => {
    const s = document.createElement('span'), fence = md && line.trimStart().startsWith('```');
    if (fence) code = !code;
    s.className = fence ? 'f' : code ? 'c' : md && /^#{1,3} /.test(line) ? 'h' : !md && /^\s*#/.test(line) ? 'k' : '';
    if (md && !code && !fence) s.append(...line.split(/(\*\*[^*]+\*\*)/).map(p => p.startsWith('**') && p.length > 4 ? Object.assign(document.createElement('b'), { textContent: p }) : p)); else s.textContent = line;
    if (!line) s.textContent = ' '; return s;
  }));
}
