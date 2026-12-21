import { describe, expect, test } from 'vitest';
import source from '../../public/record.worklet.js?raw';

function load() {
  const scope = globalThis as Record<string, any>;
  let Recorder: any;
  scope.AudioWorkletProcessor = class {
    port = { sent: [] as any[], onmessage: null as any, postMessage(m: any) { this.sent.push(m); } };
  };
  scope.registerProcessor = (_name: string, cls: any) => (Recorder = cls);
  new Function(source)();
  return new Recorder();
}

describe('Aufnahme-Worklet', () => {
  test('beginnt genau am verlangten Frame und verliert am Ende nichts', () => {
    const scope = globalThis as Record<string, any>;
    const recorder = load();
    recorder.port.onmessage({ data: { type: 'start', from: 1000 } });
    // Jedes Sample trägt seine eigene Frame-Nummer.
    for (scope.currentFrame = 0; scope.currentFrame < 12800; scope.currentFrame += 128) {
      const block = Float32Array.from({ length: 128 }, (_, i) => scope.currentFrame + i);
      recorder.process([[block]]);
    }
    recorder.port.onmessage({ data: { type: 'stop' } });
    const samples = recorder.port.sent.filter((m: any) => m.type === 'chunk').flatMap((m: any) => [...m.samples]);
    expect(samples).toHaveLength(11800);
    expect([samples[0], samples[5000], samples.at(-1)]).toEqual([1000, 6000, 12799]);
    expect(recorder.port.sent.at(-1)).toEqual({ type: 'done' });
    expect(recorder.process([[]])).toBe(false);
  });

  test('füllt Aussetzer mit Stille, damit nichts verrutscht', () => {
    const scope = globalThis as Record<string, any>;
    const recorder = load();
    recorder.port.onmessage({ data: { type: 'start', from: 0 } });
    scope.currentFrame = 0;
    recorder.process([[]]);
    recorder.flush();
    expect(recorder.port.sent[0].samples).toEqual(new Float32Array(128));
  });
});
