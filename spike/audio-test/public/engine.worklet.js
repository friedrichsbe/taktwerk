// Wiedergabe und Aufnahme laufen im selben process()-Aufruf und teilen sich
// einen Sample-Zähler. Dadurch kann zwischen beiden nichts auseinanderlaufen.
class Engine extends AudioWorkletProcessor {
  constructor() {
    super();
    this.job = null;
    this.port.onmessage = ({ data }) => {
      if (data.type === 'run') {
        this.job = {
          play: data.play,
          rec: data.record ? new Float32Array(data.frames) : null,
          frames: data.frames,
          pos: 0,
          dropped: 0,
        };
      } else if (data.type === 'stop' && this.job) {
        this.finish(true);
      }
    };
  }

  finish(aborted) {
    const { rec, pos, dropped } = this.job;
    this.job = null;
    this.port.postMessage({ type: 'done', rec, frames: pos, dropped, aborted }, rec ? [rec.buffer] : []);
  }

  process(inputs, outputs) {
    const out = outputs[0];
    const input = inputs[0] && inputs[0][0];
    const block = out[0].length;

    let peak = 0;
    if (input) for (let i = 0; i < input.length; i++) peak = Math.max(peak, Math.abs(input[i]));

    const job = this.job;
    if (job) {
      if (job.rec && !input) job.dropped += block;
      for (let i = 0; i < block && job.pos < job.frames; i++, job.pos++) {
        const sample = job.play[job.pos] || 0;
        for (const channel of out) channel[i] = sample;
        if (job.rec && input) job.rec[job.pos] = input[i];
      }
      if (job.pos >= job.frames) this.finish(false);
    }

    this.blocks = (this.blocks || 0) + 1;
    this.peak = Math.max(this.peak || 0, peak);
    if (this.blocks % 16 === 0) {
      this.port.postMessage({ type: 'meter', peak: this.peak, pos: this.job ? this.job.pos : null });
      this.peak = 0;
    }
    return true;
  }
}

registerProcessor('engine', Engine);
