// Takes an idea from /idea and puts it in a private store. My Mac picks it up from there (nothing here can read one back).
import { put, get } from '@vercel/blob'; import { createHash, randomBytes } from 'node:crypto';
const DIR = process.env.IDEA_DIR || 'ideas', DAY = 20, EACH = 3; // so many a day, and from one address
export const WHERE = ['iPhone', 'iPad', 'Apple Watch', 'Mac', 'The web', 'Not sure yet'], FAR = ['Just a thought', 'Notes or sketches', 'It exists already'];
const line = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n) : '';
const say = (status, words) => Response.json(words ? { error: words } : { ok: true }, { status, headers: { 'cache-control': 'no-store' } });
let reads = [], seen = new Map(); // one helper's own memory: stops a flood before it costs a look at the store

export async function POST(req) {
  const from = req.headers.get('origin'); if (from && from !== 'https://pxlshpr.app' && !process.env.IDEA_DIR) return say(403, 'Please send it from pxlshpr.app.');
  const text = await req.text(); if (text.length > 20000) return say(413, 'That is a little long. Four thousand letters fit.');
  let b; try { b = JSON.parse(text); } catch { return say(400, 'That didn’t arrive whole.'); }
  if (b.website || !(b.took > 3000)) return say(200); // a form filler; it needn't know
  const idea = { idea: line(b.idea, 4000), name: line(b.name, 80).replace(/\n/g, ' '), reach: line(b.reach, 120).replace(/\n/g, ' '), where: WHERE.filter(x => Array.isArray(b.where) && b.where.includes(x)), far: FAR.includes(b.far) ? b.far : '', hue: /^#[0-9A-F]{6}$/i.test(b.hue) ? b.hue : '' };
  if (idea.idea.length < 10) return say(400, 'Tell me a little more about the idea.');
  if (idea.reach.length < 4) return say(400, 'How can I reach you?');
  const now = Date.now(), today = new Date(now).toISOString().slice(0, 10), who = createHash('sha256').update(today + (process.env.BLOB_READ_WRITE_TOKEN || '') + (req.headers.get('x-real-ip') || '')).digest('hex').slice(0, 12);
  const full = 'Enough ideas for one day. Your words are still here, so try again tomorrow, or write to me on Instagram.';
  const mine = (seen.get(who) || []).filter(t => now - t < 864e5); reads = reads.filter(t => now - t < 36e5); if (mine.length >= EACH || reads.length >= 40) return say(429, full);
  reads.push(now);
  try {
    let list = {}, etag; const r = await get(`${DIR}/new.json`, { access: 'private', useCache: false }).catch(e => { if (/not.?found/i.test(e.name + e.message)) return null; throw e; });
    if (r?.statusCode === 200) list = JSON.parse(await new Response(r.stream).text());
    if (list.day !== today) list = { day: today, n: 0, who: {} };
    if (list.n >= DAY || (list.who[who] || 0) >= EACH) return say(429, full);
    const id = `${new Date(now).toISOString().replace(/[:.]/g, '-')}-${randomBytes(3).toString('hex')}`;
    await put(`${DIR}/in/${id}.json`, JSON.stringify({ id, at: now, ...idea }), { access: 'private', contentType: 'application/json', addRandomSuffix: false });
    list.n++; list.who[who] = (list.who[who] || 0) + 1; list.last = id; mine.push(now); seen.set(who, mine);
    await put(`${DIR}/new.json`, JSON.stringify(list), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
    return say(200);
  } catch (e) { console.error('idea', e.name, e.message); return say(500, 'It didn’t get through. Your words are still here: try again in a moment, or write to me on Instagram.'); }
}
