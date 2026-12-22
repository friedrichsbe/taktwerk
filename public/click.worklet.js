// Der Taktgeber läuft im Audio-Thread und zählt Samples. Dadurch wackelt er nicht,
// auch wenn die Oberfläche gerade beschäftigt ist. Was er in einem Takt spielt, steht
// im Muster aus src/takt/meters.ts.

// Lautstärke je Stufe: stumm, leise, normal, betont, Zwischenschlag.
const GAINS = [0, 0.22, 0.5, 0.72, 0.18];

// Jeder Klang: Dauer in Sekunden und die Wellenform (t = Sekunden seit Anschlag).
const TAU = 2 * Math.PI;
const SOUNDS = {
  holz: {
    length: 0.05,
    wave: (t, accent) => {
      const f = accent ? 1760 : 1175;
      return (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 2.76 * t)) * Math.exp(-t / 0.009);
    },
  },
  rand: {
    // Schlag auf den Trommelrand: kurzes Rauschen über einem hohen Ton.
    length: 0.04,
    wave: (t, accent, noise) => (0.8 * noise * Math.exp(-t / 0.003) + Math.sin(TAU * (accent ? 820 : 520) * t) * Math.exp(-t / 0.008)) * 0.9,
  },
  hell: {
    // Setzt sich auch gegen die Trompete durch.
    length: 0.045,
    wave: (t, accent) => {
      const f = accent ? 3400 : 2600;
      return Math.tanh(3 * Math.sin(TAU * f * t)) * Math.exp(-t / 0.012) * 1.15;
    },
  },
  piep: {
    length: 0.07,
    wave: (t, accent) => Math.sin(TAU * (accent ? 1320 : 880) * t) * Math.min(1, (0.07 - t) / 0.012),
  },
  stumm: { length: 0, wave: () => 0 },
};

class Click extends AudioWorkletProcessor {
  constructor() {
    super();
    this.running = false;
    this.run = 0;
    this.seed = 1;
    this.age = Infinity;

    this.port.onmessage = ({ data }) => {
      if (data.type === 'start') {
        this.run = data.run;
        this.running = true;
        this.bpm = this.baseBpm = data.bpm;
        this.pattern = data.pattern;
        this.sound = data.sound;
        this.trainer = data.trainer || null;
        this.gap = data.gap || 0;
        this.bars = 0;
        this.muted = false;
        this.pending = null;
        this.chosen = null;
        this.list = null;
        this.index = 0;
        this.age = Infinity;
        // Ein stiller Auftakt vor der ersten Eins, so lang wie der letzte Schlag des Takts.
        const last = [...this.pattern.steps].reverse().find((s) => s.beat >= 0);
        const lead = last.span * this.framesPerUnit();
        // Das Studio gibt den Frame der ersten Eins vor, damit Klick und Spuren zusammenliegen.
        this.next = data.at ?? currentFrame + lead; // mit Nachkommastellen, sonst summiert sich Rundung auf
        this.until = data.until ?? Infinity;
        this.port.postMessage({
          run: this.run,
          frame: currentFrame,
          beat: -1,
          beats: this.pattern.beats,
          figure: this.pattern.figure,
          unit: -1,
          span: last.span,
          framesPerBeat: lead,
        });
      } else if (data.type === 'list') {
        // Das Studio gibt jeden Klick mit seinem Frame vor, so auch Taktwechsel und gleitendes Tempo.
        this.list = data.ticks;
        this.sound = data.sound;
        this.index = 0;
        this.age = Infinity;
        this.running = true;
        this.until = Infinity;
        this.next = this.list.length ? this.list[0].frame : Infinity;
      } else if (data.type === 'set') {
        // Gilt ab dem nächsten dirigierten Schlag, der laufende bleibt, wie er ist.
        this.pending = data;
      } else if (data.type === 'tempo') {
        // Von Hand gewählt: gilt ab dem nächsten Schlag, die Treppe steigt von dort weiter.
        this.chosen = data.bpm;
      } else if (data.type === 'stop') {
        this.running = false;
        this.age = Infinity;
      }
    };
  }

  framesPerUnit() {
    return (sampleRate * 60) / this.bpm;
  }

  tick() {
    this.age = 0;
    this.level = this.list[this.index].level;
    this.index++;
    this.next = this.index < this.list.length ? this.list[this.index].frame : Infinity;
  }

  /** Ein neuer Takt: Ist eine Stufe der Treppe dran, und schweigt er? */
  bar() {
    const t = this.trainer;
    if (t && this.bars > 0 && this.bars % t.every === 0) {
      this.bpm = t.target > this.bpm ? Math.min(t.target, this.bpm + t.step) : Math.max(t.target, this.bpm - t.step);
    }
    this.bars++;
    this.muted = this.gap > 0 && this.bars % this.gap === 0;
  }

  step(frame) {
    if (this.list) return this.tick();
    let step = this.pattern.steps[this.index];
    if (step.beat >= 0 && this.pending) {
      const { bpm, pattern, sound, trainer, gap } = this.pending;
      this.pending = null;
      this.trainer = trainer || null;
      this.gap = gap || 0;
      // Nur ein neu gewähltes Tempo ersetzt das, was die Tempo-Treppe erreicht hat.
      const tempo = bpm === this.baseBpm ? this.bpm : bpm;
      this.baseBpm = bpm;
      // Im neuen Muster beim selben Schlag weitermachen, sonst mit der Eins.
      const at = pattern.steps.findIndex((s) => s.beat === step.beat);
      Object.assign(this, { bpm: tempo, pattern, sound, index: Math.max(0, at) });
      step = pattern.steps[this.index];
    }

    if (step.beat >= 0 && this.chosen) {
      this.bpm = this.chosen;
      this.chosen = null;
    }

    if (this.index === 0) this.bar();

    if (step.beat >= 0) {
      this.port.postMessage({
        bpm: this.bpm,
        run: this.run,
        frame,
        beat: step.beat,
        beats: this.pattern.beats,
        figure: this.pattern.figure,
        unit: step.unit,
        span: step.span,
        framesPerBeat: step.span * this.framesPerUnit(),
      });
    }
    if (step.level > 0 && !this.muted) {
      this.age = 0;
      this.level = step.level;
    }

    this.index = (this.index + 1) % this.pattern.steps.length;
    const to = this.pattern.steps[this.index].at + (this.index === 0 ? this.pattern.length : 0);
    this.next += (to - step.at) * this.framesPerUnit();
  }

  process(_inputs, outputs) {
    const channels = outputs[0];
    const length = channels[0].length;
    for (let i = 0; i < length; i++) {
      const frame = currentFrame + i;
      // 1e-6: Gleitkommareste dürfen den Schlag nicht um ein Sample verschieben.
      if (this.running && frame >= this.next - 1e-6) {
        if (frame >= this.until - 1e-6) this.running = false;
        else this.step(frame);
      }

      let sample = 0;
      if (this.age !== Infinity) {
        const sound = SOUNDS[this.sound] || SOUNDS.holz;
        const t = this.age / sampleRate;
        if (t < sound.length) {
          this.seed = (this.seed * 16807) % 2147483647;
          const noise = this.seed / 1073741823 - 1;
          sample = sound.wave(t, this.level === 3, noise) * Math.min(1, this.age / 24) * GAINS[this.level];
          this.age++;
        } else {
          this.age = Infinity;
        }
      }
      for (const channel of channels) channel[i] = sample;
    }
    return true;
  }
}

registerProcessor('click', Click);
