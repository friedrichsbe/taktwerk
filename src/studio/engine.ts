// Die einzige Stelle im Studio, die Web Audio anfasst. Wiedergabe, Klick und Aufnahme
// hängen an derselben Audio-Uhr und werden auf Frames genau geplant.

import { closeStream, openMicrophone } from '../audio/mic';
import type { Sound } from '../audio/metronome';
import { buildPattern, defaultLevels, meterById } from '../takt/meters';
import type { Audio } from './bundle';
import { makeChirp, measureLatency, type Measurement } from './latency';
import { activeTake, audibleTracks, takeStart, type Project } from './model';
import { barSeconds } from './transport';

const LEAD = 0.15; // Vorlauf, damit alles rechtzeitig geplant ist

export interface Recording {
  samples: Float32Array;
  sampleRate: number;
  /** Ab welcher Sekunde des Stücks. */
  start: number;
}

interface Capture {
  stream: MediaStream;
  source: MediaStreamAudioSourceNode;
  node: AudioWorkletNode;
  chunks: Float32Array[];
  finished: Promise<void>;
  start: number;
}

export class StudioEngine {
  private ctx: AudioContext | null = null;
  private setup: Promise<AudioContext> | null = null;
  private sources: AudioBufferSourceNode[] = [];
  private strips = new Map<string, { gain: GainNode; pan: StereoPannerNode }>();
  private click: AudioWorkletNode | null = null;
  private capture: Capture | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private origin = 0; // Audio-Zeit, zu der Sekunde 0 des Stücks klingt
  private playing = false;
  /** Zählt jeden Start und Stopp: Wer unterwegs überholt wurde, fängt nicht mehr an. */
  private generation = 0;
  /** Sekunden zwischen „Los“ und dem ersten Ton. */
  upbeat = LEAD;
  private loop: { from: number; to: number } | null = null;

  onLevel: (peak: number) => void = () => {};
  /** Jedes aufgenommene Stück Ton, sobald es da ist. */
  onAudio: (chunk: Float32Array, sampleRate: number) => void = () => {};
  /** Das Gerät verändert den Ton, obwohl wir es ihm verboten haben. */
  processing: string[] = [];
  onInterrupted: () => void = () => {};

  private context(): Promise<AudioContext> {
    this.setup ??= (async () => {
      const ctx = new AudioContext({ latencyHint: 'interactive' });
      await Promise.all(
        ['click.worklet.js', 'record.worklet.js'].map((file) => ctx.audioWorklet.addModule(new URL(file, document.baseURI).href)),
      );
      ctx.onstatechange = () => {
        if (ctx.state !== 'running' && this.playing) this.onInterrupted();
      };
      this.ctx = ctx;
      return ctx;
    })().catch((error) => {
      this.setup = null;
      throw error;
    });
    return this.setup;
  }

  /** Geschätzte Verzögerung, solange nicht eingemessen wurde. */
  estimateLatencyMs(): number {
    const ctx = this.ctx;
    if (!ctx) return 120;
    return Math.round(((ctx.outputLatency || 0) + (ctx.baseLatency || 0) + 0.02) * 1000);
  }

  has(takeId: string) {
    return this.buffers.has(takeId);
  }

  async load(takeId: string, audio: Audio) {
    const ctx = await this.context();
    if (this.buffers.has(takeId) || audio.samples.length === 0) return;
    const buffer = ctx.createBuffer(1, audio.samples.length, audio.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < audio.samples.length; i++) channel[i] = audio.samples[i] / 32768;
    this.buffers.set(takeId, buffer);
  }

  /** Die Sekunde des Stücks, die gerade zu hören ist; negativ im Vorzähler. */
  position(): number | null {
    const ctx = this.ctx;
    if (!ctx || !this.playing) return null;
    const stamp = ctx.getOutputTimestamp?.();
    const audible =
      stamp?.contextTime && stamp.performanceTime
        ? stamp.contextTime + (performance.now() - stamp.performanceTime) / 1000
        : ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
    const seconds = Math.min(audible, ctx.currentTime) - this.origin;
    if (!this.loop || seconds < this.loop.from) return seconds;
    return this.loop.from + ((seconds - this.loop.from) % (this.loop.to - this.loop.from));
  }

  /** Lautstärke, Panorama, Stumm und Solo wirken sofort. */
  setMix(project: Project) {
    const audible = new Set(audibleTracks(project.tracks).map((t) => t.id));
    for (const track of project.tracks) {
      const strip = this.strips.get(track.id);
      if (!strip || !this.ctx) continue;
      strip.gain.gain.setTargetAtTime(audible.has(track.id) ? track.volume : 0, this.ctx.currentTime, 0.02);
      strip.pan.pan.setTargetAtTime(track.pan, this.ctx.currentTime, 0.02);
    }
  }

  /**
   * Spielt ab `from`. Mit `record` wird nach dem Vorzähler aufgenommen; die Spur,
   * auf die aufgenommen wird, schweigt dabei.
   */
  async play(
    project: Project,
    from: number,
    { record, loop }: { record?: { trackId: string; latencyMs: number | null; sound: Sound }; loop?: { from: number; to: number } } = {},
  ) {
    if (record) loop = undefined;
    if (loop) from = loop.from;
    const generation = ++this.generation;
    const ctx = await this.context();
    this.halt();
    let capture: Capture | null = null;
    if (record) capture = await this.openCapture(ctx);
    await ctx.resume();
    // Inzwischen abgebrochen (etwa während Android nach dem Mikrofon fragt)?
    if (generation !== this.generation) {
      if (capture) this.release(capture);
      return;
    }

    const meter = meterById(project.meter);
    const countIn = record ? project.countInBars * barSeconds(project.bpm, meter) : 0;
    // Vor dem Vorzähler ein Schlag Luft, damit die Amsel den Auftakt geben kann.
    this.upbeat = countIn > 0 ? Math.max(LEAD, (meter.beats[meter.beats.length - 1] * 60) / project.bpm) : LEAD;
    const startFrame = Math.round((ctx.currentTime + this.upbeat + countIn) * ctx.sampleRate);
    const startTime = startFrame / ctx.sampleRate;
    this.origin = startTime - from;
    this.loop = loop ?? null;
    this.playing = true;

    const audible = new Set(audibleTracks(project.tracks).map((t) => t.id));
    for (const track of project.tracks) {
      const gain = ctx.createGain();
      const pan = ctx.createStereoPanner();
      gain.gain.value = audible.has(track.id) ? track.volume : 0;
      pan.pan.value = track.pan;
      gain.connect(pan).connect(ctx.destination);
      this.strips.set(track.id, { gain, pan });

      const take = activeTake(track);
      const buffer = take && this.buffers.get(take.id);
      if (!take || !buffer || track.id === record?.trackId) continue;
      const begin = takeStart(take);
      const source = ctx.createBufferSource();
      source.connect(gain);
      if (loop) {
        // Die Schleife als eigenes Stück ausschneiden, dann wiederholt sie sich aufs Sample genau.
        source.buffer = this.slice(ctx, buffer, begin, loop);
        source.loop = true;
        source.start(startTime);
      } else {
        if (begin + buffer.duration <= from) continue;
        source.buffer = buffer;
        source.start(Math.max(startTime, this.origin + begin), Math.max(0, from - begin));
      }
      this.sources.push(source);
    }

    const always = project.click === 'immer';
    if (always || (record && project.click === 'vorzaehler' && countIn > 0)) {
      this.startClick(ctx, project, record?.sound ?? 'holz', startFrame, countIn, from, always);
    }

    if (record && capture) {
      const latencyMs = record.latencyMs ?? this.estimateLatencyMs();
      capture.start = from;
      capture.node.port.postMessage({ type: 'start', from: startFrame + Math.round((latencyMs / 1000) * ctx.sampleRate) });
      this.capture = capture;
    }
  }

  private slice(ctx: AudioContext, buffer: AudioBuffer, begin: number, loop: { from: number; to: number }) {
    const rate = buffer.sampleRate;
    const out = ctx.createBuffer(1, Math.max(1, Math.round((loop.to - loop.from) * rate)), rate);
    const offset = Math.round((begin - loop.from) * rate); // Lage des Takes in der Schleife
    const skip = Math.max(0, -offset);
    const take = buffer.getChannelData(0).subarray(skip, skip + Math.max(0, out.length - Math.max(0, offset)));
    if (take.length) out.getChannelData(0).set(take, Math.max(0, offset));
    return out;
  }

  private startClick(ctx: AudioContext, project: Project, sound: Sound, startFrame: number, countIn: number, from: number, always: boolean) {
    const meter = meterById(project.meter);
    const bar = barSeconds(project.bpm, meter);
    // Mitten im Stück beginnt der Klick beim nächsten vollen Takt.
    const offset = countIn > 0 ? -countIn : Math.ceil(from / bar - 1e-6) * bar - from;
    const click = new AudioWorkletNode(ctx, 'click', { numberOfInputs: 0, outputChannelCount: [1] });
    click.connect(ctx.destination);
    click.port.postMessage({
      type: 'start',
      run: 1,
      bpm: project.bpm,
      pattern: buildPattern(meter, defaultLevels(meter)),
      sound: sound === 'stumm' ? 'holz' : sound,
      at: startFrame + offset * ctx.sampleRate,
      until: always ? undefined : startFrame,
    });
    this.click = click;
  }

  private async openCapture(ctx: AudioContext): Promise<Capture> {
    const stream = await openMicrophone();
    const active = stream.getAudioTracks()[0]?.getSettings() ?? {};
    this.processing = [
      active.echoCancellation && 'Echounterdrückung',
      active.noiseSuppression && 'Rauschfilter',
      active.autoGainControl && 'automatische Lautstärke',
    ].filter((name): name is string => Boolean(name));
    const source = ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(ctx, 'recorder', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
    const chunks: Float32Array[] = [];
    let done: () => void;
    const finished = new Promise<void>((resolve) => (done = resolve));
    node.port.onmessage = ({ data }) => {
      if (data.type === 'chunk') {
        chunks.push(data.samples);
        this.onAudio(data.samples, ctx.sampleRate);
      }
      else if (data.type === 'level') this.onLevel(data.peak);
      else if (data.type === 'done') done();
    };
    source.connect(node).connect(ctx.destination); // der Ausgang bleibt still
    return { stream, source, node, chunks, finished, start: 0 };
  }

  private halt() {
    this.playing = false;
    for (const source of this.sources) source.stop();
    this.sources = [];
    for (const { gain, pan } of this.strips.values()) {
      gain.disconnect();
      pan.disconnect();
    }
    this.strips.clear();
    this.click?.port.postMessage({ type: 'stop' });
    this.click?.disconnect();
    this.click = null;
  }

  /** Hält an und gibt zurück, was aufgenommen wurde. */
  async stop(): Promise<Recording | null> {
    this.generation++;
    this.halt();
    const capture = this.capture;
    this.capture = null;
    if (!capture || !this.ctx) return null;
    capture.node.port.postMessage({ type: 'stop' });
    // Ist der Audio-Thread gerade angehalten (Anruf), nicht ewig warten.
    await Promise.race([capture.finished, new Promise((resolve) => setTimeout(resolve, 800))]);
    this.release(capture);
    const samples = new Float32Array(capture.chunks.reduce((sum, c) => sum + c.length, 0));
    let offset = 0;
    for (const chunk of capture.chunks) {
      samples.set(chunk, offset);
      offset += chunk.length;
    }
    return samples.length ? { samples, sampleRate: this.ctx.sampleRate, start: capture.start } : null;
  }

  /** Spielt fünf kurze Töne, hört sie mit dem Mikrofon und misst den Weg. */
  async calibrate(): Promise<Measurement> {
    const ctx = await this.context();
    this.halt();
    const capture = await this.openCapture(ctx);
    try {
      await ctx.resume();
      const rate = ctx.sampleRate;
      const chirp = makeChirp(rate);
      const buffer = ctx.createBuffer(1, chirp.length, rate);
      buffer.getChannelData(0).set(chirp);
      const startFrame = Math.round((ctx.currentTime + 0.5) * rate);
      const starts = [0, 1, 2, 3, 4].map((i) => i * rate);
      capture.node.port.postMessage({ type: 'start', from: startFrame });
      for (const start of starts) {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start((startFrame + start) / rate);
      }
      await new Promise((resolve) => setTimeout(resolve, 6300));
      capture.node.port.postMessage({ type: 'stop' });
      await Promise.race([capture.finished, new Promise((resolve) => setTimeout(resolve, 800))]);
      const recording = new Float32Array(capture.chunks.reduce((sum, c) => sum + c.length, 0));
      let offset = 0;
      for (const chunk of capture.chunks) {
        recording.set(chunk, offset);
        offset += chunk.length;
      }
      return measureLatency(recording, chirp, starts, rate);
    } finally {
      this.release(capture);
    }
  }

  private release(capture: Capture) {
    closeStream(capture.stream);
    capture.source.disconnect();
    capture.node.disconnect();
  }

  async close() {
    await this.stop();
    await this.ctx?.close();
    this.ctx = null;
    this.setup = null;
    this.buffers.clear();
  }
}
