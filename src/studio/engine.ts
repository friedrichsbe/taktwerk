// Die einzige Stelle im Studio, die Web Audio anfasst. Wiedergabe, Klick und Aufnahme
// hängen an derselben Audio-Uhr und werden auf Frames genau geplant.

import { closeStream, openMicrophone } from '../audio/mic';
import type { Sound } from '../audio/metronome';
import type { Audio } from './bundle';
import { makeChirp, measureLatency, type Measurement } from './latency';
import { activeTake, audibleTracks, duration, limit, takeStart, type Project, type Track } from './model';
import { impulse, ROOMS, roomOf, stripSettings, type RoomId } from './stage';
import { compile, countIn, ticks, type Tick } from './score';

const LEAD = 0.15; // Vorlauf, damit alles rechtzeitig geplant ist
/** So lange hält der Kompressor im Browser den Ton zurück. Die Takes starten um so viel früher. */
const COMP_DELAY = 0.006;

/** Der Weg einer Stimme: Filter, Kompressor, Lautstärke, Platz, Anteil in den Raum. */
function buildStrip(ctx: BaseAudioContext, wet: AudioNode) {
  const filter = (type: BiquadFilterType, frequency: number) => new BiquadFilterNode(ctx, { type, frequency, Q: 0.7 });
  const cut = filter('highpass', 10);
  const low = filter('lowshelf', 220);
  const mid = filter('peaking', 1100);
  const high = filter('highshelf', 3800);
  const comp = ctx.createDynamicsCompressor();
  const gain = ctx.createGain();
  const pan = ctx.createStereoPanner();
  const delay = ctx.createDelay(0.1);
  const send = ctx.createGain();
  cut.connect(low).connect(mid).connect(high).connect(comp).connect(gain).connect(pan).connect(ctx.destination);
  pan.connect(delay).connect(send).connect(wet);

  return {
    input: cut as AudioNode,
    update(project: Project, track: Track, audible: boolean, glide: boolean) {
      const s = stripSettings(project, track);
      const set = (param: AudioParam, value: number) => {
        if (glide) param.setTargetAtTime(value, ctx.currentTime, 0.02);
        else param.value = value;
      };
      set(cut.frequency, s.cutHz);
      set(low.gain, s.low);
      set(mid.gain, s.mid);
      set(high.gain, s.high);
      set(comp.threshold, s.comp.threshold);
      set(comp.ratio, s.comp.ratio);
      set(comp.knee, s.comp.knee);
      set(comp.attack, s.comp.attack);
      set(comp.release, s.comp.release);
      set(gain.gain, audible ? s.gain : 0);
      set(pan.pan, s.pan);
      set(send.gain, s.send);
      set(delay.delayTime, s.delay);
    },
    disconnect() {
      for (const node of [cut, low, mid, high, comp, gain, pan, delay, send]) node.disconnect();
    },
  };
}

/** Ein Raum für alle: Was die Stimmen hineinschicken, kommt als Nachhall heraus. */
function buildRoom(ctx: BaseAudioContext) {
  const input = ctx.createGain();
  let convolver: ConvolverNode | null = null;
  let current: RoomId = 'ohne';
  return {
    input,
    choose(id: RoomId) {
      if (id === current) return;
      current = id;
      convolver?.disconnect();
      input.disconnect();
      convolver = null;
      const response = impulse(id, ctx.sampleRate);
      if (!response) return;
      const buffer = ctx.createBuffer(2, response[0].length, ctx.sampleRate);
      response.forEach((channel, i) => buffer.getChannelData(i).set(channel));
      convolver = ctx.createConvolver();
      convolver.normalize = false;
      convolver.buffer = buffer;
      input.connect(convolver).connect(ctx.destination);
    },
    disconnect() {
      input.disconnect();
      convolver?.disconnect();
    },
  };
}

function toBuffer(ctx: BaseAudioContext, audio: Audio) {
  const buffer = ctx.createBuffer(1, audio.samples.length, audio.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < audio.samples.length; i++) channel[i] = audio.samples[i] / 32768;
  return buffer;
}

/** Die Mischung als Datei, über denselben Weg wie beim Abhören. */
export async function renderMix(project: Project, load: (takeId: string) => Promise<Audio>, rate: number): Promise<[Float32Array, Float32Array]> {
  const tail = ROOMS.find((r) => r.id === roomOf(project))?.seconds ?? 0;
  const lead = Math.round(COMP_DELAY * rate);
  const frames = Math.max(1, Math.ceil((duration(project) + tail) * rate));
  const ctx = new OfflineAudioContext(2, frames + lead, rate);
  const room = buildRoom(ctx);
  room.choose(roomOf(project));
  for (const track of audibleTracks(project.tracks)) {
    const take = activeTake(track);
    if (!take) continue;
    const strip = buildStrip(ctx, room.input);
    strip.update(project, track, true, false);
    const source = ctx.createBufferSource();
    source.buffer = toBuffer(ctx, await load(take.id));
    source.connect(strip.input);
    const begin = takeStart(take);
    source.start(Math.max(0, begin), Math.max(0, -begin));
  }
  const mixed = await ctx.startRendering();
  const channels: [Float32Array, Float32Array] = [mixed.getChannelData(0).slice(lead), mixed.getChannelData(1).slice(lead)];
  limit(channels);
  return channels;
}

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
  private strips = new Map<string, ReturnType<typeof buildStrip>>();
  private room: ReturnType<typeof buildRoom> | null = null;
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

  /** Wirft Ton aus dem Speicher, der nicht mehr gewählt ist: Vier Minuten belegen fast 50 MB. */
  keepOnly(takeIds: string[]) {
    for (const id of this.buffers.keys()) if (!takeIds.includes(id)) this.buffers.delete(id);
  }

  has(takeId: string) {
    return this.buffers.has(takeId);
  }

  async load(takeId: string, audio: Audio) {
    const ctx = await this.context();
    if (this.buffers.has(takeId) || audio.samples.length === 0) return;
    this.buffers.set(takeId, toBuffer(ctx, audio));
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

  /** Lautstärke, Platz, Klang, Raum, Stumm und Solo wirken sofort. */
  setMix(project: Project) {
    const audible = new Set(audibleTracks(project.tracks).map((t) => t.id));
    this.room?.choose(roomOf(project));
    for (const track of project.tracks) this.strips.get(track.id)?.update(project, track, audible.has(track.id), true);
  }

  /**
   * Spielt ab `from`. Mit `record` wird nach dem Vorzähler aufgenommen; die Spur,
   * auf die aufgenommen wird, schweigt dabei. `early`: so viel früher beginnt die Aufnahme,
   * damit ein Übergang Platz hat.
   */
  async play(
    project: Project,
    from: number,
    { record, loop }: { record?: { trackId: string; latencyMs: number | null; sound: Sound; early?: number }; loop?: { from: number; to: number } } = {},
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

    const score = compile(project, from);
    const lead = record && project.countInBars > 0 ? countIn(score, from, project.countInBars) : null;
    // Vor dem Vorzähler ein Schlag Luft, damit die Amsel den Auftakt geben kann.
    this.upbeat = lead ? Math.max(LEAD, lead.lastBeat) : LEAD;
    const startFrame = Math.round((ctx.currentTime + this.upbeat + (lead?.seconds ?? 0)) * ctx.sampleRate);
    const startTime = startFrame / ctx.sampleRate;
    this.origin = startTime - from;
    this.loop = loop ?? null;
    this.playing = true;

    const audible = new Set(audibleTracks(project.tracks).map((t) => t.id));
    this.room = buildRoom(ctx);
    this.room.choose(roomOf(project));
    for (const track of project.tracks) {
      const strip = buildStrip(ctx, this.room.input);
      strip.update(project, track, audible.has(track.id), false);
      this.strips.set(track.id, strip);

      const take = activeTake(track);
      const buffer = take && this.buffers.get(take.id);
      if (!take || !buffer || track.id === record?.trackId) continue;
      const begin = takeStart(take);
      const source = ctx.createBufferSource();
      source.connect(strip.input);
      if (loop) {
        // Die Schleife als eigenes Stück ausschneiden, dann wiederholt sie sich aufs Sample genau.
        source.buffer = this.slice(ctx, buffer, begin, loop);
        source.loop = true;
        source.start(startTime - COMP_DELAY);
      } else {
        if (begin + buffer.duration <= from) continue;
        source.buffer = buffer;
        source.start(Math.max(startTime, this.origin + begin) - COMP_DELAY, Math.max(0, from - begin));
      }
      this.sources.push(source);
    }

    const always = project.click === 'immer';
    const counted = lead && project.click !== 'aus' ? lead.ticks : [];
    if (always || counted.length) {
      const list = always ? [...counted, ...this.ahead(project, from, loop)] : counted;
      this.startClick(ctx, list, record?.sound ?? 'holz', startFrame);
    }

    if (record && capture) {
      const latencyMs = record.latencyMs ?? this.estimateLatencyMs();
      const early = record.early ?? 0;
      capture.start = from - early;
      capture.node.port.postMessage({ type: 'start', from: startFrame + Math.round((latencyMs / 1000 - early) * ctx.sampleRate) });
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

  /** Die Klicks ab `from` für die nächste halbe Stunde, Zeiten relativ zu `from`. */
  private ahead(project: Project, from: number, loop?: { from: number; to: number }): Tick[] {
    const horizon = 1800;
    if (!loop) {
      return ticks(compile(project, from + horizon), from, from + horizon).map((t) => ({ ...t, time: t.time - from }));
    }
    const length = loop.to - loop.from;
    const round = ticks(compile(project, loop.to), loop.from, loop.to);
    return Array.from({ length: Math.ceil(horizon / length) }, (_, i) => round.map((t) => ({ ...t, time: t.time - loop.from + i * length }))).flat();
  }

  private startClick(ctx: AudioContext, list: Tick[], sound: Sound, startFrame: number) {
    const click = new AudioWorkletNode(ctx, 'click', { numberOfInputs: 0, outputChannelCount: [1] });
    click.connect(ctx.destination);
    click.port.postMessage({
      type: 'list',
      ticks: list.map((t) => ({ frame: startFrame + t.time * ctx.sampleRate, level: t.level })),
      sound: sound === 'stumm' ? 'holz' : sound,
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
    for (const strip of this.strips.values()) strip.disconnect();
    this.strips.clear();
    this.room?.disconnect();
    this.room = null;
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
