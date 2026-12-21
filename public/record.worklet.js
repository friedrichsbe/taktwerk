// Sammelt ab einem genauen Frame, was das Mikrofon hört. Läuft auf derselben Uhr wie
// die Wiedergabe, deshalb kann zwischen beiden nichts auseinanderlaufen.
class Recorder extends AudioWorkletProcessor {
  constructor() {
    super();
    this.from = Infinity;
    this.chunk = new Float32Array(4096);
    this.fill = 0;
    this.peak = 0;
    this.blocks = 0;
    this.done = false;
    this.port.onmessage = ({ data }) => {
      if (data.type === 'start') {
        this.from = data.from;
        this.fill = 0;
      } else if (data.type === 'stop') {
        this.flush();
        this.done = true;
        this.port.postMessage({ type: 'done' });
      }
    };
  }

  flush() {
    if (this.fill) this.port.postMessage({ type: 'chunk', samples: this.chunk.slice(0, this.fill) });
    this.fill = 0;
  }

  process(inputs) {
    if (this.done) return false;
    const input = inputs[0] && inputs[0][0];
    for (let i = 0; i < 128; i++) {
      // Fehlt kurz das Mikrofon, kommt Stille hinein, damit die Zeit nicht verrutscht.
      const value = input ? input[i] : 0;
      this.peak = Math.max(this.peak, Math.abs(value));
      if (currentFrame + i >= this.from) {
        this.chunk[this.fill++] = value;
        if (this.fill === this.chunk.length) this.flush();
      }
    }
    if (++this.blocks % 16 === 0) {
      this.port.postMessage({ type: 'level', peak: this.peak });
      this.peak = 0;
    }
    return true;
  }
}

registerProcessor('recorder', Recorder);
