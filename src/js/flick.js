/*! Flick 1.0.2, a player for short videos. MIT license. https://github.com/pxlshpr/Flick */

/* One file, no build step, nothing else needed:
 *
 *   <script type="module" src="flick.js"></script>
 *   <flick-video src="film.mp4"></flick-video>
 *
 * That plays any ordinary file. `npx flick-video film.mp4` makes a folder of it, and with src="film/" it starts
 * at once and jumps at once: the film then comes in pieces of about a second, the piece that is wanted first, then the
 * rest, and all of them stay in memory. What cannot take pieces plays the ordinary file, and looks the same.
 *
 * There is one <video> for the whole page, handed from player to player: a phone that has let it make a sound once goes
 * on letting it.
 *
 * In this file, from top to bottom:
 *   words        everything it says, to be changed or translated
 *   line         the network: which piece is fetched, and when. It measures how fast the connection is, all the while
 *   Store        one film: its index, and the pieces of it that have come
 *   Feed, Plain  what the <video> is given: pieces (through MediaSource), or an ordinary file
 *   film         the one <video>, and the player that has it
 *   Scout        looks through an ordinary file for what a folder would have said: length, shape, the strip's pictures
 *   LOOKS        styles and markup
 *   Player       the element
 *
 * README.md has how to use it, docs/HOW-IT-WORKS.md has why it is the way it is.
 */

const HERE = typeof window !== 'undefined' && typeof document !== 'undefined';
const now = () => performance.now();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const wait = ms => new Promise(r => setTimeout(r, ms));
// An iPhone has only the managed one, from iOS 17.1 on
const Pieces = HERE ? self.ManagedMediaSource || self.MediaSource : null;

/** "1:05", "65.2" or 65.2, in seconds. */
const seconds = s =>
  String(s)
    .split(':')
    .reduce((all, part) => all * 60 + +part, 0);

/** What an address leads to: a folder that make/flick made (it ends in "/" or ".json"), or an ordinary video file. */
const source = src => {
  const url = new URL(src, document.baseURI);
  if (url.pathname.endsWith('/')) url.pathname += 'index.json';
  return url.pathname.endsWith('.json') ? { index: url.href } : { plain: url.href };
};

/** Moments as a list, or in words: "0:14 the candles | 0:21-0:24 a kiss", with | or a new line between them. */
const listed = given => {
  if (typeof given !== 'string') return Array.isArray(given) ? given : [];
  if (/^\s*\[/.test(given)) {
    try {
      return JSON.parse(given);
    } catch (e) {
      console.warn(`Flick: the moments can't be read. ${e.message}`);
      return [];
    }
  }
  return given
    .split(/[|\n]/)
    .map(one => /^\s*([\d:.]+)(?:\s*[-–]\s*([\d:.]+))?\s+(.+?)\s*$/.exec(one))
    .filter(Boolean)
    .map(([, at, to, label]) => ({ at: seconds(at), ...(to && { to: seconds(to) }), label }));
};

/** What a player is given, under the names it goes by in here: src becomes index or plain, poster becomes first. */
const taken = ({ src, poster, moments, ...rest }) => {
  const got = { ...(src && source(src)), ...(poster && { first: poster }), moments: listed(moments) };
  for (const k in rest) if (rest[k] != null) got[k] = rest[k];
  return got;
};

/** Every word it shows or says. Object.assign(FlickVideo.words, {…}) changes them for all, player.words = {…} for
 *  one. */
const words = {
  play: 'Play',
  pause: 'Pause',
  again: 'Play again',
  place: 'Place in the video',
  moments: 'Moments in the video',
  video: 'Video',
  getting: percent => (percent == null ? 'Getting the video' : `Getting the video, ${percent}%`),
  going: time => `Going to ${time}`,
  weak: 'Weak connection. Still trying.',
  gone: "The video isn't coming through.",
  retry: 'Try again',
  sound: 'Tap for sound',
  at: (time, of, moment) => `${time} of ${of}${moment ? `, ${moment}` : ''}`,
};

/* ---------- the line: what is fetched, and in which order ---------- */

const LANES = 4; // requests at once, at the very most
const IDLE = 2500; // ms without a byte: from then on what was known of the line is a guess
// This long without a single byte, and a request is given up and asked again
const PATIENCE = [5000, 7000, 10000, 15000];
const PAUSES = [200, 600, 1300, 2500]; // before asking again
const LONG = 100; // seconds: a video longer than this isn't fetched whole, only so far ahead
const AHEAD = 50,
  BEHIND = 30;
const LEAD = 8; // seconds the one that plays is ahead before the beginning of the next one is fetched
const KEEP = 90e6; // bytes of video kept in memory, all players together

/* The pieces follow each other: the next one is asked for just so early that its first byte comes right behind the last
   one of the piece before. So the line is always full, the piece that is waited for has all of it, and a jump has next to
   nothing to wait behind.

   For that it keeps an eye on how long an answer takes (reply, ms) and how fast bytes come once they do (rate, bytes a
   millisecond). A line can turn slow from one film to the next, so what it was a while ago counts for little: the piece
   that is waited for has the line to itself until its own bytes have told how fast it is now. */
const line = {
  running: new Set(),
  stores: new Map(),
  front: null,
  ahead: [],
  timer: 0,
  pulse: 0,
  reply: 250,
  rate: 500,
  sure: false,
  least: 0,
  lately: [],
  last: -1e9,
  fetch: (url, how) => fetch(url, how),

  /** The pieces that are wanted and not here, most wanted first: the one that plays gets a good lead, then the
   *  beginnings of the next ones, then the rest. */
  *wanted() {
    const f = this.front,
      late = [];
    if (f && !f.index) return; // its index is on the way: nothing gets in front of that
    if (f)
      for (const n of f.order())
        if (n >= f.focus && f.at[n] < f.at[f.focus] + LEAD) yield [f, n];
        else late.push([f, n]);
    for (const s of this.ahead) if (s !== f && s.index) for (const n of s.first) if (!s.here[n]) yield [s, n];
    yield* late;
  },
  /** So many pieces of a video that may be wanted soon, fetched whenever the one that plays needs nothing. */
  soon(s, pieces, from) {
    const f = s.piece(from);
    s.first = s.at.map((_, n) => n).slice(f, f + pieces);
    this.ahead = [s, ...this.ahead.filter(x => x !== s)].slice(0, 6);
    this.sync();
  },
  /** Fetches what is wanted. urgent: what is on its way and isn't among the first wanted makes room. */
  sync(urgent) {
    if (urgent && this.running.size) {
      const first = [];
      for (const [s, n] of this.wanted()) {
        first.push(s.jobs.get(n));
        if (first.length === 2) break;
      }
      for (const job of [...this.running]) if (!first.includes(job) && job.of - job.had > 12000) this.drop(job);
    }
    clearTimeout(this.timer);
    const waits = this.awaited(),
      idle = now() - this.last > IDLE;
    let soonest = Infinity;
    for (const [s, n] of this.wanted()) {
      if (s.jobs.has(n)) continue;
      const left = (s.again[n] || 0) - now(),
        full = this.until() - now() - this.reply * 1.15;
      if (this.running.size >= (waits ? 2 : LANES) || (waits && (idle || !this.sure))) break;
      if (this.running.size && full > 2) {
        soonest = Math.min(soonest, full);
        break;
      }
      if (left > 0) {
        soonest = Math.min(soonest, left);
        continue;
      }
      this.get(s, n);
    }
    if (soonest < Infinity) this.timer = setTimeout(() => this.sync(), clamp(soonest, 4, 60000));
    if (this.running.size && !this.pulse) this.pulse = setInterval(() => this.look(), 500);
  },
  /** Is the one that plays waiting for a piece that is on its way, or will it be in a moment? Then little or nothing
   *  may come beside it. */
  awaited() {
    const f = this.front;
    if (!f || !f.index) return false;
    let n = f.focus;
    while (n < f.at.length && f.here[n]) n++;
    return n < f.at.length && f.at[n] < f.at[f.focus] + 2 && f.jobs.has(n);
  },
  /** When everything that is on its way will have come, as far as can be told. */
  until() {
    const pace = this.pace();
    let t = now();
    for (const j of this.running) t = Math.max(t, j.had ? 0 : j.born + this.reply) + (j.of - j.had) / pace;
    return t;
  },
  /** Is a piece in the middle of coming? Then a silence is the line's own. Before its first byte it is only the way
   *  there and back. */
  midway(but) {
    for (const j of this.running) if (j !== but && j.had && j.had < j.of) return true;
    return false;
  },
  /** Bytes came: how fast is the line? As fast as in the last half second in which something was coming. */
  heard(bytes, job) {
    const t = now(),
      gap = t - this.last,
      going = job.had > bytes || this.midway(job),
      seen = this.lately;
    this.last = t;
    if (gap > (going ? 900 : IDLE)) {
      seen.length = 0;
      this.sure = false;
      this.least = 0;
    } // it was broken, or idle: how it is now is another matter
    // So fast it is at the very least: the way there and back is in this
    this.least = Math.max(this.least, job.had / (t - job.born + 1));
    if (gap > (going ? 900 : 120)) return;
    seen.push([gap, bytes]);
    let ms = 0,
      all = 0;
    for (const [a, b] of seen) {
      ms += a;
      all += b;
    }
    while (seen.length > 1 && ms - seen[0][0] > 500) {
      const [a, b] = seen.shift();
      ms -= a;
      all -= b;
    }
    if (ms > 60 || all > 60000) {
      this.rate = clamp(all / Math.max(ms, 60), 20, 20000);
      this.sure = true;
    }
  },
  /** The longest silence lately while something was coming, ms: some lines bring everything in lumps. */
  silence() {
    let most = 0;
    for (const [ms] of this.lately) if (ms > 120) most = Math.max(most, ms);
    return Math.min(most, 500);
  },
  /** How fast it is at this moment: a silence counts as soon as it is one. */
  pace() {
    const quiet = now() - this.last;
    if (quiet < 120 || !this.midway()) return this.rate;
    let ms = quiet,
      all = 0;
    for (const [a, b] of this.lately) {
      ms += a;
      all += b;
    }
    return clamp(all / ms, 8, this.rate);
  },
  /** The same, for a promise: after an idle spell half of what it was, and before its first bytes have told, only
   *  what is certain. */
  careful() {
    return 0.85 * (now() - this.last > IDLE ? this.rate / 2 : this.sure ? this.pace() : this.least);
  },
  look() {
    // a line that has gone quiet is asked again
    if (!this.running.size) {
      clearInterval(this.pulse);
      this.pulse = 0;
      return;
    }
    for (const job of [...this.running])
      if (now() - job.last > PATIENCE[Math.min(PATIENCE.length - 1, job.store.tries[job.n] || 0)]) {
        job.quiet = true;
        job.stop.abort();
      }
  },
  drop(job) {
    job.dropped = true;
    job.store.jobs.delete(job.n);
    this.running.delete(job);
    job.stop.abort();
  },
  async get(store, n) {
    const job = {
      store,
      n,
      stop: new AbortController(),
      parts: [],
      had: 0,
      of: store.index.pieces.bytes[n],
      last: now(),
      born: now(),
    };
    this.running.add(job);
    store.jobs.set(n, job);
    try {
      const r = await this.fetch(store.address(n), {
        signal: job.stop.signal,
        priority: this.running.size === 1 ? 'high' : 'auto',
        // what the browser has stored may be a piece of an older copy
        cache: store.tries[n] ? 'reload' : 'default',
        ...store.how,
      });
      if (!r.ok) throw Object.assign(new Error(`answered ${r.status}`), { status: r.status });
      job.last = now();
      this.reply = clamp(Math.min(this.reply * 0.6 + (job.last - job.born) * 0.4, this.reply * 1.6), 4, 1500);
      if (r.body && r.body.getReader) {
        for (const reader = r.body.getReader(); ;) {
          const { done, value } = await reader.read();
          if (done || job.dropped) break;
          job.parts.push(value);
          job.had += value.length;
          job.last = now();
          this.heard(value.length, job);
          store.tell('part', n);
          if (this.running.size < LANES) this.sync();
        }
      } else {
        const all = new Uint8Array(await r.arrayBuffer());
        job.parts.push(all);
        job.had = all.length;
      }
      if (job.dropped) return;
      if (job.had !== job.of) throw Object.assign(new Error(`came with ${job.had} of ${job.of} bytes`), { size: true });
      store.here[n] = joined(job.parts, job.had);
      store.tries[n] = 0;
      store.quiet = 0;
      store.took.push({ bytes: job.had, ms: now() - job.born });
      if (store.took.length > 40) store.took.shift();
    } catch (e) {
      if (job.dropped) return;
      const tries = (store.tries[n] = (store.tries[n] || 0) + 1);
      store.quiet = (store.quiet || 0) + 1;
      store.again[n] = now() + PAUSES[Math.min(PAUSES.length, tries) - 1];
      store.tell('missed', n, {
        tries,
        status: e.status,
        size: e.size,
        why: job.quiet ? 'no answer' : String(e.message || e),
      });
    }
    if (store.jobs.get(n) === job) store.jobs.delete(n);
    this.running.delete(job);
    if (store.here[n]) {
      store.tell('piece', n);
      this.tidy();
    }
    this.sync();
  },
  /** Too much in memory: the videos looked at longest ago go first, then what lies far behind in a long one. */
  tidy() {
    let all = 0;
    const size = s => s.here.reduce((sum, d) => sum + (d ? d.length : 0), 0),
      stores = [...this.stores.values()].filter(s => s.index).sort((a, b) => a.used - b.used);
    for (const s of stores) all += size(s);
    for (const s of stores) {
      if (all <= KEEP) return;
      if (s !== this.front) {
        all -= size(s);
        s.here = [];
        s.tell('gone');
        continue;
      }
      for (const n of [...s.order(true)].reverse()) {
        if (all <= KEEP) break;
        if (s.here[n] && Math.abs(n - s.focus) > 20) {
          all -= s.here[n].length;
          s.here[n] = undefined;
        }
      }
    }
  },
  hurry() {
    for (const s of this.stores.values()) {
      s.again = [];
      s.quiet = 0;
    }
    for (const job of [...this.running]) if (now() - job.last > 1200) this.drop(job);
    this.sync();
  },
};
const joined = (parts, size) => {
  if (parts.length === 1) return parts[0];
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return all;
};

/** One video: its index, and the pieces of it that are here. The same for every player that shows it. */
class Store {
  static of(given) {
    const own = typeof given.index === 'object',
      key = own ? (given.base || '') + given.index.key : new URL(given.index, document.baseURI).href;
    let s = line.stores.get(key);
    if (!s) line.stores.set(key, (s = new Store(given, own ? new URL(given.base || '.', document.baseURI).href : key)));
    s.used = now();
    return s;
  }
  constructor(given, base) {
    Object.assign(this, {
      base,
      index: null,
      here: [],
      jobs: new Map(),
      tries: [],
      again: [],
      first: [],
      focus: 0,
      eyes: new Set(),
      took: [],
      used: 0,
      quiet: 0,
      how: given.credentials ? { credentials: given.credentials } : {},
    });
    if (typeof given.index === 'object') this.take(given.index);
  }
  take(index) {
    if (index.flick !== 1) throw new Error('made for another player');
    this.index = index;
    this.open = Uint8Array.from(atob(index.open), c => c.charCodeAt(0));
    this.at = index.pieces.at;
    this.all = index.pieces.bytes.reduce((a, b) => a + b, 0);
    this.long = index.seconds > LONG;
  }
  /** Resolves when the index is here. Asks again by itself while the line is bad; gives up only when it is told there
   *  is no such video. */
  ready() {
    return (this.asked ||= (async () => {
      for (let tries = 0; !this.index; tries++) {
        const stop = new AbortController(),
          t = setTimeout(() => stop.abort(), PATIENCE[Math.min(tries, 3)]);
        try {
          const r = await line.fetch(this.base, { signal: stop.signal, ...this.how });
          if (r.status === 404 || r.status === 410 || r.status === 403) {
            this.asked = null;
            throw Object.assign(new Error(`the index answered ${r.status}`), { final: true });
          }
          if (!r.ok) throw new Error(`the index answered ${r.status}`);
          this.take(await r.json());
          this.quiet = 0;
        } catch (e) {
          if (e.final) throw e;
          this.quiet++;
          this.tell('missed', -1, { tries: tries + 1, why: String(e.message || e) });
          await Promise.race([
            wait(PAUSES[Math.min(tries, PAUSES.length - 1)]),
            new Promise(r => {
              this.wake = r;
            }),
          ]);
        } finally {
          clearTimeout(t);
        }
      }
      return this;
    })());
  }
  /** The address of a file beside the index. Whatever ?query the index was asked with (a key, a signature) goes
   *  along. */
  beside(name) {
    const u = new URL(name, this.base);
    if (!u.search) u.search = new URL(this.base).search;
    return u.href;
  }
  address(n) {
    return this.beside(this.index.pieces.name.replace('{n}', n));
  }
  tell(what, n, more) {
    for (const eye of [...this.eyes]) eye(what, n, more);
  }
  piece(t) {
    let n = this.at.length - 1;
    while (n > 0 && this.at[n] > t + 0.0005) n--;
    return n;
  }
  ends(n) {
    return n + 1 < this.at.length ? this.at[n + 1] : this.index.seconds;
  }
  /** Every piece not here yet: from the one that is wanted to the end, then back from it to the beginning. all: the
   *  ones that are here as well. */
  *order(all) {
    const f = this.focus,
      last = this.at.length - 1,
      near = n => !this.long || all || (this.at[n] < this.at[f] + AHEAD && this.at[n] > this.at[f] - BEHIND);
    for (let n = f; n <= last && near(n); n++) if (all || !this.here[n]) yield n;
    for (let n = f - 1; n >= 0 && near(n); n--) if (all || !this.here[n]) yield n;
  }
  /** What has come of a piece, from byte `from` on; null when nothing more has. */
  since(n, from) {
    if (this.here[n]) return this.here[n].length > from ? this.here[n].subarray(from) : null;
    const job = this.jobs.get(n);
    if (!job || job.had <= from) return null;
    const got = [];
    let at = 0,
      size = 0;
    for (const p of job.parts) {
      if (at + p.length > from) {
        const cut = p.subarray(Math.max(0, from - at));
        got.push(cut);
        size += cut.length;
      }
      at += p.length;
    }
    return joined(got, size);
  }
  /** What a run from t on still lacks, in bytes, and what of it is here: a few seconds without a stop, as fast as the
   *  line is now. `hand` seconds are always enough, `least` it has to have. */
  lacks(t, hand, least = 0) {
    const f = this.piece(t),
      pace = line.careful(),
      spare = pace * line.silence();
    let miss = 0,
      most = 0,
      near = 0,
      have = 0,
      on = true,
      first = 0;
    for (let n = f; n < this.at.length && this.at[n] < t + 4; n++) {
      const all = this.index.pieces.bytes[n],
        here = this.had(n) * all,
        up = to => all * clamp((to - this.at[n]) / (this.ends(n) - this.at[n]), 0, 1);
      first += Math.max(n === f && !here ? 1 : 0, up(t + least) - here); // the picture of that place itself
      miss += all - here;
      near += Math.max(0, up(t + hand) - here);
      if (miss) most = Math.max(most, miss + spare - (this.ends(n) - t) * 1000 * pace);
      if (on) have += here;
      on &&= here === all;
    }
    return { lack: Math.max(first, Math.min(most, near)), have };
  }
  had(n) {
    return this.here[n] ? 1 : this.jobs.has(n) ? this.jobs.get(n).had / this.jobs.get(n).of : 0;
  }
  bytes() {
    let sum = 0;
    this.at.forEach((_, n) => {
      sum += this.here[n] ? this.here[n].length : this.jobs.has(n) ? this.jobs.get(n).had : 0;
    });
    return sum;
  }
  whole() {
    return this.at.every((_, n) => this.here[n]);
  }
}

/* ---------- the feed: pieces into the <video> ---------- */

/** Until where it could play on from t with what it has. */
const until = (ranges, t) => {
  for (let i = 0; i < ranges.length; i++) if (ranges.start(i) <= t + 0.06 && ranges.end(i) >= t) return ranges.end(i);
  return t;
};
const holds = (ranges, a, b) => {
  for (let i = 0; i < ranges.length; i++) if (ranges.start(i) <= a + 0.06 && ranges.end(i) >= b - 0.06) return true;
  return false;
};

class Feed {
  kind = 'pieces';
  fed = new Set();
  half = null;
  t = 0;
  dead = false;
  buffer = null;
  begun = false;
  held = false;
  // Where it is running, and how many seconds in hand are enough; null while it isn't meant to run
  runs = () => null;
  constructor(video, store, tell) {
    this.video = video;
    this.store = store;
    this.tell = tell;
    this.source = new Pieces();
    if (self.ManagedMediaSource) video.disableRemotePlayback = true; // or it never opens
    const url = URL.createObjectURL(this.source),
      opened = new Promise(r => this.source.addEventListener('sourceopen', r, { once: true }));
    video.src = url;
    Promise.all([opened, store.ready()])
      .then(() => {
        URL.revokeObjectURL(url);
        if (this.dead) return;
        const b = (this.buffer = this.source.addSourceBuffer(store.index.type));
        b.addEventListener('updateend', () => this.pump());
        b.addEventListener('error', () => this.fail('a piece was refused'));
        b.addEventListener('bufferedchange', e => {
          if (e.removedRanges && e.removedRanges.length) this.check();
        });
        this.pump();
      })
      .catch(e => this.fail(String(e.message || e), e.final));
  }
  fail(why, final) {
    if (!this.dead) {
      this.dead = true;
      this.tell('failed', { why, final });
    }
  }
  has(t, more = 0) {
    const v = this.video;
    return holds(v.buffered, t, Math.min(t + more, (this.store.index ? this.store.index.seconds : Infinity) - 0.1));
  }
  /** t is where it plays, or will play next. */
  want(t, urgent) {
    this.t = t;
    if (!this.store.index) return;
    this.store.focus = this.store.piece(t);
    line.sync(urgent);
    this.pump();
  }
  check() {
    if (!this.buffer || this.dead) return;
    const s = this.store,
      b = this.buffer.buffered;
    for (const n of [...this.fed]) if (!holds(b, s.at[n] + 0.1, s.ends(n) - 0.15)) this.fed.delete(n);
    this.pump();
  } // a phone may take back what it was given
  add(bytes) {
    try {
      this.buffer.appendBuffer(bytes);
      return true;
    } catch (e) {
      if (e.name !== 'QuotaExceededError') {
        this.fail(`${e.name}: ${e.message}`);
        return false;
      }
      const s = this.store,
        far = [...this.fed]
          .filter(n => s.at[n] < this.t - 8 || s.at[n] > this.t + 25)
          .sort((a, b) => Math.abs(s.at[b] - this.t) - Math.abs(s.at[a] - this.t))[0];
      if (far === undefined) this.full = now();
      else {
        this.fed.delete(far);
        this.buffer.remove(s.at[far], s.ends(far));
      }
      return false;
    }
  }
  /** Is it better to wait? On a line that can't keep up, one wait that is long enough is kinder than a stop every
   *  half a second. */
  holds() {
    const [t, hand] = this.runs() || [],
      v = this.video,
      ahead = t == null ? 1 : until(v.buffered, t) - t;
    if (ahead > 0.15) return false;
    return this.store.lacks(t, hand, this.least(t, ahead)).lack > 0;
  }
  /** A jump that lands on its one picture with nothing behind it leaves Safari saying "playing" and standing there
   *  for a second: a little more goes with it. */
  least(t, ahead = 0) {
    const v = this.video;
    return ahead < 0.03 && (t > 0.2 || v.seeking || v.currentTime > 0.2) ? 0.3 : 0;
  }
  /** Hands over whatever should go next. Called whenever something has come, or something else is wanted. */
  pump() {
    const { buffer: b, source, store } = this;
    if (this.dead || !b || b.updating) return;
    if (source.readyState === 'closed') return this.fail('the phone closed it');
    if (!this.begun) {
      this.begun = true;
      this.add(store.open);
      return;
    }
    if (this.full && now() - this.full < 1000) return;
    if ((this.held = this.holds())) return;
    const f = store.piece(this.t),
      last = store.at.length - 1,
      near = n => !store.long || (store.at[n] < this.t + AHEAD && store.at[n] > this.t - BEHIND);
    let next = f;
    while (next <= last && this.fed.has(next)) next++; // the first one ahead that it hasn't been given
    if (this.half) {
      const h = this.half,
        more = store.since(h.n, h.at),
        other = next !== h.n && next <= last && (store.here[next] || store.had(next) > 0);
      const stale = !more && now() - h.last > 700;
      if ((other && Math.abs(h.n - f) > 1) || stale) {
        try {
          b.abort();
        } catch {
          /* nothing was going on */
        }
        this.half = null;
      } else {
        if (!more) return;
        if (this.add(more)) {
          h.at += more.length;
          h.last = now();
          if (h.at >= store.index.pieces.bytes[h.n]) {
            this.fed.add(h.n);
            this.half = null;
          }
        }
        return;
      }
    }
    if (next <= last && near(next)) {
      if (store.here[next]) {
        if (this.add(store.here[next])) this.fed.add(next);
        return;
      }
      const some = store.since(next, 0);
      if (some && some.length > 6000 && store.at[next] - this.t < 1.5) {
        // the one that is waited for is handed over as it comes
        if (this.add(some)) {
          if (some.length < store.index.pieces.bytes[next]) this.half = { n: next, at: some.length, last: now() };
          else this.fed.add(next);
        } // its last byte is here a moment before its end is told
        return;
      }
    }
    const ended = source.readyState === 'ended',
      rest = store.at.map((_, n) => n).filter(n => store.here[n] && !this.fed.has(n) && near(n));
    if (rest.length && (!ended || store.whole() || store.long)) {
      // after the end was said, the ones before go in together, so it is said again only once
      const n = rest.sort((x, y) => Math.abs(x - f) - Math.abs(y - f))[0];
      if (this.add(store.here[n])) this.fed.add(n);
      return;
    }
    if (next > last && !ended)
      try {
        source.endOfStream();
      } catch {
        /* it was just being given something */
      }
  }
  end() {
    if (this.dead === 'over') return;
    this.dead = 'over';
    const v = this.video;
    v.removeAttribute('src');
    try {
      v.load();
    } catch {
      /* already empty */
    }
  }
}

/** The ordinary file, for what cannot take pieces. */
class Plain {
  kind = 'plain';
  dead = false;
  constructor(video, url) {
    this.video = video;
    video.disableRemotePlayback = false;
    video.src = url;
  }
  has(t, more = 0) {
    return holds(this.video.buffered, t, Math.min(t + more, (this.video.duration || Infinity) - 0.1));
  }
  want() {}
  pump() {}
  check() {}
  end() {
    if (!this.dead) {
      this.dead = true;
      this.video.removeAttribute('src');
      try {
        this.video.load();
      } catch {
        /* already empty */
      }
    }
  }
}

/** The one <video> of the page, and the player that has it. */
const film = {
  video: null,
  owner: null,
  take(owner) {
    if (!this.video) {
      const v = (this.video = document.createElement('video'));
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');
      v.preload = 'auto';
      v.controls = false;
      v.tabIndex = -1;
      v.setAttribute('aria-hidden', 'true');
      v.disablePictureInPicture = true;
      for (const e of [
        'play',
        'playing',
        'pause',
        'ended',
        'seeked',
        'waiting',
        'stalled',
        'loadedmetadata',
        'loadeddata',
        'progress',
        'error',
        'volumechange',
        'timeupdate',
      ])
        v.addEventListener(e, () => this.owner && this.owner._heard(e));
    }
    if (this.owner !== owner) {
      const was = this.owner;
      this.owner = null;
      if (was) was._lose();
      this.owner = owner;
      owner._frame.insertBefore(this.video, owner._stillEl);
    }
    return this.video;
  },
};

/* ---------- an ordinary file: what a folder would have said about it ---------- */

/** What is on a <video> now, as a canvas no wider than `most`. (From another site it can be shown, but never read.) */
const shot = (v, most) => {
  const c = document.createElement('canvas'),
    k = Math.min(1, most / v.videoWidth);
  c.width = Math.round(v.videoWidth * k);
  c.height = Math.round(v.videoHeight * k);
  c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
  return c;
};

/** Looks through a file with a silent <video> of its own: how long it is, its shape, the picture it begins with, and
 *  the little ones for the strip. One file at a time for the whole page, and never while a film that plays still has
 *  something to fetch. What it doesn't get to is taken off the film as it goes by. */
class Scout {
  static all = new Map();
  static queue = Promise.resolve();
  static of(url, at) {
    if (!Scout.all.has(url)) Scout.all.set(url, new Scout(url, at));
    return Scout.all.get(url);
  }
  w = 0;
  h = 0;
  seconds = 0;
  first = null; // a canvas: the picture it begins with
  sheet = null; // a canvas: the strip's pictures side by side
  strip = null; // how they lie on it, as an index says it, and which of them are there
  eyes = new Set();
  asked = 0;
  constructor(url, at) {
    this.url = url;
    this.at = at;
  }
  tell() {
    for (const eye of [...this.eyes]) eye();
  }
  /** depth 1: its length, its shape, the first picture. 2: the strip as well. */
  look(depth) {
    if (depth <= this.asked) return;
    this.asked = depth;
    Scout.queue = Scout.queue.then(() => this.go(depth)).catch(() => {});
  }
  async go(depth) {
    if (!this.eyes.size) return void (this.asked = 0); // nobody shows it any more
    const v = document.createElement('video'),
      late = now() + 40000;
    const heard = (name, most) =>
      new Promise((yes, no) => {
        v.addEventListener(name, yes, { once: true });
        v.addEventListener('error', no, { once: true });
        setTimeout(no, most);
      });
    let most = 400; // ms to wait for a picture
    const to = async t => {
      while (document.hidden || (film.owner && film.owner._wish && film.owner._here() < 1)) await wait(200);
      const there = heard('seeked', 8000);
      // a busy Safari says "seeked" long before the new picture can be drawn: wait for one of that very place
      const shown = new Promise(yes => {
        const look = (_, m) => {
          most = 2500; // this browser does tell, so it is worth waiting for
          if (Math.abs(m.mediaTime - t) < 0.3) yes();
          else v.requestVideoFrameCallback(look);
        };
        if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(look);
        else yes();
      });
      v.currentTime = t;
      await there;
      const began = now();
      while (now() - began < most && !(await Promise.race([shown.then(() => true), wait(100)]))) /* not yet */ ;
    };
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    try {
      const there = heard('loadedmetadata', 20000);
      v.src = this.url;
      await there;
      this.meet(v);
      await to(Math.max(0.001, Math.min(this.at, v.duration - 0.1))); // a phone has no picture until it is sent to one
      this.first = shot(v, 720);
      this.tell();
      // a long one, or a very large one, would cost more than the strip is worth: that one fills while it plays
      if (depth < 2 || !this.strip || this.seconds > LONG || this.w * this.h > 4e6) return;
      for (let n = 0; n < this.strip.n && now() < late; n++)
        if (!this.strip.have[n]) {
          await to(((n + 0.5) / this.strip.n) * this.seconds);
          this.take(v, n);
        }
    } finally {
      v.removeAttribute('src');
      v.load();
    }
  }
  /** What any <video> that has this file can tell. */
  meet(v) {
    if (this.strip || !v.videoWidth || !v.duration || !isFinite(v.duration)) return;
    this.w = v.videoWidth;
    this.h = v.videoHeight;
    this.seconds = v.duration;
    const n = clamp(Math.round(this.seconds), 10, 16),
      h = Math.round(Math.min(180, this.h, Math.sqrt((26000 * this.h) / this.w))),
      w = Math.max(2, Math.round((h * this.w) / this.h));
    this.strip = { src: this.url, n, across: n, w, h, have: [] };
    this.sheet = document.createElement('canvas');
    this.sheet.width = n * w;
    this.sheet.height = h;
    this.tell();
  }
  take(v, n) {
    const { w, h, have } = this.strip;
    this.sheet.getContext('2d').drawImage(v, n * w, 0, w, h);
    have[n] = true;
    this.tell();
  }
  /** The film goes by: a stretch that has no picture yet takes this one. */
  pass(v) {
    this.meet(v);
    if (!this.strip || v.seeking || v.readyState < 2) return;
    const n = Math.min(this.strip.n - 1, Math.floor((v.currentTime / this.seconds) * this.strip.n));
    if (!this.strip.have[n]) this.take(v, n);
  }
}

/* ---------- the looks ---------- */

const ICONS = {
  play: '<path d="M7.5 4.6v14.8c0 .9 1 1.5 1.8 1l11.6-7.4c.7-.5.7-1.5 0-2L9.3 3.6c-.8-.5-1.8.1-1.8 1z"/>',
  pause:
    '<path d="M7.9 4h1.7c.9 0 1.6.7 1.6 1.6v12.8c0 .9-.7 1.6-1.6 1.6H7.9c-.9 0-1.6-.7-1.6-1.6V5.6C6.3 4.7 7 4 7.9 4zm6.5 0h1.7c.9 0 1.6.7 1.6 1.6v12.8c0 .9-.7 1.6-1.6 1.6h-1.7c-.9 0-1.6-.7-1.6-1.6V5.6c0-.9.7-1.6 1.6-1.6z"/>',
  again:
    '<path d="M12 5.2V2.4c0-.6-.7-.9-1.1-.5L6.7 5.9c-.3.3-.3.7 0 1l4.2 4c.4.4 1.1.1 1.1-.5V7.5a5.7 5.7 0 1 1-5.6 6.7c-.1-.6-.6-1-1.2-1-.7 0-1.3.6-1.1 1.3A8 8 0 1 0 12 5.2z"/>',
  sound:
    '<path d="M11.3 4.7 7 8.3H4.2C3.5 8.3 3 8.8 3 9.5v5c0 .7.5 1.2 1.2 1.2H7l4.3 3.6c.7.5 1.7.1 1.7-.8v-13c0-.9-1-1.4-1.7-.8zM16 8.5a1 1 0 0 1 1.4 0 5 5 0 0 1 0 7 1 1 0 0 1-1.4-1.4 3 3 0 0 0 0-4.2 1 1 0 0 1 0-1.4zm2.7-2.7a1 1 0 0 1 1.4 0 8.8 8.8 0 0 1 0 12.4 1 1 0 0 1-1.4-1.4 6.8 6.8 0 0 0 0-9.6 1 1 0 0 1 0-1.4z"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS[name]}</svg>`;

const LOOKS = `
  :host {
    --_ground: var(--flick-ground, #fff);
    --_ink: var(--flick-ink, #1d1d20);
    --_soft: var(--flick-soft, #66666c);
    --_line: var(--flick-line, #dcdce0);
    --_accent: var(--flick-accent, #e5476d);
    --_on: var(--flick-on-accent, #fff);
    --_empty: var(--flick-empty, #ececef);
    --_h: var(--flick-strip-height, 58px);
    --_wide: var(--flick-strip-width, 680px);
    --_gutter: var(--flick-gutter, 0px);
    --_gap: var(--flick-gap, 10px);
    --_round: var(--flick-radius, 0px);
    display: block;
    position: relative;
    color: var(--_ink);
    font: 500 15px/1.2 var(--flick-font, system-ui, -apple-system, sans-serif);
    -webkit-tap-highlight-color: transparent;
    -webkit-text-size-adjust: 100%;
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }
  /* a page that says it is dark (color-scheme) gets a dark one, unless it says otherwise */
  @supports (color: light-dark(#fff, #000)) {
    :host {
      --_ground: var(--flick-ground, light-dark(#fff, #212025));
      --_ink: var(--flick-ink, light-dark(#1d1d20, #f4f3f6));
      --_soft: var(--flick-soft, light-dark(#66666c, #a9a8b0));
      --_line: var(--flick-line, light-dark(#dcdce0, #403f47));
      --_empty: var(--flick-empty, light-dark(#ececef, #2b2a30));
    }
  }
  :host([hidden]) {
    display: none;
  }
  :host([fill]) {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
  }
  * {
    box-sizing: border-box;
  }
  button {
    font: inherit;
    color: inherit;
    background: none;
    border: 0;
    margin: 0;
    padding: 0;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  svg {
    display: block;
    width: 24px;
    height: 24px;
  }
  [hidden] {
    display: none !important;
  }
  :focus {
    outline: 0;
  }
  :focus-visible {
    outline: 3px solid var(--_accent);
    outline-offset: 2px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* the picture: exactly its own shape, in whatever box it is given, from before it starts */
  .stage {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 0;
  }
  :host([fill]) .stage {
    flex: 1 1 0;
    container-type: size;
  }
  .frame {
    /* no higher than leaves the strip on the screen as well */
    --_most: var(--flick-max-height, calc(100vh - var(--_h) - var(--_gap) - var(--_row, 0px) - 24px));
    position: relative;
    overflow: hidden;
    width: 100%;
    aspect-ratio: var(--_r, 0.5625);
    max-height: var(--_most);
    border-radius: var(--_round);
    background-color: var(--_empty);
    cursor: pointer;
    touch-action: manipulation;
  }
  :host(:not([fill])) .frame {
    width: min(100%, var(--_most) * var(--_r, 0.5625));
  }
  :host([fill]) .frame {
    width: min(100cqw, 100cqh * var(--_r, 0.5625));
    max-height: none;
  }
  @supports (height: 1svh) {
    .frame {
      --_most: var(--flick-max-height, calc(100svh - var(--_h) - var(--_gap) - var(--_row, 0px) - 24px));
    }
  }
  @supports not (width: 1cqw) {
    :host([fill]) .frame {
      width: 100%;
      height: 100%;
      aspect-ratio: auto;
      background-color: transparent;
    }
    :host([fill]) .frame > * {
      object-fit: contain !important;
    }
  }
  .frame > img,
  .frame > video,
  .frame > canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
    -webkit-user-drag: none;
  }
  .frame > canvas {
    opacity: 0;
    transition: opacity 0.16s;
    filter: blur(4px);
    transform: scale(1.03);
  }
  .frame > canvas.sharp {
    filter: none;
    transform: none;
  }
  .frame > canvas.on {
    opacity: 1;
    transition: none;
  }

  /* something is on its way: light goes over the picture. Never a grey layer */
  .light {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.2s;
  }
  .light::before {
    content: "";
    position: absolute;
    inset: 0 -60%;
    background-image: linear-gradient(
      105deg,
      rgb(255 255 255 / 0) 38%,
      rgb(255 255 255 / 0.42) 50%,
      rgb(255 255 255 / 0) 62%
    );
    transform: translateX(-60%);
  }
  [data-busy] .light {
    opacity: 1;
  }
  [data-busy] .light::before {
    animation: flick-light 1.25s linear infinite;
  }
  @keyframes flick-light {
    to {
      transform: translateX(60%);
    }
  }

  /* the button in the middle, before the first time and at the end; words over the picture stand on a ground of their
     own */
  .big {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 82px;
    height: 82px;
    margin: -41px 0 0 -41px;
    border-radius: 50%;
    background-color: var(--_ground);
    color: var(--_ink);
    display: grid;
    place-items: center;
    box-shadow: 0 4px 18px rgb(0 0 0 / 0.24);
    transition:
      transform 0.18s cubic-bezier(0.3, 1.4, 0.5, 1),
      opacity 0.14s;
  }
  .big svg {
    width: 40px;
    height: 40px;
  }
  .big.off {
    opacity: 0;
    transform: scale(0.7);
    pointer-events: none;
  }
  .big:active {
    transform: scale(0.93);
  }
  .pulse {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 74px;
    height: 74px;
    margin: -37px 0 0 -37px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background-color: var(--_ground);
    color: var(--_ink);
    pointer-events: none;
    opacity: 0;
  }
  .pulse svg {
    width: 34px;
    height: 34px;
  }
  .pulse.on {
    animation: flick-pulse 0.5s cubic-bezier(0.2, 0.7, 0.3, 1);
  }
  @keyframes flick-pulse {
    0% {
      opacity: 0.95;
      transform: scale(0.82);
    }
    45% {
      opacity: 0.95;
      transform: none;
    }
    100% {
      opacity: 0;
      transform: scale(1.12);
    }
  }
  .says {
    position: absolute;
    left: 50%;
    bottom: 14px;
    transform: translate(-50%, 8px);
    display: flex;
    align-items: center;
    gap: 10px;
    width: max-content;
    max-width: calc(100% - 20px);
    min-height: 36px;
    margin: 0;
    padding: 7px 16px;
    border-radius: 18px;
    background-color: var(--_ground);
    color: var(--_ink);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    white-space: nowrap;
    box-shadow: 0 2px 12px rgb(0 0 0 / 0.2);
    opacity: 0;
    pointer-events: none;
    transition:
      opacity 0.16s,
      transform 0.2s;
  }
  .says.on {
    opacity: 1;
    transform: translate(-50%, 0);
  }
  .says.can {
    pointer-events: auto;
    white-space: normal;
    flex-wrap: wrap;
    justify-content: center;
    padding: 8px 8px 8px 16px;
    border-radius: 26px;
  }
  .says.can span {
    flex: 1 1 9em;
    text-align: center;
    text-wrap: balance;
  } /* narrower than that, and the button goes under the words */
  .says button {
    flex: 0 0 auto;
    min-height: 36px;
    padding: 0 14px;
    border-radius: 18px;
    background-color: var(--_accent);
    color: var(--_on);
    font-weight: 650;
  }
  .ear {
    position: absolute;
    left: 10px;
    top: 10px;
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 15px 0 11px;
    border-radius: 20px;
    background-color: var(--_ground);
    color: var(--_ink);
    font-weight: 600;
    box-shadow: 0 2px 12px rgb(0 0 0 / 0.2);
  }

  /* the strip: the whole video at a glance, and the one place to drag */
  .bar {
    display: flex;
    align-items: stretch;
    gap: 8px;
    width: calc(100% - 2 * var(--_gutter));
    max-width: var(--_wide);
    height: var(--_h);
    margin: var(--_gap) auto 0;
    flex: 0 0 auto;
  }
  .toggle {
    flex: 0 0 46px;
    display: grid;
    place-items: center;
    border-radius: 10px;
    background-color: var(--_ground);
    box-shadow: inset 0 0 0 1px var(--_line);
    color: var(--_ink);
  }
  .toggle:active {
    transform: scale(0.95);
  }
  .toggle svg {
    width: 26px;
    height: 26px;
  }
  .strip {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    touch-action: none;
    cursor: pointer;
    border-radius: 10px;
  }
  .film {
    position: absolute;
    inset: 0;
    overflow: hidden;
    border-radius: 10px;
    background-color: var(--_empty);
  }
  .film canvas {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
  }
  .veil {
    position: absolute;
    top: 0;
    bottom: 0;
    overflow: hidden;
    transition:
      left 0.22s linear,
      width 0.22s linear,
      opacity 0.25s;
  }
  .veil::before {
    content: "";
    position: absolute;
    inset: 0;
    background-color: var(--_ground);
    opacity: 0.68;
  }
  .veil::after {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 220px;
    background-image: linear-gradient(100deg, rgb(255 255 255 / 0), rgb(255 255 255 / 0.85) 50%, rgb(255 255 255 / 0));
    animation: flick-come 1.5s linear infinite;
  }
  .veil.calm::after {
    animation: none;
    opacity: 0;
  }
  @keyframes flick-come {
    from {
      transform: translateX(-230px);
    }
    to {
      transform: translateX(var(--_w, 400px));
    }
  }
  .mark {
    position: absolute;
    bottom: -7px;
    width: 8px;
    height: 8px;
    margin-left: -4px;
    border-radius: 50%;
    color: var(--_accent);
    background-color: currentColor;
    box-shadow: 0 0 0 1.5px var(--_ground);
    pointer-events: none;
    transition: transform 0.2s;
  }
  .mark.on {
    transform: scale(1.35);
  }
  /* this and the marks are coloured the way words are: what darkens a page on somebody's phone (Noir, Dark Reader)
     makes white grounds black, but leaves light words light */
  .head {
    position: absolute;
    left: 0;
    top: -5px;
    bottom: -5px;
    width: 6px;
    margin-left: -3px;
    border-radius: 3px;
    color: #fff;
    background-color: currentColor;
    box-shadow:
      0 0 0 1px rgb(0 0 0 / 0.28),
      0 1px 5px rgb(0 0 0 / 0.4);
    pointer-events: none;
    will-change: transform;
  }
  .dragging .head {
    width: 8px;
    margin-left: -4px;
  }
  .time {
    position: absolute;
    left: 0;
    bottom: calc(100% + 13px);
    display: block;
    padding: 6px 11px;
    border-radius: 15px;
    background-color: var(--_ground);
    color: var(--_ink);
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    box-shadow: 0 2px 12px rgb(0 0 0 / 0.24);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.12s;
    will-change: transform;
  }
  .dragging .time {
    opacity: 1;
  }

  /* the moments: a tap goes there */
  /* no wider than the player, however many there are, and whatever it stands in (width 0 is what a flex or grid item
     is measured by) */
  .moments {
    flex: 0 0 auto;
    width: 0;
    min-width: min(100%, var(--_wide) + 2 * var(--_gutter));
    display: flex;
    gap: 8px;
    margin: calc(var(--_gap) + 2px) auto 0;
    padding: 2px var(--_gutter);
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;
    overscroll-behavior-x: contain;
  }
  .moments::-webkit-scrollbar {
    display: none;
  }
  @media (hover: hover) and (pointer: fine) {
    .moments {
      flex-wrap: wrap;
      justify-content: center;
    }
  } /* a mouse has no way to push a row sideways */
  .moment {
    position: relative;
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 40px;
    padding: 0 15px;
    border-radius: 20px;
    overflow: hidden;
    background-color: var(--_ground);
    color: var(--_ink);
    box-shadow: inset 0 0 0 1px var(--_line);
    white-space: nowrap;
    transition:
      background-color 0.15s,
      color 0.15s;
  }
  .moment > * {
    position: relative;
  }
  .moment b {
    font: var(--flick-moment-font, inherit);
    font-weight: 600;
  }
  .moment i {
    font-style: normal;
    font-variant-numeric: tabular-nums;
    font-size: 13px;
    color: var(--_soft);
  }
  .moment.on {
    background-color: var(--_accent);
    color: var(--_on);
    box-shadow: none;
  }
  .moment.on i {
    color: inherit;
  }
  .moment.busy::before {
    content: "";
    position: absolute;
    inset: 0 -60%;
    background-image: linear-gradient(
      105deg,
      rgb(255 255 255 / 0) 36%,
      rgb(255 255 255 / 0.75) 50%,
      rgb(255 255 255 / 0) 64%
    );
    animation: flick-light 1s linear infinite;
  }
  .moment:active {
    transform: scale(0.97);
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation: none !important;
      transition: none !important;
    }
    .light::before {
      display: none;
    }
    .veil::after,
    .moment.busy::before {
      display: none;
    }
    .moment.busy {
      box-shadow: inset 0 0 0 3px var(--_accent);
    }
  }
`;
let sheet = null;
const dress = root => {
  try {
    if (!sheet) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(LOOKS);
    }
    root.adoptedStyleSheets = [sheet];
  } catch {
    const s = document.createElement('style');
    s.textContent = LOOKS;
    root.append(s);
  }
};
const INSIDE = `
  <div class="stage" part="stage">
    <div class="frame" part="frame">
      <img alt="" part="first" draggable="false" hidden>
      <canvas></canvas>
      <div class="light"></div>
      <button class="big" part="big" type="button">${icon('play')}</button>
      <div class="pulse"></div>
      <button class="ear" part="sound" type="button" hidden>${icon('sound')}<span></span></button>
      <p class="says" part="says"><span></span><button type="button" hidden></button></p>
    </div>
  </div>
  <div class="bar" part="bar">
    <button class="toggle" part="toggle" type="button">${icon('play')}</button>
    <div class="strip" part="strip" role="slider" tabindex="0" aria-valuemin="0">
      <div class="film" part="film"><canvas></canvas></div>
      <div class="marks"></div>
      <i class="head" part="head"></i>
      <span class="time" part="time" aria-hidden="true"></span>
    </div>
  </div>
  <div class="moments" part="moments" role="group" hidden></div>
  <p class="sr" role="status"></p>`.replace(/>\s+</g, '><');

/* ---------- the element ---------- */

const RUN_UP = 1; // a moment begins to play this long before it, so the eye is ready
/** The moment that is meant: one of the list, one just like it, or its label. */
const meant = (list, m) =>
  list.includes(m)
    ? m
    : list.find(x => (m && typeof m === 'object' ? x.at === m.at && x.label === m.label : x.label === m)) || null;
/** Where it begins when nobody says where: its `start`, a second ("0:14" is one too) or a moment (it, or its label). */
const begins = ({ start }, list, runUp = RUN_UP) => {
  const at = typeof start === 'string' && /^[\d:.]+$/.test(start) ? seconds(start) : start,
    m = at == null || isFinite(at) ? null : meant(list, at);
  return { t: m ? Math.max(0, m.at - runUp) : Math.max(0, +at || 0), moment: m };
};
const SOON = 330; // a wait shorter than this needs no words: the light and the button have shown it

const NEAR =
  HERE && 'IntersectionObserver' in self
    ? new IntersectionObserver(
        es => {
          for (const e of es) e.target._seenBy(e.isIntersecting, e.intersectionRatio);
          cue();
        },
        { rootMargin: '150px', threshold: [0, 0.5, 0.75, 1] },
      )
    : null;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The players that begin by themselves (`autoplay`), and how much of each is in view. */
const stage = new Map();
/** The one that is seen best plays, silently until somebody asks for sound; one that somebody chose is left alone. */
const cue = () => {
  const on = film.owner;
  if (!stage.size || calm() || (on && on._wish && !on._byItself)) return;
  if (on && on._wish && stage.get(on) >= 0.5) return;
  if (on && on._wish) {
    on.pause();
    on._byItself = true; // it goes on when it is back
  }
  const [best, share] = [...stage].reduce((a, b) => (b[1] > a[1] ? b : a));
  if (share < 0.5 || !(best._rests() || best._byItself)) return;
  best._byItself = best._mute = true;
  best._play();
};

class Player extends (HERE ? HTMLElement : class {}) {
  static observedAttributes = 'src plain poster first strip width height seconds moments start label muted'.split(' ');
  /** The words, for every player. */
  static words = words;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = INSIDE;
    dress(root);
    const $ = q => root.querySelector(q);
    Object.assign(this, {
      _frame: $('.frame'),
      _firstEl: $('.frame > img'),
      _stillEl: $('.frame > canvas'),
      _big: $('.big'),
      _pulse: $('.pulse'),
      _ear: $('.ear'),
      _says: $('.says'),
      _bar: $('.bar'),
      _toggle: $('.toggle'),
      _strip: $('.strip'),
      _film: $('.film'),
      _filmCanvas: $('.film canvas'),
      _marks: $('.marks'),
      _head: $('.head'),
      _time: $('.time'),
      _moments: $('.moments'),
      _sr: $('.sr'),
    });
    this._given = {}; // what it was given, see `video`
    // its moments, in order, each with the button (_chips) and the dot on the strip (_dots) that is its own
    this._list = [];
    this._chips = [];
    this._dots = [];
    this._lit = null; // the moment whose button is lit
    this._litBusy = false; // and whether it is still on the way there
    this._w = 0; // the strip, in points
    this._mute = false; // without sound, because the page or the phone wants it so
    this._until = []; // whoever waits for play() to have come to something
    this._state = 'rest'; // what `state` says
    this._reset();
    this._frame.addEventListener('click', e => {
      if (e.composedPath().some(x => x === this._says || x === this._ear)) return;
      this._wish && !this._over ? this._tapPause() : this.play();
    });
    this._ear.addEventListener('click', () => {
      film.loud = true; // whoever wants to hear one wants to hear the next one too
      this.muted = false;
      if (film.owner === this && this._wish) this._run();
    });
    this._says.lastElementChild.addEventListener('click', () => this._retry());
    this._toggle.addEventListener('click', () => this.toggle());
    this._moments.addEventListener('click', e => {
      const chip = e.target.closest('.moment');
      if (chip) this.go(this._list[this._chips.indexOf(chip)]);
    });
    const s = this._strip;
    s.addEventListener('pointerdown', e => this._down(e));
    s.addEventListener('pointermove', e => this._move(e));
    s.addEventListener('pointerup', e => this._up(e));
    s.addEventListener('pointercancel', e => this._up(e, true));
    s.addEventListener('lostpointercapture', e => this._up(e, true));
    s.addEventListener('keydown', e => this._key(e));
    // whoever holds this player may have gestures of their own (a push to the next one, a pull to close): a finger
    // on the strip is only ever for the strip
    for (const e of [
      'pointerdown',
      'pointermove',
      'pointerup',
      'touchstart',
      'touchmove',
      'touchend',
      'touchcancel',
      'mousedown',
      'wheel',
    ])
      s.addEventListener(e, x => x.stopPropagation(), { passive: true });
    // An iPhone counts only these as a tap, not the pointerup before
    for (const e of ['touchend', 'click']) s.addEventListener(e, () => this._allowed());
    s.addEventListener('contextmenu', e => e.preventDefault());
    this._eye = (what, n, more) => this._came(what, n, more); // hears what the network says about this film's pieces
    this._look_again = () => this._scouted(); // and what a look through an ordinary file has found
  }
  _reset() {
    Object.assign(this, {
      _wish: false, // it is meant to play. Whether it does is another matter
      _over: false, // it has come to its end
      _t: this._starts().t, // where it is, or is going to
      _aim: null, // the place it is going to, or waits at, until the picture of it is on the screen
      _drag: null, // the finger on the strip
      _feed: null, // what gives the <video> its data, while this player has it
      _bad: null, // it can't be played
      _loose: false, // it was played, and stands still because of somebody else: a call, another player
      _byItself: false, // it began by itself
      _went: null, // the moment it was sent to: lit from its run-up on
      _told: null, // the moment the page was told of last
      _faults: 0, // how often it had to begin again
      _nudged: 0, // how often it was pushed since it stands still
      _turns: 0, // and how often it was sent to its place again
    });
  }
  /** Never played, or stopped: it stands where it will begin. */
  _rests() {
    return !(this._feed || this._loose || this._over || this._bad || this._drag);
  }
  _starts() {
    const { t, moment } = begins(this._given, this._list, this._runUp());
    return { t: Math.min(t, Math.max(0, (this.seconds || Infinity) - 0.3)), moment };
  }
  _runUp() {
    return this.hasAttribute('run-up') ? +this.getAttribute('run-up') : RUN_UP;
  }

  /* ----- what it is given ----- */

  /** Everything at once: { src, poster, width, height, seconds, moments, start, label, credentials }, and in place of
   *  src its parts, when they lie elsewhere: { index, base, plain, first, strip }. The same video once more changes
   *  nothing. */
  get video() {
    return this._video || {};
  }
  set video(v) {
    v = v || {};
    const same = JSON.stringify(v);
    if (same === this._same) return;
    this._same = same;
    this._video = v;
    if (this._feed || this._wish) this.stop();
    this._store && this._store.eyes.delete(this._eye);
    this._scout && this._scout.eyes.delete(this._look_again);
    this._given = v = taken(v);
    this._store = this._scout = this._sheet = this._sheetAsked = null;
    this._drawn = '';
    this._firstOnly = this._known = false;
    this._list = [];
    this._reset();
    this._still(null);
    if (v.index) {
      try {
        this._store = Store.of(v);
        this._store.eyes.add(this._eye);
      } catch (e) {
        this._note('fault', { what: 'index', why: String(e.message || e) });
        this._store = null;
      }
    } else if (v.plain) {
      this._scout = Scout.of(v.plain, this._starts().t);
      this._scout.eyes.add(this._look_again);
    }
    this._setMoments(v.moments);
    this._know();
    this._paint();
    if (this._near) this._ready();
  }
  attributeChangedCallback(name) {
    if (name === 'muted') return void (this.muted = this.hasAttribute('muted'));
    // several at once are read once, when all of them are there
    this._later ||= Promise.resolve().then(() => {
      this._later = null;
      const v = {};
      for (const n of Player.observedAttributes)
        if (n !== 'muted' && this.hasAttribute(n))
          v[n] = /^(width|height|seconds)$/.test(n) ? +this.getAttribute(n) : this.getAttribute(n);
      if (v.moments == null && this._ownMoments) v.moments = this._ownMoments;
      this.video = v;
    });
  }
  /** Its moments: [{ at, to, label }], in seconds, or in words ("0:14 the candles | 0:21 a kiss"). They can come
   *  later than the video. */
  get moments() {
    return this._list;
  }
  set moments(list) {
    this._ownMoments = list;
    if (JSON.stringify(listed(list)) === JSON.stringify(this._given.moments || [])) return;
    this._given = { ...this._given, moments: listed(list) };
    this._setMoments(this._given.moments);
    this._paint();
  }

  /* what a <video> has as well, under the same names */
  get src() {
    return this.getAttribute('src') ?? '';
  }
  set src(address) {
    address == null ? this.removeAttribute('src') : this.setAttribute('src', address);
  }
  get poster() {
    return this.getAttribute('poster') ?? '';
  }
  set poster(address) {
    address == null ? this.removeAttribute('poster') : this.setAttribute('poster', address);
  }
  get currentTime() {
    return film.owner === this && this._feed && !this._aim && !this._drag ? film.video.currentTime : this._t;
  }
  set currentTime(t) {
    t = Math.max(0, +t || 0);
    if (this._wish || (film.owner === this && this._feed)) return void this.jump(t, { stay: true });
    if (this._rests()) this._given = { ...this._given, start: t }; // never played yet: from there it will begin
    this._over = false;
    this._t = Math.min(t, this.seconds || Infinity);
    this._still(this._t > 0.2 ? this._t : null);
    this._place();
    this._paint();
  }
  get duration() {
    return this.seconds || NaN;
  }
  get paused() {
    return !this._wish;
  }
  get ended() {
    return this._over;
  }
  get muted() {
    return film.owner === this && this._feed ? film.video.muted : this._mute;
  }
  set muted(on) {
    this._mute = !!on;
    if (film.owner === this && this._feed) film.video.muted = this._mute;
    this._paint();
  }

  get words() {
    return this._words || (this._words = { ...words });
  }
  set words(w) {
    this._words = { ...words, ...w };
    this._icon = this._saidAt = null; // so that they are said anew
    this._setMoments(this._given.moments);
    this._know();
    this._paint();
  }
  _word(name, ...a) {
    const w = (this._words || words)[name];
    return typeof w === 'function' ? w(...a) : w;
  }
  /** How long it is, in seconds. */
  get seconds() {
    const i = this._store && this._store.index;
    return (
      (i ? i.seconds : this._given.seconds || (this._scout && this._scout.seconds)) ||
      (film.owner === this && isFinite(film.video.duration) ? film.video.duration : 0) ||
      0
    );
  }
  /** Where it is, in seconds. */
  get at() {
    return this._t;
  }
  /** rest, play, pause, wait, drag, end or trouble. */
  get state() {
    return this._state;
  }

  /** Its shape, first picture and strip, as far as anybody knows: the index, whoever gave it the video, or a look at
   *  it. */
  _know() {
    const g = this._given,
      i = this._store && this._store.index,
      seen = this._scout || {},
      w = i ? i.w : g.width || seen.w,
      h = i ? i.h : g.height || seen.h;
    if (w && h) this._frame.style.setProperty('--_r', (w / h).toFixed(5));
    const first = g.first || (i && i.first && this._store.beside(i.first)),
      img = this._firstEl;
    if (first && img.dataset.of !== first) {
      img.dataset.of = first;
      img.src = first;
      img.hidden = false;
    } else if (!first) {
      img.hidden = true;
      img.removeAttribute('src');
      delete img.dataset.of;
    }
    const s =
      g.strip && typeof g.strip === 'object'
        ? g.strip
        : i && i.strip
          ? { ...i.strip, src: typeof g.strip === 'string' ? g.strip : this._store.beside(i.strip.src) }
          : seen.strip;
    this._stripIs = s || null;
    this._strip.setAttribute('aria-label', this._word('place'));
    this._strip.setAttribute('aria-valuemax', Math.round(this.seconds));
    this._moments.setAttribute('aria-label', this._word('moments'));
    if (g.label) {
      this.setAttribute('role', 'group');
      this.setAttribute('aria-label', g.label);
    }
    if (this._rests()) this._t = this._starts().t;
    this._place(true);
    if (this.seconds && !this._known) {
      this._known = true;
      this._tell('loadedmetadata');
      this._tell('durationchange');
    }
  }
  _setMoments(list) {
    this._list = list
      .map(m => ({ ...m, at: seconds(m && m.at), ...(m && m.to != null && { to: seconds(m.to) }) }))
      .filter(m => isFinite(m.at))
      .sort((a, b) => a.at - b.at);
    this._list.forEach((m, k) => {
      const next = this._list[k + 1];
      m._to = m.to || Math.min(next ? Math.max(next.at, m.at + 1) : Infinity, m.at + 4);
    });
    this._moments.hidden = !this._list.length;
    this._frame.style.setProperty('--_row', this._list.length ? '56px' : '0px');
    this._lit = null;
    this._chips = this._list.map(m => {
      const b = document.createElement('button'),
        w = document.createElement('b'),
        t = document.createElement('i');
      b.className = 'moment';
      b.type = 'button';
      b.setAttribute('part', 'moment');
      w.textContent = m.label;
      t.textContent = clock(Math.round(m.at));
      b.append(w, t);
      return b;
    });
    this._moments.replaceChildren(...this._chips);
    if (this._rests()) this._t = this._starts().t;
    this._dots = this._list.map(() => {
      const i = document.createElement('i');
      i.className = 'mark';
      i.setAttribute('part', 'mark');
      return i;
    });
    this._marks.replaceChildren(...this._dots);
    this._place(true);
  }

  /* ----- being on a page ----- */

  connectedCallback() {
    // what was set on it before this file had come
    for (const p of ['moments', 'words', 'video', 'src', 'poster', 'muted', 'loop', 'autoplay', 'fill'])
      if (Object.prototype.hasOwnProperty.call(this, p)) {
        const given = this[p];
        delete this[p];
        this[p] = given;
      }
    this._size ||= new ResizeObserver(() => this._resized());
    this._size.observe(this._film);
    if (NEAR) NEAR.observe(this);
    else {
      this._seenBy(true, 1);
      cue();
    }
    this._toggleLook();
    this._paint();
  }
  disconnectedCallback() {
    queueMicrotask(() => {
      if (this.isConnected) return;
      NEAR && NEAR.unobserve(this);
      stage.delete(this);
      this._size.disconnect();
      this._near = false;
      if (film.owner === this) this.stop();
    });
  }
  _resized() {
    this._w = this._film.clientWidth;
    this._h = this._film.clientHeight;
    this._film.style.setProperty('--_w', this._w + 'px');
    this._draw();
    this._place(true);
    if (this._rests() && this._lit) this._bring(this._lit, false, true);
  }
  _seenBy(near, share) {
    this._near = near;
    this.autoplay ? stage.set(this, near ? share : 0) : stage.delete(this);
    if (!near) return;
    this._ready();
    if (share >= 0.5 && this._eager() > 1 && this._store)
      this._store.ready().then(
        () => {
          if (this._near && !this._feed) this.ahead(1);
        },
        () => {},
      );
  }
  /** How much may be fetched before anybody taps (`preload`): 2 its beginning as well, 1 what it takes to look right,
   *  0 as little as can be. */
  _eager() {
    const said = this.getAttribute('preload');
    return said === 'none' || (navigator.connection && navigator.connection.saveData) ? 0 : said === 'metadata' ? 1 : 2;
  }
  /** What it takes to look right: small, and there before anybody taps. */
  _ready() {
    if (this._store && !this._store.index)
      this._store.ready().then(
        s => {
          if (s === this._store) {
            this._know();
            this._strips();
            this._paint();
          }
        },
        e => {
          this._firstOnly = true;
          this._note('fault', { what: 'index', why: e.message });
          console.warn(`Flick: ${this._given.index} can't be read (${e.message}).`);
        },
      );
    if (this._scout) this._scout.look(this._eager());
    this._strips();
  }
  _strips() {
    const s = this._stripIs;
    if (this._scout && s === this._scout.strip) this._sheet = this._scout.sheet;
    if (!s || this._sheet || this._sheetAsked === s.src) return this._draw();
    this._sheetAsked = s.src;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (this._sheetAsked !== s.src) return;
      this._sheet = img;
      this._draw();
      if (this._stillAt != null) this._still(this._stillAt);
    };
    img.onerror = () => {
      if (this._sheetAsked === s.src) {
        this._sheetAsked = null;
        setTimeout(() => this._near && this._strips(), 4000);
      }
    };
    img.src = s.src;
  }
  /** Something more is known of an ordinary file. */
  _scouted() {
    this._know();
    this._strips();
    this._still(this._stillAt ?? null);
    this._paint();
  }
  /** Fetches what it will begin with (or what is at `from`) before anybody asks, in pieces of about a second. The one
   *  that plays always goes first. */
  ahead(pieces = 2, from) {
    if (!this._store) return;
    this._strips();
    this._store.ready().then(
      s => {
        if (s === this._store) line.soon(s, pieces, from ?? this._t);
      },
      () => {},
    );
  }
  /** The same for a video that has no player yet. */
  static ahead(video, pieces = 2, from) {
    const v = taken(video);
    if (!v.index) return;
    const s = Store.of(v);
    s.ready().then(
      () => {
        line.soon(s, pieces, from ?? begins(v, v.moments).t);
        if (s.index.strip) new Image().src = s.beside(s.index.strip.src);
      },
      () => {},
    );
  }

  /* ----- what it can be told ----- */

  /** Plays, from `at` when it is given. Inside a tap the first time, or a phone won't let it make a sound. The
   *  promise is kept when it plays, or when something else came of it. */
  play(at) {
    this._play(at);
    return new Promise(done => {
      this._until.push(done);
      this._paint();
    });
  }
  _play(at, moment = null) {
    const over = this._over,
      t = clamp(at != null ? at : over ? 0 : this._t, 0, Math.max(0, (this.seconds || Infinity) - 0.3));
    if (at == null && this._rests()) moment = this._starts().moment;
    this._wish = true;
    this._over = false;
    this._bad = null;
    this._clock = { what: this._feed ? 'jump' : 'start', since: now() };
    if (film.owner !== this || !this._feed) this._begin(t, moment);
    else if (at != null || over) this._aimAt(t, moment);
    this._run();
    this._paint();
  }
  pause() {
    this._wish = this._byItself = false;
    if (film.owner === this) film.video.pause();
    this._paint();
  }
  toggle() {
    this._wish && !this._over ? this._tapPause() : this.play();
  }
  /** Goes to a second and plays on from there (or stays still, when it was paused and `stay` is true). */
  jump(at, { stay = false, moment = null } = {}) {
    moment = meant(this._list, moment);
    if (stay && !this._wish && film.owner === this && this._feed) {
      this._over = false;
      this._clock = { what: 'jump', since: now() };
      this._aimAt(clamp(at, 0, this.seconds - 0.05), moment);
      return this._paint();
    }
    this._play(at, moment);
  }
  /** Goes to a moment: one of `moments`, or its label. */
  go(moment) {
    const m = meant(this._list, moment) || moment;
    if (m && isFinite(m.at)) this.jump(Math.max(0, m.at - this._runUp()), { moment: m });
  }
  /** Back to how it was before it was ever played. Lets go of the <video>. */
  stop() {
    const f = this._feed;
    if (film.owner === this) {
      film.owner = null;
      film.video.pause();
    }
    if (f) f.end();
    if (line.front === this._store) {
      line.front = null;
      line.sync(true);
    }
    clearInterval(this._beating);
    this._beating = 0;
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._reset();
    this._still(null);
    this._place();
    this._paint();
  }
  /** How it stands: for tests, and for a page that wants to know more than the events say. */
  facts() {
    const s = this._store,
      v = film.owner === this ? film.video : null;
    return {
      state: this._state,
      at: v && !this._aim && !this._drag ? v.currentTime : this._t,
      seconds: this.seconds,
      kind: this._feed ? this._feed.kind : null,
      here: this._here(),
      wish: this._wish,
      aim: this._aim && { ...this._aim, moment: this._aim.moment && this._aim.moment.label },
      pieces: s && s.index ? s.at.map((_, n) => +s.had(n).toFixed(2)) : null,
      fed: this._feed && this._feed.fed ? [...this._feed.fed].sort((a, b) => a - b) : null,
      says: this._says.classList.contains('on') ? this._says.firstElementChild.textContent : '',
      moment: this._lit && this._lit.label,
      paused: v && v.paused,
      ready: v && v.readyState,
      seeking: v && v.seeking,
      muted: v && v.muted,
    };
  }

  /* ----- starting, and going somewhere ----- */

  _begin(t, moment) {
    const v = film.take(this),
      g = this._given,
      i = this._store && this._store.index;
    this._loose = false;
    this._t = t;
    if (this._feed) this._feed.end();
    const plain = g.plain || (i && i.plain && this._store.beside(i.plain)),
      can = Pieces && this._store && !this._firstOnly && (!i || Pieces.isTypeSupported(i.type));
    v.muted = this._mute = this._mute && !(this._byItself && film.loud);
    v.defaultMuted = false;
    v.playbackRate = 1;
    if (can) {
      line.front = this._store;
      this._store.used = now();
      const feed = (this._feed = new Feed(v, this._store, (what, more) => {
        if (this._feed === feed) this._trouble(what, more);
      }));
      feed.runs = () =>
        this._wish && !this._drag && !this._over ? [this._aim ? this._aim.t : v.currentTime, this._enough()] : null;
      this._store.ready().then(
        s => {
          if (this._feed === feed) {
            this._know();
            this._strips();
            feed.want(this._drag ? this._drag.t : this._aim ? this._aim.t : this._t, true);
          }
        },
        () => {},
      );
    } else if (plain) {
      if (line.front) line.front = null;
      this._feed = new Plain(v, plain);
    } else {
      this._note('fault', { what: 'nothing to play' });
      return this._gone(
        g.index ? 'its pieces are of no use here, and there is no ordinary file beside them (plain)' : 'it has no src',
      );
    }
    this._aimAt(t, moment);
    if (!this._beating) this._beating = setInterval(() => this._beat(), 100);
  }
  /** Seconds in hand that are always enough to set off: few where that piece was here before anybody asked, more
   *  where it has just stood still. */
  _enough() {
    const a = this._aim;
    return (a && a.stall) || (this._stood && now() - this._stood.over < 8000) ? 2 : a && a.ready ? 0.6 : 1.2;
  }
  _memory(t) {
    const s = this._store;
    return !!s && !!s.index && !!s.here[s.piece(t)];
  }
  /** Something to see at once, the piece asked for first, and the <video> told where to go. */
  _aimAt(t, moment = null) {
    const v = film.video,
      here = this._feed.has(t, 0.1);
    this._aim = { t, moment, since: now(), here, first: !v.readyState, ready: this._memory(t) };
    this._t = t;
    this._moved = now();
    this._lastTime = -1;
    this._nudged = this._turns = 0;
    if (!here && !(this._aim.first && t < 0.2)) this._still(t);
    else if (here) this._soften(this._aim);
    this._feed.want(t, true);
    if (!v.readyState) this._later_t = t;
    else if (v.seeking || Math.abs(v.currentTime - t) > 0.004) v.currentTime = t;
    else this._aim.sought = now();
    this._look();
    this._place();
    this._raf || this._tick();
  }
  /** Even from memory it can take a fifth of a second (Safari, while it plays): then the strip's picture of that
   *  place is there meanwhile. */
  _soften(aim) {
    setTimeout(() => {
      if (this._aim === aim && !this._drag) this._still(aim.t);
    }, 45);
  }
  _run() {
    const v = film.video,
      p = v && film.owner === this && v.play();
    if (p)
      p.catch(e => {
        // A new place, or a pause, ends an earlier play(): nothing to say
        if (film.owner !== this || !this._wish || e.name !== 'NotAllowedError') return;
        if (!v.muted) {
          v.muted = true;
          this._note('fault', { what: 'no sound without a tap' });
          return this._run();
        }
        this._wish = false;
        this._loose = true;
        this._paint();
      });
  }
  /** Inside something the phone counts as a tap: what it refused a moment ago is asked for again. */
  _allowed() {
    const v = film.video;
    if (this._wish && film.owner === this && (v.paused || (v.muted && !this._mute))) {
      v.muted = this._mute;
      this._run();
    }
  }
  /** Tells when a picture is really on the screen. */
  _look() {
    const v = film.video;
    if (!v.requestVideoFrameCallback || this._looking) return;
    this._looking = true;
    v.requestVideoFrameCallback((_, m) => {
      this._looking = false;
      if (film.owner !== this) return;
      this._shown(m.mediaTime);
      if (this._aim || this._drag) this._look();
    });
  }
  _shown(t) {
    const v = film.video,
      a = this._aim;
    if (this._drag) return this._chased(t);
    if (a && !a.stall && !v.seeking && v.readyState >= 2 && t > a.t - 0.12 && t < a.t + 4) this._landed();
  }
  _landed() {
    const a = this._aim,
      c = this._clock;
    if (!a.stall && !this._rests()) this._tell('seeked');
    this._aim = null;
    this._still(null);
    this._moved = now();
    this._turns = 0;
    this._faults = Math.max(0, this._faults - 1);
    if (c && !a.stall) {
      this._note(c.what === 'start' ? 'began' : 'jumped', {
        took: Math.round(now() - c.since),
        to: +a.t.toFixed(2),
        here: a.here,
        kind: this._feed.kind,
        kbit: Math.round(line.rate * 8),
      });
      this._clock = null;
    }
    if (a.stall) this._stood = { since: a.since, over: now() };
    if (a.stall)
      this._note('went on', {
        after: Math.round(now() - a.since),
        at: +a.t.toFixed(2),
        kbit: Math.round(line.rate * 8),
      });
    this._paint();
    this._raf || this._tick();
  }
  _tapPause() {
    this.pause();
    this._pulse.innerHTML = icon('pause');
    this._pulse.classList.remove('on');
    void this._pulse.offsetWidth;
    this._pulse.classList.add('on');
  }
  /** The <video> goes to another player: its last picture stays, and it goes on from there when it is asked to. */
  _lose() {
    const v = film.video;
    if (v.readyState >= 2 && !this._aim) {
      this._t = v.currentTime;
      this._snap(v);
    } else if (this._t > 0.2) this._still(this._t);
    if (this._feed) this._feed.end();
    if (line.front === this._store) line.front = null;
    clearInterval(this._beating);
    this._beating = 0;
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._feed = null;
    this._aim = null;
    this._drag = null;
    this._wish = false;
    this._looking = false;
    this._loose = true;
    this._place();
    this._paint();
  }

  /* ----- what the <video> says ----- */

  _heard(e) {
    const v = film.video;
    if (e === 'loadedmetadata' && this._later_t != null) {
      const t = this._later_t;
      this._later_t = null;
      if (Math.abs(v.currentTime - t) > 0.01) v.currentTime = t;
    }
    if (e === 'loadedmetadata' && !this.seconds) this._place(true);
    if (e === 'loadedmetadata' && this._scout) this._scout.meet(v);
    if (e === 'playing') this._loose = false;
    if (e === 'volumechange') this._tell('volumechange');
    if (e === 'seeked' && this._drag) {
      this._look();
      if (!v.seeking) this._chased(v.currentTime);
    }
    if ((e === 'seeked' || e === 'loadeddata') && this._aim) this._aim.sought = now();
    if (
      e === 'pause' &&
      this._wish &&
      !this._drag &&
      !v.ended &&
      !this._aim &&
      v.readyState > 2 &&
      film.owner === this
    ) {
      this._wish = false;
      this._loose = true;
    } // somebody else paused it: a call, the phone itself
    if (e === 'ended' && !this._drag) this._end();
    if (e === 'error' && v.error && this._feed && !this._feed.dead)
      this._trouble('failed', { why: `the video itself: ${v.error.code} ${v.error.message || ''}` });
    if (e === 'progress' && this._feed && this._feed.kind === 'plain') this._place(true);
    this._paint();
  }
  _end() {
    this._t = this.seconds || film.video.currentTime;
    this._over = true;
    this._wish = false;
    this._aim = null;
    this._place();
    this._paint();
    if (this.hasAttribute('loop')) return this.play(0);
    this._say('flick-end', {});
  }
  /** What the line says about this video's pieces. */
  _came(what, n, more) {
    const mine = film.owner === this && this._feed;
    if (what === 'missed') {
      this._note('fault', { what: n < 0 ? 'index' : 'piece ' + n, ...more });
      // a file that isn't there, or is another one than the index speaks of: no fault of the line
      const not = more.status && more.status < 500 && more.status !== 408 && more.status !== 429;
      if (mine && ((not && more.tries > 1) || (more.size && more.tries > 2)))
        return this._trouble('failed', { why: `piece ${n} ${more.why}`, final: true });
    }
    if (mine) this._feed.pump();
    if (what === 'part' && now() - (this._heardPart || 0) < 90) return;
    this._heardPart = now();
    this._place(true);
    if (what !== 'part' && this._store.index)
      this._say('flick-here', { here: this._here(), bytes: this._store.bytes(), of: this._store.all });
  }
  /** Something is wrong with the pieces, not with the line: once more, and then the ordinary file. */
  _trouble(what, { why, final } = {}) {
    this._note('fault', { what, why });
    const t = this._drag ? this._drag.t : this._aim ? this._aim.t : film.video.currentTime || this._t,
      i = this._store && this._store.index,
      plain = this._given.plain || (i && i.plain);
    if (this._feed.kind === 'plain') return this._gone(why);
    if (final || ++this._faults > 2) {
      if (!plain) return this._gone(why);
      this._firstOnly = true;
    }
    const drag = this._drag;
    this._begin(t, this._aim && this._aim.moment);
    this._drag = drag;
    if (this._wish && !drag) this._run();
    this._paint();
  }
  /** It can't be played: that is said on the page, with a button to try again, and on the console with the reason. */
  _gone(why) {
    this._bad = 'gone';
    console.warn(`Flick can't play ${this._given.index || this._given.plain || 'a <flick-video>'}: ${why}`);
    this._paint();
  }
  _retry() {
    this._firstOnly = false;
    this._faults = 0;
    this._bad = null;
    this._feed && this._feed.end();
    this._feed = null;
    if (this._store) {
      this._store.tries = [];
      if (this._store.wake) this._store.wake();
    }
    line.hurry();
    this.play(this._t);
  }

  /** Ten times a second while it is in use: is it moving, and if it isn't, why not? */
  _beat() {
    const v = film.video,
      f = this._feed;
    if (film.owner !== this || !f) return;
    if (f.held) f.pump();
    const t = v.currentTime;
    if (Math.abs(t - this._lastTime) > 0.001) {
      this._lastTime = t;
      this._moved = now();
      if (this._aim && this._aim.stall && !v.seeking && v.readyState > 2 && t > this._aim.t + 0.12) this._landed();
    }
    if (this._aim && !this._aim.stall && !this._drag && !v.seeking && v.readyState >= 2) {
      // the picture itself says when it is there (_shown). Where it can't, or it was there already:
      const { t: to, sought } = this._aim;
      if ((!v.paused && t > to + 0.05 && t < to + 4) || (sought && now() - sought > (v.paused ? 120 : 800)))
        this._landed();
    }
    const still = now() - this._moved,
      a = this._aim;
    if (still <= 900) this._nudged = 0;
    if (!this._drag && !a && !this._over)
      f.kind === 'pieces' && this._store.index && this._store.focus !== this._store.piece(t) && f.want(t);
    if (this._wish && !this._drag && !this._over && !document.hidden) {
      const near = this.seconds && t > this.seconds - 0.25;
      if (!a && still > 260 && near) return this._end();
      // A line that only just carries it: one wait, not a flicker of many
      const again = this._stood && now() - this._stood.over < 1000;
      if (!a && still > (again ? 120 : v.readyState < 3 || !f.has(t, 0.35) ? 260 : 600)) {
        this._aim = { t, since: again ? this._stood.since : this._moved, stall: true };
        f.want(t, true);
        this._paint();
      } else if (still > 900 && f.has(a ? a.t : t, 0.3)) {
        // everything it needs is here, and it stands still
        const beats = ++this._nudged,
          // A push begins the jump again, so each time it gets twice as long as before: a slow phone has to be able
          // to finish one
          turn = this._turns;
        if (beats === 1) {
          this._note('fault', {
            what: 'stood still',
            at: +t.toFixed(2),
            ready: v.readyState,
            seeking: v.seeking,
            paused: v.paused,
          });
          this._run();
        } else if (beats === 8 << turn) {
          if (turn > 1) return this._trouble('stood still for good', { why: `ready ${v.readyState}` });
          this._turns++;
          this._nudged = 0;
          this._moved = now();
          v.currentTime = (a ? a.t : t) + 0.03;
          this._run();
        }
      }
    }
    if (a || this._drag || this._bad) this._paint();
  }

  /* ----- a finger on the strip ----- */

  _x(e) {
    const r = this._film.getBoundingClientRect();
    return {
      x: e.clientX - r.left,
      y: e.clientY < r.top ? r.top - e.clientY : e.clientY > r.bottom ? e.clientY - r.bottom : 0,
      w: r.width || 1,
    };
  }
  _down(e) {
    if (e.button || this._drag || (!this.seconds && !this._given.seconds && !this._store)) return;
    try {
      this._strip.setPointerCapture(e.pointerId);
    } catch {
      /* a made-up finger, in a test */
    }
    const { x, w } = this._x(e),
      t = clamp(x / w, 0, 1) * this.seconds;
    this._over = false;
    this._bad = null;
    this._byItself = false;
    this._drag = { id: e.pointerId, x, pos: clamp(x, 0, w), t, since: now(), seeks: 0, spent: 0 };
    if (film.owner !== this || !this._feed) {
      this._begin(t);
    } else film.video.pause();
    this._aim = null;
    this._strip.classList.add('dragging');
    this._to(t);
  }
  _move(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    const { x, y, w } = this._x(e),
      fine = y > 150 ? 0.2 : y > 80 ? 0.45 : 1; // the further away from the strip, the finer
    d.pos = fine === 1 && !d.fine ? clamp(x, 0, w) : clamp(d.pos + (x - d.x) * fine, 0, w);
    d.fine = fine < 1 || (d.fine && Math.abs(d.pos - x) > 6);
    d.x = x;
    this._to((d.pos / w) * this.seconds);
  }
  _up(e, off) {
    const d = this._drag;
    if (!d || (e && e.pointerId !== d.id)) return;
    this._strip.classList.remove('dragging');
    this._drag = null;
    clearTimeout(this._rest);
    if (d.seeks)
      this._note('dragged', {
        ms: Math.round(now() - d.since),
        pictures: d.seeks,
        each: Math.round(d.spent / d.seeks),
      });
    this._clock = { what: 'jump', since: now() };
    this._wish = true;
    this._over = false;
    if (film.owner !== this || !this._feed) return this._play(d.t);
    const t = Math.min(d.t, this.seconds - 0.3),
      v = film.video;
    this._aimAt(Math.abs(v.currentTime - t) < 0.02 && !v.seeking ? v.currentTime : Math.max(0, t));
    this._run();
    this._paint();
  }
  /** The finger is at t: the head goes there now, the picture as fast as the phone can. */
  _to(t) {
    const d = this._drag;
    d.t = this._t = clamp(t, 0, Math.max(0, this.seconds - 0.03));
    this._place();
    this._chase();
    this._paint();
    clearTimeout(this._rest);
    this._rest = setTimeout(() => {
      if (this._drag === d && this._feed && !this._feed.has(d.t)) this._feed.want(d.t, true);
    }, 130);
  }
  _chase() {
    const d = this._drag,
      v = film.video,
      f = this._feed;
    if (!d || !f || film.owner !== this) return;
    if (!v.readyState || !f.has(d.t)) {
      this._still(d.t);
      f.want(d.t);
      d.busy = 0;
      return;
    }
    // This phone can't keep up: the strip's soft pictures follow the finger, the real one comes when it rests
    if (d.slow && Math.abs(v.currentTime - d.t) > 0.05) this._still(d.t);
    // One at a time; the next goes to wherever the finger is by then
    if (d.busy && now() - d.busy < 400) return;
    if (Math.abs(v.currentTime - d.t) < 0.008) {
      if (!v.seeking) this._still(null);
      return;
    }
    const began = (d.busy = now());
    d.asked = d.t;
    this._look();
    v.currentTime = d.t;
    setTimeout(() => {
      if (this._drag === d && d.busy === began) {
        d.slow = true;
        this._still(d.t);
      }
    }, 90);
  }
  /** The picture of t is on the screen, or the jump to it is done. */
  _chased(t) {
    const d = this._drag;
    if (d.busy && (t < d.asked - 0.15 || t > d.asked + 0.05)) return; // news of an earlier jump
    if (d.busy) {
      const took = now() - d.busy;
      d.seeks++;
      d.spent += took;
      d.busy = 0;
      if (took < 45) d.slow = false;
    }
    if (this._feed.has(d.t) && (!d.slow || Math.abs(film.video.currentTime - d.t) < 0.05)) this._still(null);
    this._chase();
  }
  _key(e) {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key],
      end = this.seconds;
    let t = null;
    if (by) t = this._t + by * (e.shiftKey ? 0.1 : 1);
    else if (e.key === 'Home') t = 0;
    else if (e.key === 'End') t = end - 0.5;
    if (t == null) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        this.toggle();
      }
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (film.owner !== this || !this._feed) {
      this._begin(clamp(t, 0, end));
      return this._paint();
    }
    this.jump(clamp(t, 0, Math.max(0, end - 0.05)), { stay: true });
  }

  /* ----- drawing ----- */

  /** The strip's little pictures, as many as fit. */
  _draw() {
    const s = this._stripIs,
      img = this._sheet,
      c = this._filmCanvas,
      w = this._w,
      h = this._h;
    if (!s || !img || !w || !h) return;
    const have = s.have && s.have.filter(Boolean).length, // one that is still being made: only what is there of it
      key = [w, h, s.src, devicePixelRatio, have].join();
    if (this._drawn === key) return;
    this._drawn = key;
    const k = Math.min(3, devicePixelRatio || 1),
      shape = Math.min(s.w / s.h, 0.8),
      many = Math.max(1, Math.round(w / (h * shape))),
      each = w / many,
      g = c.getContext('2d');
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    g.imageSmoothingQuality = 'high';
    for (let i = 0; i < many; i++) {
      const n = clamp(Math.floor(((i + 0.5) / many) * s.n), 0, s.n - 1),
        sx = (n % s.across) * s.w,
        sy = Math.floor(n / s.across) * s.h;
      const cut = Math.min(s.w, (s.h * each) / h),
        high = Math.min(s.h, (s.w * h) / each); // the middle of it, in the shape there is room for
      if (s.have && !s.have[n]) continue;
      g.drawImage(
        img,
        sx + (s.w - cut) / 2,
        sy + (s.h - high) / 2,
        cut,
        high,
        Math.round(i * each * k),
        0,
        Math.ceil(each * k),
        c.height,
      );
    }
  }
  /** A soft picture of that second, from the strip, while the real one isn't here. null takes it away. */
  _still(t) {
    const c = this._stillEl,
      s = this._stripIs,
      img = this._sheet,
      g = c.getContext('2d');
    this._stillAt = t;
    if (t == null) {
      // an ordinary file that nobody has a first picture of rests with the one that was found in it
      const first = !this._given.first && this._scout && this._scout.first,
        shows = !!first && this._rests() && this._t === this._scout.at;
      if (shows) {
        c.width = first.width;
        c.height = first.height;
        g.drawImage(first, 0, 0);
      }
      c.classList.toggle('sharp', shows);
      return void c.classList.toggle('on', shows);
    }
    if (!s || !img) return;
    const at = clamp((t / this.seconds) * s.n - 0.5, 0, s.n - 1),
      there = n => n < s.n && (!s.have || s.have[n]);
    let a = Math.floor(at),
      mix = at - a;
    if (!there(a) || !there(a + 1)) {
      a = there(a) ? a : a + 1;
      mix = 0;
    }
    if (!there(a)) return void c.classList.remove('on');
    if (c.width !== s.w || c.height !== s.h) {
      c.width = s.w;
      c.height = s.h;
    }
    const one = (n, alpha) => {
      g.globalAlpha = alpha;
      g.drawImage(img, (n % s.across) * s.w, Math.floor(n / s.across) * s.h, s.w, s.h, 0, 0, s.w, s.h);
    };
    one(a, 1);
    if (mix > 0.02) one(a + 1, mix);
    c.classList.remove('sharp');
    c.classList.add('on');
  }
  _snap(v) {
    try {
      const c = this._stillEl,
        k = Math.min(1, 720 / v.videoWidth);
      c.width = v.videoWidth * k;
      c.height = v.videoHeight * k;
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      c.classList.add('on', 'sharp');
      this._stillAt = null;
    } catch {
      /* the first picture is there */
    }
  }

  _here() {
    const s = this._store;
    if (s && s.index && (!this._feed || this._feed.kind === 'pieces')) return s.bytes() / s.all;
    if (film.owner !== this || !this.seconds) return 0;
    let sum = 0;
    const b = film.video.buffered;
    for (let i = 0; i < b.length; i++) sum += b.end(i) - b.start(i);
    return clamp(sum / this.seconds, 0, 1);
  }
  /** Where the head is, which moments are where, and with `all` what is here and what isn't. */
  _place(all) {
    const end = this.seconds,
      w = this._w;
    if (!end || !w) return;
    const x = clamp(this._t / end, 0, 1) * w;
    this._head.style.transform = `translateX(${x.toFixed(2)}px)`;
    if (this._t !== this._timedAt && now() - (this._timed || 0) > 240) {
      this._timed = now();
      this._timedAt = this._t;
      this._tell('timeupdate');
    }
    if (this._drag) {
      const m = this._momentAt(this._t),
        words = clock(this._t) + (m ? ` ${m.label}` : '');
      if (this._time.textContent !== words) {
        this._time.textContent = words;
        this._timeW = this._time.offsetWidth;
      }
      this._time.style.transform = `translateX(${clamp(x - this._timeW / 2, -4, w - this._timeW + 4).toFixed(1)}px)`;
    }
    if (!all) return;
    this._dots.forEach((d, k) => {
      d.style.left = `${(clamp(this._list[k].at / end, 0, 1) * 100).toFixed(2)}%`;
    });
    const old = this._veils || [],
      used = new Set(),
      near = end / 400;
    this._veils = this._missing(end).map(([a, b]) => {
      let v = old.find(o => !used.has(o) && (Math.abs(o.b - b) < near || Math.abs(o.a - a) < near));
      if (v) used.add(v);
      else {
        v = { el: document.createElement('i') };
        v.el.className = 'veil';
        this._film.append(v.el);
      }
      if (v.a !== a || v.b !== b) {
        v.a = a;
        v.b = b;
        v.el.style.left = `${((a / end) * 100).toFixed(2)}%`;
        v.el.style.width = `${(((b - a) / end) * 100).toFixed(2)}%`;
      }
      v.el.classList.toggle('calm', !this._feed || this._bad === 'gone');
      return v;
    });
    old.forEach(o => {
      if (!used.has(o)) o.el.remove();
    });
  }
  /** The stretches that are not here yet, in seconds. Before it was ever asked for, nothing is said about it. */
  _missing(end) {
    const out = [],
      s = this._store,
      add = (a, b) => {
        const l = out[out.length - 1];
        if (l && a - l[1] < end / 200) l[1] = b;
        else if (b - a > 0.02) out.push([a, b]);
      };
    if (!this._feed) return out;
    if (this._feed.kind === 'pieces') {
      if (!s.index) return [[0, end]];
      let next = s.focus;
      // Only the one that is waited for is shown as it comes; the others when they are here
      while (next < s.at.length && s.here[next]) next++;
      s.at.forEach((a, n) => {
        if (!s.here[n]) add(n === next ? a + s.had(n) * (s.ends(n) - a) : a, s.ends(n));
      });
    } else {
      const b = film.video.buffered;
      let at = 0;
      for (let i = 0; i < b.length; i++) {
        add(at, b.start(i));
        at = b.end(i);
      }
      if (at < end - 0.15) add(at, end);
    }
    return out.slice(0, 12);
  }
  _momentAt(t) {
    let got = null;
    for (const m of this._list) if (t >= m.at - 0.05 && t < m._to) got = m;
    return got;
  }

  /** Every frame while it plays. */
  _tick() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (film.owner !== this || this._drag || !this._feed) return;
    if (!this._aim) {
      this._t = film.video.currentTime;
      this._place();
      this._light();
      if (this._scout) this._scout.pass(film.video);
    }
    if (this._wish || this._aim) this._raf = requestAnimationFrame(() => this._tick());
  }
  _light() {
    const a = this._aim && this._aim.moment,
      w = this._went,
      t = this._t;
    if (a) this._went = a;
    // Through its run-up it is lit already
    else if (w && (this._drag || t >= w.at || t < w.at - 3)) this._went = null;
    const rest = this._rests(),
      m = rest ? this._starts().moment : a || this._went || this._momentAt(t),
      busy = !!a; // before it was ever played: the one it will begin with
    if (!rest && m !== this._told) {
      this._told = m;
      if (m) this._say('flick-moment', { moment: { at: m.at, to: m.to, label: m.label } });
    }
    if (m === this._lit && busy === this._litBusy) return;
    const was = this._lit;
    this._lit = m;
    this._litBusy = busy;
    this._chips.forEach((c, k) => {
      const on = this._list[k] === m;
      c.classList.toggle('on', on);
      c.classList.toggle('busy', on && busy);
      on ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current');
      this._dots[k].classList.toggle('on', on);
    });
    if (m && m !== was) this._bring(m, !!a, rest);
  }
  /** Brings a moment's button into view. near: only as far as it needs, because a finger has just been on it. */
  _bring(m, near, atOnce) {
    const c = this._chips[this._list.indexOf(m)],
      box = this._moments,
      wide = box.clientWidth;
    if (!c || box.scrollWidth <= wide) return;
    const l = c.offsetLeft,
      r = l + c.offsetWidth,
      x = box.scrollLeft,
      to = !near ? l - (wide - c.offsetWidth) / 2 : l < x + 12 ? l - 40 : r > x + wide - 12 ? r - wide + 40 : null;
    if (to != null)
      box.scrollTo({
        left: to,
        behavior: atOnce || calm() ? 'auto' : 'smooth',
      });
  }
  _toggleLook() {
    const name = this._wish && !this._over ? 'pause' : this._over ? 'again' : 'play';
    if (this._icon !== name) {
      this._icon = name;
      this._toggle.innerHTML = icon(name);
      this._toggle.setAttribute('aria-label', this._word(name));
      this._big.innerHTML = icon(this._over ? 'again' : 'play');
      this._big.setAttribute('aria-label', this._word(this._over ? 'again' : 'play'));
    }
  }

  /** The button that gives it its sound, while it plays without. */
  _ears() {
    const v = film.video,
      i = this._store && this._store.index,
      silent = film.owner === this && !!this._feed && this._wish && !this._drag && v.muted,
      // an ordinary file doesn't say whether it has any: these do, each in another browser
      heard = i
        ? /mp4a|opus/i.test(i.type)
        : v && (v.audioTracks ? v.audioTracks.length : v.webkitAudioDecodedByteCount) !== 0;
    if (this._ear.hidden !== !(silent && heard)) {
      this._ear.hidden = !(silent && heard);
      this._ear.lastElementChild.textContent = this._word('sound');
    }
  }

  /** How it stands, drawn. */
  _paint() {
    const a = this._aim,
      waited = a ? now() - a.since : 0;
    const state = this._bad
      ? 'trouble'
      : this._drag
        ? 'drag'
        : this._over
          ? 'end'
          : this._rests()
            ? 'rest'
            : a && (!a.here || waited > 120)
              ? 'wait'
              : this._wish
                ? 'play'
                : 'pause';
    this._toggleLook();
    this._light();
    this._ears();
    this._big.classList.toggle('off', !(state === 'rest' || state === 'end' || (this._loose && !this._wish)));
    // light over the picture only when there is something to wait for, and in words when that takes longer than a blink
    const busy = !!a && waited > 90,
      root = this._frame;
    busy !== root.hasAttribute('data-busy') && root.toggleAttribute('data-busy', busy);
    let say = '',
      can = false;
    if (this._bad === 'gone') {
      say = this._word('gone');
      can = true;
    } else if (busy && waited > SOON) {
      const s = this._store,
        quiet = this._feed && this._feed.kind === 'pieces' && s,
        arrived = this._feed.has(a.t, a.stall ? 0.5 : 0.1);
      if (arrived || a.here)
        say = a.stall || a.t < 0.3 ? '' : this._word('going', clock(a.moment ? Math.round(a.moment.at) : a.t));
      else if (waited > 25000 && (!quiet || s.quiet > 3)) {
        say = this._word('gone');
        can = true;
      } else if (waited > 5000 && (!quiet || s.quiet > 0 || !s.bytes())) say = this._word('weak');
      else say = this._word('getting', this._percent(a));
    }
    const el = this._says;
    if (say && el.firstElementChild.textContent !== say) el.firstElementChild.textContent = say;
    el.classList.toggle('on', !!say);
    el.classList.toggle('can', can);
    if (el.lastElementChild.hidden === can) {
      el.lastElementChild.hidden = !can;
      el.lastElementChild.textContent = this._word('retry');
    }
    const aloud = can ? say : busy && waited > 1500 ? this._word('getting', null) : '';
    if (this._sr.textContent !== aloud) this._sr.textContent = aloud;
    const sec = Math.round(this._t);
    if (sec !== this._saidAt || state !== this._state) {
      this._saidAt = sec;
      const m = this._momentAt(this._t);
      this._strip.setAttribute('aria-valuenow', sec);
      this._strip.setAttribute('aria-valuetext', this._word('at', clock(this._t), clock(this.seconds), m && m.label));
    }
    if (this._wish !== this._wished) {
      this._wished = this._wish;
      this._tell(this._wish ? 'play' : 'pause');
    }
    if (state !== this._state) {
      this._state = state;
      this.dataset.state = state;
      this._place(true);
      this._say('flick-state', { state, at: this._t });
      const known = { play: 'playing', wait: 'waiting', drag: 'seeking', end: 'ended', trouble: 'error' }[state];
      if (known) this._tell(known);
    }
    if (state !== 'wait' && this._until.length) for (const done of this._until.splice(0)) done();
  }
  /** How much of what this wait needs is here: it reaches a hundred when the wait is over. */
  _percent(a) {
    const s = this._store;
    if (!this._feed || this._feed.kind !== 'pieces') return null;
    if (!s.index) return 0;
    const t = a.stall ? Math.min(until(film.video.buffered, a.t) + 0.07, s.index.seconds - 0.01) : a.t,
      { lack, have } = s.lacks(t, this._wish ? this._enough() : 0, this._wish ? this._feed.least(t) : 0);
    return (a.most = Math.max(a.most || 0, Math.min(99, Math.round((100 * have) / (have + lack)))));
  }
  /** The same news under the name a <video> has for it. */
  _tell(name) {
    this.dispatchEvent(new Event(name));
  }
  _say(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }
  /** What a page may want to write down: how long things took, and what went wrong. */
  _note(what, detail) {
    this._say('flick-note', { what, ...detail });
  }
}

for (const name of ['autoplay', 'loop', 'fill'])
  Object.defineProperty(Player.prototype, name, {
    get() {
      return this.hasAttribute(name);
    },
    set(on) {
      this.toggleAttribute(name, !!on);
    },
    configurable: true,
    enumerable: true,
  });
Object.assign(Player, { line, Store }); // for tests

/** Two copies of this file on one page (the site's own and one from a CDN, say) are one player: whichever came first. */
const FlickVideo = (HERE && customElements.get('flick-video')) || Player,
  everyWord = FlickVideo.words;

if (HERE && FlickVideo === Player) {
  customElements.define('flick-video', Player);
  addEventListener('online', () => line.hurry());
  document.addEventListener('visibilitychange', () => {
    const p = film.owner,
      v = film.video;
    if (!p) return;
    if (document.hidden) {
      if (p._wish) {
        p._wish = false;
        p._loose = true;
        v.pause();
        p._paint();
      }
      return;
    }
    line.hurry();
    cue();
    if (!p._feed) return;
    p._feed.check();
    if (v.error || (p._feed.source && p._feed.source.readyState === 'closed')) p._trouble('came back to nothing', {});
    // a phone may have thrown its picture away meanwhile
    else if (v.paused && !p._drag && v.readyState) v.currentTime = v.currentTime + 0.001;
  });
}

export { FlickVideo, everyWord as words };
export default FlickVideo;
