/* listens to the sound passing through and hands it over in blocks (used by KEEP and LISTEN) */
class Tap extends AudioWorkletProcessor {
  constructor() { super(); this.l = new Float32Array(2048); this.r = new Float32Array(2048); this.n = 0; }
  process(inp) {
    const a = inp[0] && inp[0][0]; if (!a) return true; const b = inp[0][1] || a;
    this.l.set(a, this.n); this.r.set(b, this.n); this.n += a.length;
    if (this.n >= 2048) { this.port.postMessage([this.l, this.r], [this.l.buffer, this.r.buffer]); this.l = new Float32Array(2048); this.r = new Float32Array(2048); this.n = 0; }
    return true;
  }
}
registerProcessor('tap', Tap);
