// The pictures as they come, each with the joints that were read off it. A picture is a good deal larger than its joints and takes time to be opened, so the
// joints wait for it here; and when the line is bad and none comes any more, they go on without.

const hex = b => b.toString(16).padStart(2, '0');
/** Whether this browser opens what the app sends. One that doesn't gets a JPEG each time (`ask stills`). */
export async function opensH264() {
  try { return (await VideoDecoder.isConfigSupported({ codec: 'avc1.4D401F', codedWidth: 720, codedHeight: 1280 })).supported === true; } catch { return false; }
}

export class Pictures {
  /** `fresh` is called when one is needed that can be begun with. */
  constructor(fresh) { this.fresh = fresh; this.joints = new Map(); this.marks = new Map(); this.times = new Map(); this.got = { joints: 0, pictures: 0 }; this.count = 0; }

  take(m) {
    if (m.kind === 'joints') { this.got.joints = m.number; keep(this.joints, m.time, m); this.last = m; }
    else if (m.kind === 'marks') { keep(this.marks, m.at, m); this.lastMarks = m; }
    else if (m.kind === 'picture') this.film(m);
    else if (m.kind === 'still') this.still(m);
  }

  // A film: each but the first says only what is other than in the one before, so with one gone the next can't be opened ----------------------------
  film(p) {
    this.got.pictures = p.number;
    if (p.head) {
      const of = p.head.join() + p.width + 'x' + p.height;
      if (of !== this.of || this.decoder?.state !== 'configured') {
        try {
          if (!this.decoder || this.decoder.state === 'closed') this.decoder = new VideoDecoder({ output: f => this.show(f, this.times.get(f.timestamp)), error: () => { this.of = null; this.at = null; this.need(); } });
          this.decoder.configure({ codec: 'avc1.' + [...p.head.slice(1, 4)].map(hex).join(''), description: p.head, codedWidth: p.width, codedHeight: p.height, optimizeForLatency: true });
          this.of = of;
        } catch { this.of = null; return this.need(); }
      }
    } else if (this.at !== p.number - 1) { this.at = null; return this.need(); }
    this.at = p.number;
    const stamp = Math.round(p.time * 1e6);
    keep(this.times, stamp, p.time);
    // Opening them has fallen behind: it goes on from the next one it can begin with.
    if (this.decoder.decodeQueueSize > 12) { this.of = null; this.at = null; this.decoder.reset(); return this.need(); }
    try { this.decoder.decode(new EncodedVideoChunk({ type: p.head ? 'key' : 'delta', timestamp: stamp, data: p.body })); } catch { this.of = null; this.at = null; this.need(); }
  }
  need() { const t = performance.now(); if (!(t - this.asked < 600)) { this.asked = t; this.fresh(); } }

  /** By itself. While one is being opened, those that come are left out but for the last. */
  async still(p) {
    this.got.pictures = p.number;
    this.next = p;
    if (this.opening) return;
    this.opening = true;
    while (this.next) { const q = this.next; this.next = null; try { this.show(await createImageBitmap(new Blob([q.body], { type: 'image/jpeg' })), q.time); } catch { /* the next one */ } }
    this.opening = false;
  }

  show(image, time) {
    if (time === undefined || this.time > time && this.time - time < 5) return image.close();
    this.image?.close(); this.image = image; this.time = time; this.shown = performance.now(); this.count++;
    this.w = image.displayWidth ?? image.width; this.h = image.displayHeight ?? image.height;
  }

  /** What there is to draw now: the picture with its own joints, or the newest joints alone once the pictures have fallen away. */
  get now() {
    const last = this.last, late = this.image && last ? last.time - this.time : 0;
    if (this.image && late < .8) {
      const f = this.joints.get(this.time) ?? before(this.joints, this.time, .12), m = this.marks.get(f?.time) ?? before(this.marks, this.time, .4);
      return { image: this.image, w: this.w, h: this.h, f, m, isLate: false };
    }
    // Marks and joints lose their way one by one: what was said a moment ago still holds.
    return { image: this.image, w: this.w, h: this.h, f: last, m: this.marks.get(last?.time) ?? (last && this.lastMarks && Math.abs(last.time - this.lastMarks.at) < .5 ? this.lastMarks : null), isLate: !!this.image };
  }
  /** Another set, another camera: nothing of the one before. */
  clear() { this.image?.close(); this.image = this.last = this.lastMarks = null; this.time = undefined; this.joints.clear(); this.marks.clear(); }
  close() { this.clear(); try { this.decoder?.close(); } catch { /* it is */ } this.decoder = null; this.at = this.of = null; }
}
const keep = (map, k, v) => { map.set(k, v); if (map.size > 120) map.delete(map.keys().next().value); };
const before = (map, t, most) => { let best = null, far = most; for (const [k, v] of map) { const d = t - k; if (d >= -.001 && d <= far) { far = d; best = v; } } return best; };
