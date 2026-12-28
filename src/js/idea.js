// The page for an idea: what is typed is kept on the phone until it is sent, and the little box wakes up as it fills.
import './base.js'; import { still } from './base.js';
const form = document.querySelector('form'), sent = document.querySelector('.sent'), box = document.querySelector('.box'), cargo = document.querySelector('.cargo'), oops = document.querySelector('.oops'), go = form.querySelector('.go');
const KEY = 'idea', began = performance.now(), face = v => form.querySelector(`.inks [value="${v}"] + img`).src;
const all = () => { const f = new FormData(form); return { ...Object.fromEntries(f), where: f.getAll('where') }; };
const asleep = box.src; let awake = false;
const hop = () => !still && box.animate([{ transform: 'none' }, { transform: 'translateY(-16px) scale(.95,1.06)', easing: 'ease-in' }, { transform: 'scale(1.08,.9)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
const show = () => { const d = all(), up = d.idea.trim().length > 9; box.src = up ? face(d.hue) : asleep; if (up !== awake) { awake = up; if (up) hop(); } };
const keep = () => { try { localStorage[KEY] = JSON.stringify(all()); } catch {} };
try {
  const d = JSON.parse(localStorage[KEY] || '{}');
  for (const e of form.elements) if (d[e.name] != null && e.name !== 'website') { if (/radio|checkbox/.test(e.type)) e.checked = [].concat(d[e.name]).includes(e.value); else e.value = d[e.name]; }
} catch {}
const grow = () => { const t = form.elements.idea; if (CSS.supports('field-sizing', 'content')) return; t.style.height = 'auto'; t.style.height = Math.max(150, t.scrollHeight + 4) + 'px'; };
show(); grow();
form.addEventListener('input', e => { show(); keep(); if (e.target.name === 'idea') grow(); oops.hidden = true; });
form.addEventListener('change', e => { if (/radio|checkbox/.test(e.target.type) && awake) hop(); });
const wrong = (words, name) => { oops.textContent = words; oops.hidden = false; name ? form.elements[name].focus() : oops.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); };
form.addEventListener('submit', async e => {
  e.preventDefault(); const d = all(); oops.hidden = true;
  if (d.idea.trim().length < 10) return wrong('Tell me a little more about the idea.', 'idea');
  if (d.reach.trim().length < 4) return wrong('How can I reach you?', 'reach');
  go.disabled = true; go.textContent = 'Sending';
  let bad = 'It didn’t get through. Your words are still here: try again in a moment, or write to me on Instagram.';
  try {
    const r = await fetch('/api/idea', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...d, took: Math.round(performance.now() - began) }), signal: AbortSignal.timeout(20000) });
    const a = await r.json().catch(() => ({})); bad = r.ok && a.ok ? '' : a.error || bad;
  } catch {}
  go.disabled = false; go.textContent = 'Send it up';
  if (bad) return wrong(bad);
  try { localStorage.removeItem(KEY); } catch {}
  const first = d.name.trim().split(/\s+/)[0];
  sent.querySelector('.lead').textContent = `Thank you${first ? ', ' + first : ''}. I’ll read it and write to you at ${d.reach.trim()}.`;
  sent.querySelector('blockquote').textContent = d.idea.trim(); form.elements.idea.value = ''; form.hidden = true; sent.hidden = false;
  const pad = cargo.parentElement; pad.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); sent.focus({ preventScroll: true });
  if (!still) cargo.animate([{ transform: 'none' }, { transform: 'translateX(-34px)', offset: .3, easing: 'cubic-bezier(.6,0,.9,.4)' }, { transform: `translateX(${innerWidth}px)` }], { duration: 1900, delay: 350, easing: 'ease-out', fill: 'forwards' });
});
sent.querySelector('button').addEventListener('click', () => { form.hidden = false; sent.hidden = true; cargo.getAnimations().forEach(a => a.cancel()); show(); form.elements.idea.focus(); });
