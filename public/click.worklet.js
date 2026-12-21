// Der Taktgeber läuft im Audio-Thread und zählt Samples. Dadurch wackelt er nicht,
// auch wenn die Oberfläche gerade beschäftigt ist.
class Click extends AudioWorkletProcessor {
  constructor() {
    super();
    this.running = false;
    this.run = 0;
    this.bpm = 92;
    this.beats = 4;
    this.next = 0; // Frame des nächsten Schlags, mit Nachkommastellen (sonst summiert sich Rundung auf)
    this.index = 0;
    this.age = Infinity;
    this.accent = false;

    this.port.onmessage = ({ data }) => {
      if (data.type === 'start') {
        Object.assign(this, { bpm: data.bpm, beats: data.beats, run: data.run, running: true, index: 0 });
        const framesPerBeat = this.framesPerBeat();
        // Ein stiller Auftakt vor der ersten Eins.
        this.next = currentFrame + framesPerBeat;
        this.port.postMessage({ run: this.run, frame: currentFrame, beat: -1, beats: this.beats, framesPerBeat });
      } else if (data.type === 'set') {
        // Gilt ab dem nächsten Schlag, der laufende bleibt, wie er ist.
        this.bpm = data.bpm;
        this.beats = data.beats;
      } else if (data.type === 'stop') {
        this.running = false;
        this.age = Infinity;
      }
    };
  }

  framesPerBeat() {
    return (sampleRate * 60) / this.bpm;
  }

  process(_inputs, outputs) {
    const channels = outputs[0];
    const length = channels[0].length;
    for (let i = 0; i < length; i++) {
      const frame = currentFrame + i;
      if (this.running && frame >= this.next) {
        const framesPerBeat = this.framesPerBeat();
        if (this.index >= this.beats) this.index = 0;
        this.port.postMessage({ run: this.run, frame, beat: this.index, beats: this.beats, framesPerBeat });
        this.age = 0;
        this.accent = this.index === 0;
        this.next += framesPerBeat;
        this.index = (this.index + 1) % this.beats;
      }

      let sample = 0;
      const seconds = this.age / sampleRate;
      if (seconds < 0.05) {
        // Kurzer Holzblock: zwei Teiltöne, schnell verklingend. Die Eins klingt höher.
        const pitch = this.accent ? 1760 : 1175;
        const envelope = Math.min(1, this.age / 24) * Math.exp(-seconds / 0.009);
        sample =
          (Math.sin(2 * Math.PI * pitch * seconds) + 0.35 * Math.sin(2 * Math.PI * pitch * 2.76 * seconds)) *
          envelope *
          (this.accent ? 0.7 : 0.5);
        this.age++;
      }
      for (const channel of channels) channel[i] = sample;
    }
    return true;
  }
}

registerProcessor('click', Click);
