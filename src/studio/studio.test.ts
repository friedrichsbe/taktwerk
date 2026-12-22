import { strToU8, zipSync } from 'fflate';
import { describe, expect, test } from 'vitest';
import { mergeEntries, type Entry } from '../heft/practice';
import { packAll, packProject, unpackAll, unpackProject } from './bundle';
import { concat } from './journal';
import { makeChirp, measureLatency } from './latency';
import { audibleTracks, duration, limit, newProject, patch, peaksOf, isClipped, resample, restore, takeStart, toInt16, type Take } from './model';
import { decodeWav, encodeWav } from './wav';

const take = (id: string, frames: number, extra: Partial<Take> = {}): Take => ({
  id,
  createdAt: 1,
  sampleRate: 48000,
  frames,
  start: 0,
  nudgeMs: 0,
  peaks: [],
  ...extra,
});

describe('Stück', () => {
  test('solo schlägt alles, stumm schweigt immer', () => {
    const { tracks } = newProject('x');
    expect(audibleTracks(tracks)).toHaveLength(3);
    tracks[0].mute = true;
    expect(audibleTracks(tracks).map((t) => t.name)).toEqual(['Trompete 1', 'Trompete 2']);
    tracks[0].solo = true;
    tracks[2].solo = true;
    expect(audibleTracks(tracks).map((t) => t.name)).toEqual(['Trompete 2']);
  });

  test('Länge richtet sich nach dem längsten aktiven Take samt Versatz', () => {
    const project = newProject('x');
    expect(duration(project)).toBe(0);
    project.tracks[0].takes = [take('a', 96000), take('b', 480000)];
    project.tracks[0].activeTake = 'a';
    project.tracks[1].takes = [take('c', 48000, { start: 3, nudgeMs: -500 })];
    project.tracks[1].activeTake = 'c';
    expect(takeStart(project.tracks[1].takes[0])).toBe(2.5);
    expect(duration(project)).toBe(3.5);
  });

  test('macht die ganze Mischung leiser, wenn sie übersteuern würde', () => {
    const quiet = [new Float32Array([0.5, -0.5])];
    limit(quiet);
    expect(quiet[0][0]).toBe(0.5);
    const loud = [new Float32Array([1.98, 0]), new Float32Array([0, -0.99])];
    limit(loud);
    expect(loud[0][0]).toBeCloseTo(0.99);
    expect(loud[1][1]).toBeCloseTo(-0.495);
  });

  test('rechnet andere Abtastraten um', () => {
    const source = new Int16Array([0, 100, 200, 300]);
    expect(resample(source, 48000, 48000)).toBe(source);
    expect([...resample(source, 1, 2)]).toEqual([0, 50, 100, 150, 200, 250, 300, 300]);
    expect(resample(new Int16Array(44100), 44100, 48000)).toHaveLength(48000);
  });

  test('merkt Übersteuern, aber nicht jede einzelne Spitze', () => {
    const take = new Int16Array(48000);
    take.fill(32767, 0, 10);
    expect(isClipped(take)).toBe(false);
    take.fill(-32768, 100, 200);
    expect(isClipped(take)).toBe(true);
  });

  test('setzt aufgenommene Stücke wieder zusammen', () => {
    expect([...concat([new Int16Array([1, 2]), new Int16Array([3])])]).toEqual([1, 2, 3]);
    expect(concat([new Int16Array([1])])).toBeInstanceOf(Int16Array);
    expect(concat([])).toHaveLength(0);
  });

  test('zeichnet die Spitzen', () => {
    expect(peaksOf(new Float32Array([0, -0.5, 0.25, 1]), 40)).toEqual([0.5, 1]);
    expect(peaksOf(toInt16(new Float32Array([1, -1])), 8)).toEqual([1, 1]);
    // Vier Minuten: genug Spitzen, um beim Vergrößern Einsätze zu erkennen.
    expect(peaksOf(new Int16Array(240 * 1000), 1000)).toHaveLength(4800);
  });
});

describe('Eine Stelle neu einspielen', () => {
  const rate = 1000; // 30 Samples Übergang
  const tone = (seconds: number, value: number, start: number, sampleRate = rate) => ({ samples: new Int16Array(seconds * sampleRate).fill(value), sampleRate, start });

  test('ersetzt nur die Stelle, davor und danach bleibt das Alte Sample für Sample', () => {
    const { samples, start } = patch(tone(10, 1000, 0), tone(4, -2000, 3.96), 6);
    expect(start).toBe(0);
    expect(samples).toHaveLength(10000);
    expect(new Set(samples.subarray(0, 3960))).toEqual(new Set([1000]));
    // Bei Sekunde 4 ist der Übergang schon vorbei, der erste Ton bleibt also unbeschnitten.
    expect(new Set(samples.subarray(3990, 6000))).toEqual(new Set([-2000]));
    expect(new Set(samples.subarray(6030))).toEqual(new Set([1000]));
  });

  test('verlängert den alten Take, auch mit Lücke dazwischen', () => {
    const { samples } = patch(tone(2, 1000, 0), tone(2, 500, 3));
    expect(samples).toHaveLength(5000);
    expect(samples[2500]).toBe(0);
    expect(samples[4000]).toBe(500);
  });

  test('beachtet Versatz und andere Abtastrate des alten Takes', () => {
    const early = patch(tone(4, 1000, -0.5), tone(1, 500, 1), 2);
    expect(early.start).toBe(0);
    expect(early.samples).toHaveLength(3500);
    const other = patch(tone(4, 1000, 1, 500), tone(1, 500, 2), 3);
    expect(other.start).toBe(1);
    expect(other.samples).toHaveLength(4000);
  });

  test('schneidet auch auf einer leeren Stimme am Ende der Stelle ab', () => {
    const { samples, start } = patch(null, tone(5, 700, 2), 4);
    expect(start).toBe(2);
    expect(samples).toHaveLength(2030);
    expect(samples[0]).toBe(700);
  });
});

describe('Rückgängig', () => {
  const take = (id: string): Take => ({ id, createdAt: 0, sampleRate: 48000, frames: 48000, start: 0, nudgeMs: 0, peaks: [] });
  const section = (id: string) => ({ id, name: id, bars: 4, meter: '4/4', bpm: 90, ramp: false, fermata: 0, repeat: false });
  const piece = () => {
    const p = newProject('Test');
    p.tracks[0] = { ...p.tracks[0], takes: [take('a'), take('b')], activeTake: 'b' };
    return p;
  };
  const withFirst = (p: ReturnType<typeof piece>, part: object) => ({ ...p, tracks: p.tracks.map((t, i) => (i === 0 ? { ...t, ...part } : t)) });

  test('holt einen Take zurück und behält, was danach aufgenommen wurde', () => {
    const before = piece();
    const after = withFirst(before, { takes: [take('a')], activeTake: 'a' });
    const now = withFirst(after, { takes: [take('a'), take('neu')], activeTake: 'neu', volume: 0.5 });
    const back = restore(before, after, now).tracks[0];
    expect(back.takes.map((t) => t.id)).toEqual(['a', 'b', 'neu']);
    expect(back.activeTake).toBe('neu');
    expect(back.volume).toBe(0.5);
  });

  test('stellt ohne weitere Änderung genau den alten Stand her', () => {
    const before = piece();
    const after = withFirst(before, { takes: [take('a')], activeTake: 'a' });
    expect(restore(before, after, after)).toEqual(before);
  });

  test('setzt Stimme und Abschnitt an ihren alten Platz', () => {
    const before = { ...piece(), sections: [section('A'), section('B')] };
    const ids = before.tracks.map((t) => t.id);
    const noTrack = { ...before, tracks: before.tracks.filter((_, i) => i !== 1) };
    expect(restore(before, noTrack, { ...noTrack, title: 'Neu' })).toMatchObject({ title: 'Neu', tracks: ids.map((id) => ({ id })) });
    const noSection = { ...before, sections: [section('B')] };
    expect(restore(before, noSection, noSection).sections!.map((s) => s.id)).toEqual(['A', 'B']);
  });
});

describe('WAV und Sicherung', () => {
  test('WAV überlebt Schreiben und Lesen', () => {
    const samples = new Int16Array([0, 1, -1, 32767, -32768]);
    const read = decodeWav(encodeWav([samples], 44100));
    expect([...read.samples]).toEqual([...samples]);
    expect(read.sampleRate).toBe(44100);
    expect(encodeWav([samples, samples], 48000).length).toBe(44 + 20);
    expect(() => decodeWav(new Uint8Array(60))).toThrow('Keine WAV');
  });

  test('Sicherung bringt Stück und Ton vollständig zurück, mit neuen Kennungen', () => {
    const project = newProject('Herbstlied');
    project.bpm = 112;
    project.meter = '6/8 in 2';
    project.tracks[1].takes = [take('alt', 4, { nudgeMs: 12 }), take('neu', 3, { part: { from: 1, to: 2 } })];
    project.tracks[1].activeTake = 'alt';
    const audio = new Map([
      ['alt', { samples: new Int16Array([1, 2, 3, 4]), sampleRate: 48000 }],
      ['neu', { samples: new Int16Array([5, 6, 7]), sampleRate: 48000 }],
    ]);
    const back = unpackProject(packProject(project, audio));
    expect(back.project).toMatchObject({ title: 'Herbstlied', bpm: 112, meter: '6/8 in 2' });
    expect(back.project.id).not.toBe(project.id);
    expect(back.originalId).toBe(project.id);
    const track = back.project.tracks[1];
    expect(track.takes).toHaveLength(2);
    expect(track.activeTake).toBe(track.takes[0].id);
    expect(track.takes[0].nudgeMs).toBe(12);
    expect(track.takes[1].part).toEqual({ from: 1, to: 2 });
    expect([...back.audio.get(track.takes[1].id)!.samples]).toEqual([5, 6, 7]);
  });

  test('Gesamtsicherung bringt alle Stücke und das Heft zurück', () => {
    const entry: Entry = { id: 'h', startedAt: 1, endedAt: 2, seconds: 60, instrument: 'gitarre', source: 'hand' };
    const bundles = ['Eins', 'Zwei'].map((name) => ({ name, bytes: packProject(newProject(name), new Map()) }));
    const back = unpackAll(packAll(bundles, [entry], ['Pult']))!;
    expect(back.pieces).toEqual(['Pult']);
    expect(back.bundles.map((b) => unpackProject(b).project.title)).toEqual(['Eins', 'Zwei']);
    expect(mergeEntries([], back.practice)).toEqual([entry]);
    // Eine einzelne Sicherung ist keine Gesamtsicherung.
    expect(unpackAll(bundles[0].bytes)).toBeNull();
    expect(unpackAll(zipSync({ 'a.txt': strToU8('x') }))).toBeNull();
  });

  test('nimmt aus fremden Heften nur Sauberes und nichts doppelt', () => {
    const good: Entry = { id: 'a', startedAt: 1, endedAt: 2, seconds: 60, instrument: 'trompete', source: 'takt' };
    const bad = [good, { ...good, id: 'b', seconds: -1 }, { ...good, id: 'c', instrument: 'tuba' }, { ...good, id: 'd', startedAt: 'x' }, null];
    expect(mergeEntries([good], bad)).toEqual([good]);
    expect(mergeEntries([], 'unsinn')).toEqual([]);
  });

  test('weist fremde und kaputte Dateien ab und begrenzt Unsinn', () => {
    expect(() => unpackProject(zipSync({ 'a.txt': strToU8('hallo') }))).toThrow('keine Taktwerk');
    const bundle = zipSync({
      'manifest.json': strToU8(JSON.stringify({ format: 'taktwerk-bundle', schemaVersion: '1.0.0' })),
      'project.json': strToU8(JSON.stringify({ bpm: 9999, meter: '99/1', tracks: [{ volume: 50, pan: -9 }] })),
    });
    const { project } = unpackProject(bundle);
    expect(project).toMatchObject({ bpm: 300, meter: '4/4', title: 'Ohne Titel' });
    expect(project.tracks[0]).toMatchObject({ name: 'Stimme 1', volume: 1.5, pan: -1, activeTake: null });
  });
});

describe('Einmessen', () => {
  test('findet den Versatz aufs Zehntel genau, auch leise im Rauschen', () => {
    const chirp = makeChirp(48000);
    const starts = [4800, 28800, 52800, 76800, 100800];
    const recording = new Float32Array(160000);
    let seed = 3;
    for (let i = 0; i < recording.length; i++) recording[i] = (((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5) * 0.02;
    for (const start of starts) chirp.forEach((v, i) => (recording[start + 7152 + i] += v * 0.2));
    expect(measureLatency(recording, chirp, starts, 48000)).toEqual({ ok: true, ms: 149, found: 5 });
  });

  test('gibt zu, wenn nichts zu hören war', () => {
    expect(measureLatency(new Float32Array(100000), makeChirp(48000), [0, 24000], 48000)).toEqual({ ok: false, found: 0 });
  });
});
