import type { Pattern } from '../takt/meters';
import { positionAt, type BeatEvent, type Position } from '../takt/timeline';

export type Sound = 'holz' | 'rand' | 'hell' | 'piep' | 'stumm';

export interface Beat {
  bpm: number;
  pattern: Pattern;
  sound: Sound;
  /** Tempo-Treppe: alle `every` Takte um `step` Richtung `target`. */
  trainer?: { step: number; every: number; target: number } | null;
  /** Jeder wievielte Takt schweigt, 0 = keiner. */
  gap?: number;
}

/** Die einzige Stelle, die Web Audio für den Takt anfasst. */
export class Metronome {
  private ctx: AudioContext | null = null;
  private node: AudioWorkletNode | null = null;
  private setup: Promise<void> | null = null;
  private events: BeatEvent[] = [];
  private run = 0;

  /** Wird gerufen, wenn das System den Ton unterbricht (Anruf, andere App). */
  onInterrupted: () => void = () => {};
  /** Das Tempo, mit dem gerade geschlagen wird (mit Tempo-Treppe ein anderes als eingestellt). */
  onTempo: (bpm: number) => void = () => {};

  private async init() {
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    await ctx.audioWorklet.addModule(new URL('click.worklet.js', document.baseURI).href);
    const node = new AudioWorkletNode(ctx, 'click', { numberOfInputs: 0, outputChannelCount: [1] });
    node.port.onmessage = ({ data }: MessageEvent<BeatEvent & { run: number; bpm?: number }>) => {
      if (data.run !== this.run) return;
      this.events.push(data);
      if (data.bpm) this.onTempo(data.bpm);
    };
    node.connect(ctx.destination);
    ctx.onstatechange = () => {
      if (ctx.state !== 'running' && this.events.length) {
        this.stop();
        this.onInterrupted();
      }
    };
    this.ctx = ctx;
    this.node = node;
  }

  /** Muss aus einem Antippen heraus aufgerufen werden, sonst bleibt der Ton gesperrt. */
  async start(beat: Beat) {
    const run = ++this.run;
    this.setup ??= this.init().catch((error) => {
      this.setup = null;
      throw error;
    });
    await this.setup;
    await this.ctx!.resume();
    if (run !== this.run) return; // inzwischen schon wieder gestoppt
    this.events = [];
    this.node!.port.postMessage({ type: 'start', ...beat, run });
  }

  set(beat: Beat) {
    this.node?.port.postMessage({ type: 'set', ...beat });
  }

  /** Wechselt nur das laufende Tempo, ohne den Anfang der Tempo-Treppe zu ändern. */
  tempo(bpm: number) {
    this.node?.port.postMessage({ type: 'tempo', bpm });
  }

  stop() {
    this.run++;
    this.events = [];
    this.node?.port.postMessage({ type: 'stop' });
  }

  /** Die Stelle im Takt, die in diesem Moment aus dem Lautsprecher kommt. */
  position(): Position | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    const stamp = ctx.getOutputTimestamp?.();
    const seconds =
      stamp?.contextTime && stamp.performanceTime
        ? stamp.contextTime + (performance.now() - stamp.performanceTime) / 1000
        : ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
    return positionAt(this.events, Math.min(seconds, ctx.currentTime) * ctx.sampleRate);
  }
}
