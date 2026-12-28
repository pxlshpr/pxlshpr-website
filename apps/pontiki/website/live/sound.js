// What is heard comes as it is made, in small pieces. They are lined up here a little ahead of being heard, so that one that is late isn't missed.

export class Sound {
  isOn = false;
  /** Pieces that came, and how they are getting on: `{ahead, gaps}`, in seconds and since it began. */
  came = 0; is = null;
  /** From something pressed: a page may only begin to sound then. False when it can't. */
  async start() {
    this.isOn = true;
    try {
      if (!this.heard) {
        // The pieces have this many samples a second, and the browser turns them into its own.
        const c = this.heard = new AudioContext({ sampleRate: 24000, latencyHint: 'interactive' });
        await c.audioWorklet.addModule(new URL('./pieces.js', import.meta.url));
        this.runs = new AudioWorkletNode(c, 'pieces', { numberOfInputs: 0, outputChannelCount: [1] }); this.runs.connect(c.destination); this.runs.port.onmessage = e => { this.is = e.data; };
      }
      await this.heard.resume();
      return this.heard.state === 'running';
    } catch { this.isOn = false; return false; }
  }
  stop() { this.isOn = false; this.runs?.port.postMessage('clear'); this.heard?.suspend().catch(() => {}); }
  take({ rate, samples }) {
    if (!this.isOn || !this.runs) return;
    this.came++;
    let f = new Float32Array(samples.length);
    for (let i = 0; i < f.length; i++) f[i] = samples[i] / 32768;
    // Another number of samples a second: in between the two beside it is near enough for a voice.
    if (rate !== 24000) { const n = Math.round(f.length * 24000 / rate), o = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * rate / 24000, a = x | 0; o[i] = f[a] + ((f[a + 1] ?? f[a]) - f[a]) * (x - a); } f = o; }
    this.runs.port.postMessage(f, [f.buffer]);
  }
}
