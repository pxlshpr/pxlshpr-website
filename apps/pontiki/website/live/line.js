// A locked line straight from the app to a page in a browser (WebRTC), and how the two find each other. This one file is at both ends: the page
// imports it, and the app runs it in a web view nobody sees (Packages/Devices/Sources/Devices/Web). Nothing in it knows what is said over the line.
//
//   const { code, line } = await host({ device });      one shows the code, and waits: `line` is a promise
//   const line = await join({ code, device });          the other has typed or scanned it
//   line.hears = (lane, bytes) => …; line.send('words', bytes); line.lost.then(why => …)
//   host({ again: line.again, … }), join({ again: … })  the same two, after a line was lost or the page was loaded again. No code, nobody else
//
// They meet at a small server of ours (Meeting/), which holds a few sealed notes for some minutes. What the two notes say is how to reach each other and
// what to expect there (the fingerprints of WebRTC's own keys), so whoever can't make the seal can neither read them nor put themselves in between.

/** Where they meet. The number in it is the version of the format, so that it stays as it is. */
export const MEETING = 'wss://fast-moose-395.ap-southeast-2.convex.cloud/api/1.52.0/sync';

// The code -----------------------------------------------------------------------------------------------------------------------------------
/** No vowels, so no words, and nothing that is taken for something else: the letters of every code of ours. */
const LETTERS = '23456789BCDFGHJKMNPQRSTVWXYZ', LONG = 8;
/** What is in a field, as a code: only its letters, and no more than there are. */
export const asCode = text => [...text.toUpperCase()].filter(c => LETTERS.includes(c)).slice(0, LONG).join('');
export const isCode = text => text.length === LONG && asCode(text) === text;
export const spoken = code => code.slice(0, 4) + ' ' + code.slice(4);
function newCode() {
  let code = '';
  // A byte that would make some letters likelier than others is thrown again.
  while (code.length < LONG) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 252 && code.length < LONG) code += LETTERS[b % 28];
  return code;
}

// The seal -----------------------------------------------------------------------------------------------------------------------------------
const text = new TextEncoder(), untext = new TextDecoder();
export const to64 = bytes => bytes.toBase64?.() ?? btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
export const from64 = s => Uint8Array.fromBase64?.(s) ?? Uint8Array.from(atob(s), c => c.charCodeAt(0));
const asName = bytes => to64(bytes).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const newId = () => asName(crypto.getRandomValues(new Uint8Array(18)));

/**
 * The room and the key, out of the code. There are 28^8 codes, which a computer goes through in no time, so each try is made to cost a million rounds: half
 * a second for whoever has the code, and for whoever hasn't more than all the minutes it lasts. What two devices keep for coming back is 32 bytes by chance.
 */
async function keys(secret) {
  const slow = typeof secret === 'string', raw = await crypto.subtle.importKey('raw', slow ? text.encode(secret) : secret, slow ? 'PBKDF2' : 'HKDF', false, ['deriveBits']);
  const salt = text.encode('a line between two devices, 1');
  const bits = new Uint8Array(await crypto.subtle.deriveBits(slow ? { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 1_000_000 } : { name: 'HKDF', hash: 'SHA-256', salt, info: new Uint8Array() }, raw, 512));
  return { room: asName(bits.slice(0, 24)), key: await crypto.subtle.importKey('raw', bits.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
/** Whose it is and which room it is for go into the seal: a note can't be put somewhere else. */
const place = (room, by) => text.encode(`${room}|${by}`);
async function seal({ room, key }, by, note) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: place(room, by) }, key, text.encode(JSON.stringify(note))));
  const all = new Uint8Array(12 + box.length); all.set(iv); all.set(box, 12); return to64(all);
}
/** Nil for what wasn't sealed by the other one. */
async function unseal({ room, key }, by, box) {
  try { const all = from64(box); return JSON.parse(untext.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12), additionalData: place(room, by) }, key, all.slice(12)))); } catch { return null; }
}

// The meeting place --------------------------------------------------------------------------------------------------------------------------
/** Why it didn't come to a line: `why` is a word for the page to go by. */
export class Trouble extends Error { constructor(why, more = '') { super(more ? `${why}: ${more}` : why); this.why = why; } }

/** What the server is asked, and a look at a room that is told of every change. Its format is Convex's own, spoken by hand: a library for it is larger than all of this. */
class Server {
  constructor(at) { this.at = at; this.asked = new Map(); this.next = 0; this.tries = 0; this.last = 'InitialConnect'; this.go(); }
  go() {
    const ws = this.ws = new WebSocket(this.at);
    ws.onopen = () => {
      this.put({ type: 'Connect', sessionId: crypto.randomUUID(), connectionCount: this.tries++, lastCloseReason: this.last, clientTs: Date.now() });
      if (this.look) this.watch(...this.look);
      for (const [id, a] of this.asked) this.ask(id, a);
    };
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      this.failed = 0;
      if (m.type === 'Transition') { for (const c of m.modifications) if (c.type === 'QueryUpdated') this.look?.[1](c.value); }
      else if (m.type === 'MutationResponse') {
        const a = this.asked.get(m.requestId); this.asked.delete(m.requestId);
        if (m.success) a?.good(m.result); else a?.bad(new Trouble(typeof m.errorData === 'string' ? m.errorData : 'SERVER', m.result));
      }
    };
    ws.onclose = e => {
      if (this.over) return;
      this.last = e.reason || 'closed'; this.failed = (this.failed ?? 0) + 1;
      // A line to the internet that isn't there is said soon, and tried on.
      if (this.failed > 3) { for (const a of this.asked.values()) a.bad(new Trouble('OFFLINE')); this.asked.clear(); this.offline?.(); }
      setTimeout(() => this.over || this.go(), Math.min(250 * 2 ** this.failed, 4000));
    };
  }
  put(m) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  ask(id, { name, args }) { this.put({ type: 'Mutation', requestId: id, udfPath: name, args: [args] }); }
  call(name, args) { return new Promise((good, bad) => { const id = this.next++, a = { name, args, good, bad }; this.asked.set(id, a); this.ask(id, a); }); }
  /** One look at a time. */
  watch(args, sees) { this.look = [args, sees]; this.put({ type: 'ModifyQuerySet', baseVersion: 0, newVersion: 1, modifications: [{ type: 'Add', queryId: 0, udfPath: 'meet:look', args: [args] }] }); }
  close() { this.over = true; this.ws.close(); }
}

// The line -----------------------------------------------------------------------------------------------------------------------------------
/** What goes over it without waiting for anything else on it. `line` is its own: the pulse, and what the two keep for coming back. */
const LANES = {
  line: { id: 0, ordered: true },
  words: { id: 1, ordered: true },
  joints: { id: 2, ordered: false, maxRetransmits: 0 },
  pictures: { id: 3, ordered: true, maxPacketLifeTime: 350 },
  sound: { id: 4, ordered: true, maxPacketLifeTime: 250 },
};
/** Something large goes in pieces, so that what is small and comes after it waits for one piece at most. */
const PIECE = 15_000, HEAD = 6, QUIET = 4000;

export class Line {
  constructor(extra) {
    this.pc = new RTCPeerConnection({ iceServers: [] });
    this.lanes = {}; this.sent = {}; this.parts = {}; this.early = []; this.addresses = extra?.addresses ?? [];
    this.lost = new Promise(r => this.end = r);
    this.open = new Promise((good, bad) => { this.opens = good; this.fails = bad; });
    this.open.catch(() => {});
    for (const [name, how] of Object.entries(LANES)) {
      const c = this.lanes[name] = this.pc.createDataChannel(name, { ...how, negotiated: true });
      c.binaryType = 'arraybuffer'; this.sent[name] = 0; c.bufferedAmountLowThreshold = 0;
      c.onopen = () => { if (Object.values(this.lanes).every(c => c.readyState === 'open')) { this.isOpen = true; this.heard = performance.now(); this.opens(this); } };
      c.onmessage = e => this.take(name, e.data);
      c.onbufferedamountlow = () => this.drained?.(name);
      c.onclose = () => this.close('the other end closed it');
    }
    this.pc.onconnectionstatechange = () => { if (this.pc.connectionState === 'failed') { this.fails(new Trouble('NO_WAY')); this.close('no way between them'); } };
  }

  /** Its half of what is written down for the other: how to reach it, whole, with everything it found out by itself. */
  async half() {
    await this.pc.setLocalDescription();
    await new Promise(r => {
      if (this.pc.iceGatheringState === 'complete') return r();
      this.pc.addEventListener('icegatheringstatechange', () => this.pc.iceGatheringState === 'complete' && r()); setTimeout(r, 1500);
    });
    return await this.withAddresses(this.pc.localDescription.sdp);
  }
  /**
   * A web view gives its address as a name that only the same Wi-Fi can look up, and some don't pass such questions on. The app knows its own addresses, so
   * it says them as well: one of the two that can be reached is enough. Without a name (the system didn't let it make one) it still knows its port.
   */
  async withAddresses(sdp) {
    if (!this.addresses.length) return sdp;
    const ports = new Set(), lines = sdp.split('\r\n').filter(Boolean);
    for (const l of lines) { const m = l.match(/^a=candidate:\S+ \d+ udp \d+ \S+ (\d+) typ host/i); if (m) ports.add(+m[1]); }
    if (!ports.size) for (const s of (await this.pc.getStats()).values()) if (s.type === 'local-candidate' && s.candidateType === 'host' && s.port > 9 && s.protocol !== 'tcp') ports.add(s.port);
    let n = 0;
    for (const port of ports) for (const a of this.addresses) lines.push(`a=candidate:${900 + n} 1 udp ${2113930000 - n++} ${a} ${port} typ host generation 0`);
    return lines.join('\r\n') + '\r\n';
  }

  /** What came before anybody listened is kept for them. */
  set hears(f) { this.hearer = f; for (const a of this.early.splice(0)) f(...a); }

  /** Never waits. Gives back how much of this lane hasn't left yet. */
  send(lane, bytes) {
    const c = this.lanes[lane]; if (c.readyState !== 'open') return 0;
    const n = this.sent[lane] = (this.sent[lane] + 1) >>> 0, many = Math.max(Math.ceil(bytes.length / PIECE), 1);
    try {
      for (let i = 0; i < many; i++) {
        const part = bytes.subarray(i * PIECE, (i + 1) * PIECE), m = new Uint8Array(HEAD + part.length), v = new DataView(m.buffer);
        v.setUint32(0, n, true); v.setUint8(4, i); v.setUint8(5, many); m.set(part, HEAD); c.send(m);
      }
    } catch (e) { if (lane === 'words') this.close(`can't send: ${e.message}`); }
    return c.bufferedAmount;
  }
  waiting(lane) { return this.lanes[lane].bufferedAmount; }

  take(lane, data) {
    this.heard = performance.now();
    const v = new DataView(data), n = v.getUint32(0, true), i = v.getUint8(4), many = v.getUint8(5), body = new Uint8Array(data, HEAD);
    let p = this.parts[lane];
    if (many > 1) {
      // One whose piece is missing is left out: something newer is on its way.
      if (i === 0) p = this.parts[lane] = { n, next: 0, size: 0, all: [] };
      if (!p || p.n !== n || p.next !== i) { this.parts[lane] = null; return; }
      p.all.push(body); p.size += body.length; p.next++;
      if (p.next < many) return;
      this.parts[lane] = null;
      const whole = new Uint8Array(p.size); let at = 0; for (const b of p.all) { whole.set(b, at); at += b.length; }
      return this.give(lane, n, whole);
    }
    this.give(lane, n, body);
  }
  give(lane, n, bytes) {
    if (lane === 'line') return this.own(JSON.parse(untext.decode(bytes)));
    // What was overtaken on the way is too late.
    if (lane === 'joints') { if (this.lastJoints !== undefined && ((n - this.lastJoints) | 0) <= 0) return; this.lastJoints = n; }
    if (this.hearer) this.hearer(lane, bytes); else this.early.push([lane, bytes]);
  }

  /** A pulse is answered at once: whoever is out of sight has a clock that hardly runs, and hears all the same. */
  own(m) { if (m.again) { this.again = from64(m.again); this.kept?.(); } else if (!m.back) this.tell({ back: 1 }); }
  tell(m) { this.send('line', text.encode(JSON.stringify(m))); }
  /** Once a second, by whoever has a clock that isn't slowed down. A line that has been quiet for too long is lost, whatever else it says. */
  beat() {
    if (!this.isOpen || this.isOver) return;
    if (performance.now() - this.heard > QUIET) return this.close('quiet');
    this.tell({});
  }

  close(why = 'closed here') {
    if (this.isOver) return;
    this.isOver = true; clearInterval(this.pulse); this.fails(new Trouble('LOST', why));
    this.pc.onconnectionstatechange = null; this.pc.close(); this.end(why);
  }
}

// Finding each other -------------------------------------------------------------------------------------------------------------------------
/** From here to where the two can talk. Somebody may have to say first that this browser is allowed onto the network. */
const SOON = 20_000;

/** The one who shows the code, or who waits for the other to come back. `line` comes when they have; `stop` when nobody is to any more. */
export async function host({ code, again, device, addresses, at = MEETING, pulse = true }) {
  code ??= again ? undefined : newCode();
  // A room for coming back is opened again and again by the same one, also after it was shut down in the middle.
  const k = await keys(again ?? code), me = again ? k.room.split('').reverse().join('') : newId(), server = new Server(at), line = new Line({ addresses }), go = newId();
  let stops, opens, done = false;
  const isOpen = new Promise(r => opens = r), stopped = new Promise((_, bad) => stops = bad), over = () => { if (done) return; done = true; server.call('meet:close', { room: k.room, me }).catch(() => {}).then(() => server.close()); };
  stopped.catch(() => {});
  server.offline = () => stops(new Trouble('OFFLINE'));
  const met = async () => {
    // What it says of itself is there before anybody comes, so that one word back is enough.
    const { until } = await server.call('meet:open', { room: k.room, me, box: await seal(k, 'host', { sdp: await line.half(), device, go }) });
    opens();
    const note = await new Promise((good, bad) => {
      let waits;
      setTimeout(() => bad(new Trouble('RUN_OUT')), clampTime(until - Date.now()));
      server.watch({ room: k.room, me }, async r => {
        if (!r) return bad(new Trouble('RUN_OUT'));
        // Somebody has the code and says nothing: they closed the page again.
        if (r.taken) waits ??= setTimeout(() => bad(new Trouble('NO_ANSWER')), again ? 6000 : 20_000);
        if (r.answer) { const n = await unseal(k, 'guest', r.answer); if (n?.sdp && n.go === go) { clearTimeout(waits); good(n); } else bad(new Trouble('NOT_THEM')); }
      });
    });
    line.other = note.device;
    await line.pc.setRemoteDescription({ type: 'answer', sdp: note.sdp });
    await within(line.open, SOON);
    // The two keep this for coming back to each other, and only they have it: it goes over the line that is locked by now.
    line.again = again ?? crypto.getRandomValues(new Uint8Array(32));
    line.tell({ again: to64(line.again) });
    return begun(line, pulse);
  };
  const ready = Promise.race([met(), stopped]).catch(e => { line.close(e.message); throw e; }).finally(over);
  ready.catch(() => {});
  // A code is shown when somebody can come in by it, and not a moment sooner: a square is read at once.
  await Promise.race([isOpen, ready]);
  return { code, line: ready, stop: () => stops(new Trouble('STOPPED')) };
}
const clampTime = ms => Math.min(Math.max(ms, 60_000), 360_000);

/** The other one. With `again` it waits until the first is there. */
export async function join({ code, again, device, addresses, at = MEETING, pulse = true, signal }) {
  const k = await keys(again ?? code), me = newId(), server = new Server(at), line = new Line({ addresses });
  const stopped = new Promise((_, bad) => { signal?.addEventListener('abort', () => bad(new Trouble('STOPPED'))); server.offline = () => bad(new Trouble('OFFLINE')); });
  const met = async () => {
    if (again) await new Promise(good => server.watch({ room: k.room, me }, r => { if (r && !r.taken) good(); }));
    const door = await within(server.call('meet:knock', { room: k.room, me }), SOON, 'OFFLINE');
    if (typeof door === 'string') throw new Trouble(door);
    const note = await unseal(k, 'host', door.box);
    if (!note?.sdp) throw new Trouble('NOT_THEM');
    line.other = note.device;
    await line.pc.setRemoteDescription({ type: 'offer', sdp: note.sdp });
    await server.call('meet:answer', { room: k.room, me, box: await seal(k, 'guest', { sdp: await line.half(), device, go: note.go }) });
    await within(line.open, SOON);
    if (!line.again) await within(new Promise(r => line.kept = r), 3000);
    return begun(line, pulse);
  };
  try { return await Promise.race([met(), stopped]); } catch (e) { line.close(e.message); throw e; } finally { server.close(); }
}

function begun(line, pulse) { if (pulse) line.pulse = setInterval(() => line.beat(), 1000); return line; }
const within = (p, ms, why = 'NO_WAY') => { let t; return Promise.race([p, new Promise((_, bad) => t = setTimeout(() => bad(new Trouble(why)), ms))]).finally(() => clearTimeout(t)); };
