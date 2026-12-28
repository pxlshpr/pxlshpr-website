// What is said over the line, byte for byte as docs/DEVICES.md has it ("What they say", "What a browser hears"): one byte that says which it is, then JSON or
// numbers, the small end first. A kind nobody here knows is passed over.
const KINDS = { hello: 1, be: 2, order: 3, got: 4, ping: 5, pong: 6, bye: 7, eye: 10, joints: 11, picture: 12, wish: 20, page: 40, marks: 41, list: 42, clip: 43, ask: 44, sound: 45, still: 46 };
const NAMES = Object.fromEntries(Object.entries(KINDS).map(([k, n]) => [n, k]));
const LANES = { got: 'joints', ping: 'joints', pong: 'joints', joints: 'joints', marks: 'joints', picture: 'pictures', still: 'pictures', sound: 'sound' };
const text = new TextEncoder(), untext = new TextDecoder();

/** The joints of a body and of a hand, in the order the app has them. A side is its letter at the end here. */
export const BODY = ['nose', 'neck', 'root', 'eyeL', 'eyeR', 'earL', 'earR', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'];
/** "rightElbow", as the app says it, is "elbowR" here. */
export const joint = name => { const m = name.match(/^(left|right)(.)(.*)$/); return m ? m[2].toLowerCase() + m[3] + (m[1] === 'left' ? 'L' : 'R') : name; };
const THERE = 1 << 31;

/** `{ kind, …what is in it }`, or nothing for what nobody here knows. */
export function read(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), kind = NAMES[v.getUint8(0)];
  switch (kind) {
    case undefined: return null;
    case 'got': return { kind, joints: v.getUint32(1, true), pictures: v.getUint32(5, true) };
    case 'ping': return { kind, at: v.getFloat64(1, true) };
    case 'pong': return { kind, at: v.getFloat64(1, true), theirs: v.getFloat64(9, true) };
    case 'joints': return { kind, ...joints(v) };
    case 'picture': {
      const head = v.getUint16(17, true);
      return { kind, number: v.getUint32(1, true), time: v.getFloat64(5, true), width: v.getUint16(13, true), height: v.getUint16(15, true), head: head ? bytes.slice(19, 19 + head) : null, body: bytes.subarray(19 + head) };
    }
    case 'still': return { kind, number: v.getUint32(1, true), time: v.getFloat64(5, true), width: v.getUint16(13, true), height: v.getUint16(15, true), body: bytes.subarray(17) };
    case 'sound': return { kind, number: v.getUint32(1, true), rate: v.getUint32(5, true), samples: new Int16Array(bytes.slice(9).buffer) };
    case 'clip': return { kind, clip: JSON.parse(untext.decode(bytes.subarray(1))) };
    default: return { ...JSON.parse(untext.decode(bytes.subarray(1))), kind };
  }
}
function joints(v) {
  const f = { number: v.getUint32(1, true), time: v.getFloat64(5, true), aspect: v.getFloat32(13, true), J: {}, H: { L: null, R: null } };
  const body = v.getUint32(33, true), hands = [v.getUint32(37, true), v.getUint32(41, true)];
  let at = 45;
  const next = () => { const l = { x: v.getFloat32(at, true), y: v.getFloat32(at + 4, true), c: v.getUint16(at + 8, true) / 65535 }; at += 10; return l; };
  BODY.forEach((n, i) => { if (body & 1 << i) f.J[n] = next(); });
  ['L', 'R'].forEach((s, h) => { if (hands[h] & THERE) f.H[s] = Array.from({ length: 21 }, (_, i) => hands[h] & 1 << i ? next() : null); });
  return f;
}

const json = (n, o) => { const t = text.encode(JSON.stringify(o)), b = new Uint8Array(t.length + 1); b[0] = n; b.set(t, 1); return b; };
/** The bytes for one of them, and the lane it goes on. */
export function write(kind, o = {}) {
  const n = KINDS[kind], pack = (long, fill, ...rest) => { const all = new Uint8Array(rest.reduce((n, r) => n + r.length, 1 + long)), v = new DataView(all.buffer); all[0] = n; fill(v); let at = 1 + long; for (const r of rest) { all.set(r, at); at += r.length; } return all; };
  const bytes = (() => {
    switch (kind) {
      case 'got': return pack(8, v => { v.setUint32(1, o.joints, true); v.setUint32(5, o.pictures, true); });
      case 'ping': return pack(8, v => v.setFloat64(1, o.at, true));
      case 'pong': return pack(16, v => { v.setFloat64(1, o.at, true); v.setFloat64(9, o.theirs, true); });
      case 'picture': return pack(18, v => { v.setUint32(1, o.number, true); v.setFloat64(5, o.time, true); v.setUint16(13, o.width, true); v.setUint16(15, o.height, true); v.setUint16(17, o.head?.length ?? 0, true); }, o.head ?? new Uint8Array(), o.body);
      case 'still': return pack(16, v => { v.setUint32(1, o.number, true); v.setFloat64(5, o.time, true); v.setUint16(13, o.width, true); v.setUint16(15, o.height, true); }, o.body);
      case 'sound': return pack(8, v => { v.setUint32(1, o.number, true); v.setUint32(5, o.rate, true); }, new Uint8Array(o.samples.buffer, o.samples.byteOffset, o.samples.byteLength));
      case 'clip': return json(n, o.clip);
      case 'joints': {
        const all = [], bits = { body: 0, L: 0, R: 0 };
        BODY.forEach((j, i) => { if (o.J[j]) { bits.body |= 1 << i; all.push(o.J[j]); } });
        for (const s of ['L', 'R']) if (o.H?.[s]) { bits[s] |= THERE; o.H[s].forEach((l, i) => { if (l) { bits[s] |= 1 << i; all.push(l); } }); }
        return pack(44 + all.length * 10, v => {
          v.setUint32(1, o.number, true); v.setFloat64(5, o.time, true); v.setFloat32(13, o.aspect, true); v.setFloat32(25, 1, true);
          v.setUint32(33, bits.body >>> 0, true); v.setUint32(37, bits.L >>> 0, true); v.setUint32(41, bits.R >>> 0, true);
          all.forEach((l, i) => { const at = 45 + i * 10; v.setFloat32(at, l.x, true); v.setFloat32(at + 4, l.y, true); v.setUint16(at + 8, Math.round((l.c ?? 1) * 65535), true); });
        });
      }
      default: return json(n, o);
    }
  })();
  return [LANES[kind] ?? 'words', bytes];
}
