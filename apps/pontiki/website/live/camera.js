// This browser's own camera, for the app to look through: its picture goes to the app, which reads the joints off it by itself, as it does with its own.

/** Pictures into what goes on the line: a film (H.264) where the browser makes one, and else a JPEG each time. `sends(kind, message)` puts one on it. */
export class Film {
  /** The next one is to be begun with. */
  key = true;
  constructor(sends, { bits = 2_500_000, stills = false } = {}) { Object.assign(this, { sends, bits, stills }); this.number = 0; this.times = new Map(); this.since = 0; this.fails = 0; this.making = 0; }

  async take(c, time) {
    const w = c.width, h = c.height;
    if (!this.stills && this.can !== w + 'x' + h) { if (await makes(w, h, this.bits)) this.can = w + 'x' + h; else this.stills = true; }
    if (this.stills) return this.still(c, time);
    if (this.can !== this.of || this.encoder?.state !== 'configured') {
      if (this.encoder?.state !== 'configured') this.encoder = new VideoEncoder({ output: (chunk, about) => this.out(chunk, about), error: () => { this.of = null; if (++this.fails > 3) this.stills = true; } });
      this.encoder.configure({ codec: 'avc1.4D401F', width: w, height: h, bitrate: this.bits, framerate: 30, latencyMode: 'realtime', avc: { format: 'avc' } });
      this.of = this.can; this.key = true;
    }
    if (this.encoder.encodeQueueSize > 2) return;
    const stamp = Math.round(time * 1e6), f = new VideoFrame(c, { timestamp: stamp }), key = this.key || ++this.since > 300;
    this.times.set(stamp, [time, w, h]); if (this.times.size > 60) this.times.delete(this.times.keys().next().value);
    this.encoder.encode(f, { keyFrame: key }); f.close(); if (key) { this.key = false; this.since = 0; }
  }
  out(chunk, about) {
    const body = new Uint8Array(chunk.byteLength), d = about?.decoderConfig?.description; chunk.copyTo(body);
    if (d) this.head = new Uint8Array(d.buffer ?? d, d.byteOffset ?? 0, d.byteLength).slice();
    const [time, width, height] = this.times.get(chunk.timestamp) ?? [chunk.timestamp / 1e6, 0, 0];
    this.sends('picture', { number: ++this.number, time, width, height, head: chunk.type === 'key' ? this.head : null, body });
  }
  /** Each by itself. Making one is slow for reasons of the browser's own, so three are made at once, and go in their order. */
  async still(c, time) {
    if (this.making >= 3) return;
    this.making++;
    const [w, h] = [c.width, c.height], before = this.last, made = c.convertToBlob ? c.convertToBlob({ type: 'image/jpeg', quality: .7 }) : new Promise(r => c.toBlob(r, 'image/jpeg', .7));
    this.last = (async () => { try { const body = new Uint8Array(await (await made).arrayBuffer()); await before; if (this.making) this.sends('still', { number: ++this.number, time, width: w, height: h, body }); } catch { /* the next one */ } finally { this.making--; } })();
    await this.last;
  }
  close() { if (this.encoder?.state !== 'closed') this.encoder?.close(); this.encoder = null; this.of = null; }
}
async function makes(width, height, bitrate) { try { return (await VideoEncoder.isConfigSupported({ codec: 'avc1.4D401F', width, height, bitrate, avc: { format: 'avc' } })).supported === true; } catch { return false; } }

const isPhone = /Android|iPhone|iPad/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
export const hasCamera = () => !!navigator.mediaDevices?.getUserMedia;

export class Camera {
  /** `waiting()` says how much hasn't left yet, and `tells(how, why)` hears how it is. */
  constructor({ video, sends, waiting, tells }) { Object.assign(this, { video, sends, waiting, tells }); this.film = new Film(sends); this.wish = { watches: false, pictures: 1280 }; this.isFront = true; this.kept = []; this.often = 1; this.since = 0; this.sent = 0;
    // A phone that is turned has another one.
    video.addEventListener('resize', () => { if (this.how === 'running' && video.videoHeight && this.shape !== video.videoWidth + 'x' + video.videoHeight) this.state('running'); });
  }

  /** Asks to be let in, from something pressed. Gives back why not, in a word, or nothing. */
  async start() {
    try {
      await this.open();
      return null;
    } catch (e) { this.state('refused', e.name === 'NotAllowedError' ? 'It isn’t allowed to.' : e.message); return e.name; }
  }
  async open() {
    this.stream?.getTracks().forEach(t => t.stop());
    const picks = isPhone ? { facingMode: { ideal: this.isFront ? 'user' : 'environment' } } : this.id ? { deviceId: { exact: this.id } } : {};
    this.state('starting');
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...picks, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } } });
    const [track] = this.stream.getVideoTracks();
    track.onended = () => this.state('interrupted', 'The camera was turned off.');
    this.video.srcObject = this.stream; await this.video.play().catch(() => {});
    this.id = track.getSettings().deviceId;
    // A computer's camera sits over its screen, and looks at whoever looks at it.
    if (isPhone) this.isFront = track.getSettings().facingMode !== 'environment';
    this.film.key = true; this.state('running'); this.go();
  }
  async flip() {
    if (isPhone) this.isFront = !this.isFront;
    else { const all = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); this.id = all[(all.findIndex(d => d.deviceId === this.id) + 1) % all.length]?.deviceId; }
    await this.open().catch(() => this.start());
  }
  state(how, why) {
    // The shape of what it sees says from where all of somebody is in the picture: a laptop's is a wide one.
    const { videoWidth: w, videoHeight: h } = this.video; this.how = how; this.shape = w + 'x' + h;
    this.sends('eye', { how, ...(why ? { why } : {}), isFront: this.isFront, heat: 0, ...(h && how === 'running' ? { sees: w / h } : {}) }); this.tells?.(how, why);
  }
  stop() { if (!this.stream) return; this.over = true; this.stream.getTracks().forEach(t => t.stop()); this.stream = this.video.srcObject = null; this.film.close(); this.state('off'); }

  /** Every picture the camera has, once: no faster than it gives them, and none while the page can't be seen. */
  go() {
    if (this.going) return;
    this.going = true; this.over = false;
    const next = () => {
      if (this.over || !this.stream) { this.going = false; return; }
      if (this.wish.watches && this.wish.pictures) this.one().catch(() => {});
      if (this.video.requestVideoFrameCallback) this.video.requestVideoFrameCallback(next); else setTimeout(next, 33);
    };
    next();
  }
  async one() {
    const v = this.video, long = Math.max(v.videoWidth, v.videoHeight); if (!long) return;
    // What hasn't left yet is waited for: a picture that comes late is worth nothing.
    if (this.waiting() > 60_000) { this.skipped = (this.skipped ?? 0) + 1; return; }
    // A JPEG each time takes long to make and weighs a lot: a smaller one more often says more about somebody who moves.
    const k = Math.min(1, (this.film.stills ? Math.min(this.wish.pictures, 640) : this.wish.pictures) / long), w = Math.round(v.videoWidth * k / 2) * 2, h = Math.round(v.videoHeight * k / 2) * 2, time = performance.now() / 1000;
    // The last ten are kept, a third of a second: the joints that come back belong to one of them (`of`).
    const p = this.kept.length < 10 ? { c: new OffscreenCanvas(w, h) } : this.kept.shift(); if (p.c.width !== w || p.c.height !== h) { p.c.width = w; p.c.height = h; }
    (p.g ??= p.c.getContext('2d', { alpha: false })).drawImage(v, 0, 0, w, h); p.time = time; this.kept.push(p); this.sent++;
    await this.film.take(p.c, time);
  }
  /**
   * The picture that was taken at `time`: the joints with that time are its own, and lie on it where they belong, however long they took. Only for as long as they come
   * often enough for it to move as a film does; else nothing, and what the camera sees now is shown with the lines a little behind.
   */
  of(time) {
    const p = this.kept.find(p => Math.abs(p.time - time) < .001), now = performance.now() / 1000;
    if (p && time !== this.was) { this.was = time; this.often += (Math.min(now - this.since, 1) - this.often) * .15; this.since = now; this.late = now - time; this.holds = this.often < (this.holds ? .12 : .07); }
    return p && this.holds ? p.c : null;
  }
}
