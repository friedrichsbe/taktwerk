import { beforeAll, describe, expect, test } from 'vitest';
import source from '../../public/click.worklet.js?raw';

// Der Worklet läuft hier in einer nachgestellten Audio-Umgebung, Block für Block.
const scope = globalThis as Record<string, any>;
let Click: any;

beforeAll(() => {
  scope.sampleRate = 48000;
  scope.currentFrame = 0;
  scope.AudioWorkletProcessor = class {
    port = { sent: [] as any[], onmessage: null as any, postMessage(m: any) { this.sent.push(m); } };
  };
  scope.registerProcessor = (_name: string, cls: any) => (Click = cls);
  new Function(source)();
});

function render(processor: any, seconds: number) {
  const out: number[] = [];
  const end = scope.currentFrame + seconds * scope.sampleRate;
  while (scope.currentFrame < end) {
    const block = new Float32Array(128);
    processor.process([], [[block]]);
    out.push(...block);
    scope.currentFrame += 128;
  }
  return out;
}

const beatsOf = (processor: any) => processor.port.sent.filter((m: any) => m.beat >= 0);

describe('Click-Worklet', () => {
  test('setzt nach einem stillen Auftakt jeden Schlag aufs Sample, auch bei krummem Tempo', () => {
    scope.currentFrame = 0;
    const processor = new Click();
    processor.port.onmessage({ data: { type: 'start', bpm: 92, beats: 4, run: 1 } });
    const audio = render(processor, 60);
    const perBeat = (48000 * 60) / 92;
    const beats = beatsOf(processor);
    expect(beats.length).toBeGreaterThan(90);
    beats.forEach((m: any, i: number) => expect(m.frame).toBe(Math.ceil(perBeat * (i + 1) - 1e-6)));
    expect(beats.slice(0, 5).map((m: any) => m.beat)).toEqual([0, 1, 2, 3, 0]);
    // Vor der Eins ist es still, danach klickt es.
    expect(Math.max(...audio.slice(0, beats[0].frame).map(Math.abs))).toBe(0);
    expect(Math.max(...audio.slice(beats[0].frame, beats[0].frame + 480).map(Math.abs))).toBeGreaterThan(0.3);
  });

  test('wendet ein neues Tempo erst ab dem nächsten Schlag an', () => {
    scope.currentFrame = 0;
    const processor = new Click();
    processor.port.onmessage({ data: { type: 'start', bpm: 120, beats: 4, run: 1 } });
    render(processor, 0.75);
    processor.port.onmessage({ data: { type: 'set', bpm: 60, beats: 3 } });
    render(processor, 3);
    expect(beatsOf(processor).slice(0, 3).map((m: any) => m.frame)).toEqual([24000, 48000, 96000]);
  });

  test('schweigt nach Stopp', () => {
    scope.currentFrame = 0;
    const processor = new Click();
    processor.port.onmessage({ data: { type: 'start', bpm: 120, beats: 4, run: 1 } });
    render(processor, 1);
    processor.port.onmessage({ data: { type: 'stop' } });
    expect(Math.max(...render(processor, 2).map(Math.abs))).toBe(0);
  });
});
