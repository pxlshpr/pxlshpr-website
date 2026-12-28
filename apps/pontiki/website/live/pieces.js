// What is heard, a piece after the other. It runs beside the page, on the clock of what is heard: a page that is busy drawing doesn't make it stutter.
registerProcessor('pieces', class extends AudioWorkletProcessor {
  constructor() {
    super(); this.all = []; this.at = 0; this.has = 0; this.plays = false; this.gaps = 0; this.told = 0;
    this.port.onmessage = e => {
      if (e.data === 'clear') { this.all = []; this.at = this.has = 0; this.plays = false; return; }
      this.all.push(e.data); this.has += e.data.length;
      // More than a third of a second waiting is a line that caught up: what is oldest is too late to be heard.
      while (this.has > sampleRate * .35) { this.has -= this.all[0].length - this.at; this.all.shift(); this.at = 0; }
    };
  }
  process(_, [[out]]) {
    // For ?numbers: how much is lined up, and how often there was nothing to go on with.
    if (currentTime - this.told > 1) { this.told = currentTime; this.port.postMessage({ ahead: this.has / sampleRate, gaps: this.gaps }); }
    if (!this.plays && this.has >= sampleRate * .07) this.plays = true;
    if (!this.plays) return true;
    for (let i = 0; i < out.length;) {
      const p = this.all[0]; if (!p) { this.plays = false; this.gaps++; break; }
      const n = Math.min(out.length - i, p.length - this.at); out.set(p.subarray(this.at, this.at + n), i); i += n; this.at += n; this.has -= n;
      if (this.at === p.length) { this.all.shift(); this.at = 0; }
    }
    return true;
  }
});
