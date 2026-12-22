import { beforeAll, describe, expect, test } from 'vitest';
import source from '../../public/click.worklet.js?raw';
import { buildPattern, defaultLevels, meterById, type Level } from '../takt/meters';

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
    for (let i = 0; i < 128; i++) out.push(block[i]);
    scope.currentFrame += 128;
  }
  return out;
}

const pattern = (id: string, subdivision = 0, swing = 50, levels?: Level[]) => {
  const meter = meterById(id);
  return buildPattern(meter, levels ?? defaultLevels(meter), subdivision, swing);
};
function start(bpm: number, p = pattern('4/4'), sound = 'holz') {
  scope.currentFrame = 0;
  const processor = new Click();
  processor.port.onmessage({ data: { type: 'start', bpm, pattern: p, sound, run: 1 } });
  return processor;
}
const beatsOf = (processor: any) => processor.port.sent.filter((m: any) => m.beat >= 0);
/** Wo im Ton ein Klick beginnt: erstes hörbares Sample nach mindestens 20 ms Ruhe. */
function onsets(audio: number[]) {
  const found: number[] = [];
  let quiet = Infinity;
  audio.forEach((v, i) => {
    if (Math.abs(v) > 0.001) {
      if (quiet > 960) found.push(i);
      quiet = 0;
    } else quiet++;
  });
  return found;
}
const near = (actual: number[], expected: number[]) => {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((v, i) => expect(Math.abs(v - expected[i]), `Klick ${i}`).toBeLessThan(48));
};

describe('Click-Worklet', () => {
  test('setzt nach einem stillen Auftakt jeden Schlag aufs Sample, auch bei krummem Tempo', () => {
    const processor = start(92);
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
    const processor = start(120);
    render(processor, 0.75);
    processor.port.onmessage({ data: { type: 'set', bpm: 60, pattern: pattern('3/4'), sound: 'holz' } });
    render(processor, 3);
    expect(beatsOf(processor).slice(0, 3).map((m: any) => m.frame)).toEqual([24000, 48000, 96000]);
    expect(beatsOf(processor)[1].beats).toBe(3);
  });

  test('dirigiert 7/8 in drei ungleich langen Schlägen und klickt jede Achtel', () => {
    const processor = start(240, pattern('7/8 2+2+3'));
    const audio = render(processor, 3.6);
    const eighth = 12000;
    expect(beatsOf(processor).slice(0, 4).map((m: any) => [m.beat, m.frame, m.framesPerBeat, m.unit])).toEqual([
      [0, 36000, 2 * eighth, 0], // Auftakt so lang wie der letzte Schlag: drei Achtel
      [1, 60000, 2 * eighth, 2],
      [2, 84000, 3 * eighth, 4],
      [0, 120000, 2 * eighth, 0],
    ]);
    near(onsets(audio).slice(0, 8), Array.from({ length: 8 }, (_, i) => 36000 + i * eighth));
  });

  test('unterteilt mit Swing und lässt stumme Schläge samt Unterteilung aus', () => {
    const processor = start(60, pattern('2/4', 2, 66, [3, 0]));
    const audio = render(processor, 4.9);
    // Auftakt 1 s, dann Schlag 1 mit Nachschlag bei 66 %, Schlag 2 stumm.
    near(onsets(audio), [48000, 48000 + 31680, 144000, 144000 + 31680]);
    expect(beatsOf(processor).map((m: any) => m.beat)).toEqual([0, 1, 0, 1]);
  });

  test('jeder Klang ist hörbar, übersteuert nicht, „stumm“ schweigt', () => {
    for (const sound of ['holz', 'rand', 'hell', 'piep', 'stumm']) {
      const peak = Math.max(...render(start(120, pattern('4/4', 4), sound), 1.2).map(Math.abs));
      if (sound === 'stumm') expect(peak).toBe(0);
      else {
        expect(peak, sound).toBeGreaterThan(0.25);
        expect(peak, sound).toBeLessThanOrEqual(1);
      }
    }
  });

  test('beginnt und endet für das Studio auf vorgegebenen Frames', () => {
    scope.currentFrame = 0;
    const processor = new Click();
    processor.port.onmessage({ data: { type: 'start', bpm: 120, pattern: pattern('4/4'), sound: 'holz', run: 1, at: 1000, until: 97000 } });
    near(onsets(render(processor, 3)), [1000, 25000, 49000, 73000]);
  });

  test('schweigt nach Stopp', () => {
    const processor = start(120);
    render(processor, 1);
    processor.port.onmessage({ data: { type: 'stop' } });
    expect(Math.max(...render(processor, 2).map(Math.abs))).toBe(0);
  });

  test('spielt eine vorgegebene Liste aufs Sample genau', () => {
    scope.currentFrame = 0;
    const processor = new Click();
    const frames = [4800, 19200, 26400.4, 72000];
    processor.port.onmessage({ data: { type: 'list', ticks: frames.map((frame) => ({ frame, level: 2 })), sound: 'holz' } });
    near(onsets(render(processor, 2)), frames);
  });
});

describe('Tempo-Treppe', () => {
  const run = (extra: Record<string, unknown>, seconds = 20) => {
    scope.currentFrame = 0;
    const processor = new Click();
    processor.port.onmessage({ data: { type: 'start', bpm: 120, pattern: pattern('2/4'), sound: 'holz', run: 1, ...extra } });
    const audio = render(processor, seconds);
    return { processor, audio };
  };

  test('steigt alle zwei Takte um die Stufe und bleibt am Ziel', () => {
    const { processor } = run({ trainer: { step: 30, every: 2, target: 170 } });
    const downbeats = beatsOf(processor).filter((m: any) => m.beat === 0).map((m: any) => m.bpm);
    expect(downbeats.slice(0, 7)).toEqual([120, 120, 150, 150, 170, 170, 170]);
  });

  test('behält die erreichte Stufe, wenn sich nur der Klang ändert', () => {
    const { processor } = run({ trainer: { step: 30, every: 1, target: 180 } }, 3);
    processor.port.onmessage({ data: { type: 'set', bpm: 120, pattern: pattern('2/4'), sound: 'rand', trainer: { step: 30, every: 1, target: 180 } } });
    render(processor, 1);
    expect(processor.bpm).toBe(180);
    processor.port.onmessage({ data: { type: 'set', bpm: 90, pattern: pattern('2/4'), sound: 'rand', trainer: null } });
    render(processor, 2);
    expect(processor.bpm).toBe(90);
  });

  test('steigt nach einem von Hand gewählten Tempo von dort weiter', () => {
    const trainer = { step: 10, every: 1, target: 200 };
    const { processor } = run({ trainer }, 4);
    const reached = processor.bpm;
    expect(reached).toBeGreaterThan(130);
    processor.port.sent.length = 0;
    processor.port.onmessage({ data: { type: 'tempo', bpm: reached + 1 } });
    render(processor, 3);
    const tempi = beatsOf(processor).map((m: any) => m.bpm);
    expect(tempi[0]).toBeGreaterThanOrEqual(reached + 1);
    tempi.slice(1).forEach((bpm: number, i: number) => expect(bpm).toBeGreaterThanOrEqual(tempi[i]));
  });

  test('lässt jeden vierten Takt schweigen, zählt aber weiter', () => {
    const { processor, audio } = run({ gap: 4 }, 8.4);
    // 2/4 bei 120: Auftakt 0,5 s, Takt 4 liegt bei 3,5 bis 4,5 s, Takt 8 bei 7,5 bis 8,5 s.
    expect(onsets(audio).filter((i) => i > 3.45 * 48000 && i < 4.45 * 48000)).toHaveLength(0);
    expect(onsets(audio).filter((i) => i > 4.45 * 48000 && i < 5.45 * 48000)).toHaveLength(2);
    expect(beatsOf(processor).length).toBeGreaterThanOrEqual(16);
  });
});
