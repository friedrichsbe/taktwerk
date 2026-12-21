import { describe, expect, it } from 'vitest';
import { detectPitch } from './pitch';
import { hzToMidi, midiToHz, nearestNote, nearestString, noteName, octave, staffPosition, TUNINGS } from './notes';
import { Tracker } from './tracker';

const RATE = 48000;

/** `partials[k]` ist die Lautstärke des (k+1)-ten Teiltons. */
function tone(hz: number, partials: number[], { rate = RATE, length = 4096, level = 0.3, decay = 0, noise = 0 } = {}) {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const t = i / rate;
    let v = 0;
    partials.forEach((a, k) => (v += a * Math.sin(2 * Math.PI * hz * (k + 1) * t + k)));
    out[i] = level * Math.exp(-t * decay) * v + noise * random();
  }
  return out;
}
const cents = (a: number, b: number) => 1200 * Math.log2(a / b);
import { Collector, ENOUGH, record, tendencies, worst, type Stats } from './tendency';

describe('Tonhöhe', () => {
  it.each([82.41, 110, 233.08, 442, 932.3, 1396.9])('Sinus %f Hz auf weniger als 1 Cent', (hz) => {
    const found = detectPitch(tone(hz, [1]), RATE)!;
    expect(Math.abs(cents(found.hz, hz))).toBeLessThan(1);
  });

  it('Blechklang mit schwachem Grundton landet nicht in der falschen Oktave', () => {
    for (const hz of [174.6, 233.08, 466.16, 698.5]) {
      const found = detectPitch(tone(hz, [0.25, 1, 0.9, 0.7, 0.5, 0.3]), RATE)!;
      expect(Math.abs(cents(found.hz, hz))).toBeLessThan(1.5);
    }
  });

  it('ausklingende tiefe Gitarrensaite, auch bei 44,1 kHz und mit etwas Rauschen', () => {
    for (const rate of [44100, 48000]) {
      const signal = tone(82.41, [0.6, 1, 0.5, 0.3, 0.2], { rate, decay: 6, noise: 0.005 });
      const found = detectPitch(signal, rate)!;
      expect(Math.abs(cents(found.hz, 82.41))).toBeLessThan(2);
    }
  });

  it('erkennt Stille und Rauschen als „kein Ton“', () => {
    expect(detectPitch(new Float32Array(4096), RATE)).toBeNull();
    expect(detectPitch(tone(440, [1], { level: 0.001 }), RATE)).toBeNull();
    expect(detectPitch(tone(440, [0], { noise: 0.3 }), RATE)).toBeNull();
  });
});

describe('Noten', () => {
  it('rechnet Stimmton und Halbtöne um', () => {
    expect(hzToMidi(442, 442)).toBe(69);
    expect(midiToHz(57, 440)).toBeCloseTo(220);
    expect(nearestNote(446, 442).cents).toBeCloseTo(15.6, 1);
  });

  it('B-Trompete: klingendes b ist ein gegriffenes c', () => {
    const sounding = nearestNote(233.08, 440).midi;
    expect(noteName(sounding, 'de')).toBe('B');
    expect(noteName(sounding, 'int')).toBe('B♭');
    expect(noteName(sounding + 2, 'de')).toBe('C');
    expect(octave(sounding + 2)).toBe(4);
  });

  it('unterscheidet H und B', () => {
    expect([noteName(71, 'de'), noteName(70, 'de')]).toEqual(['H', 'B']);
  });

  it('findet die Gitarrensaite, auch wenn sie weit verstimmt ist', () => {
    const [standard] = TUNINGS;
    expect(nearestString(79, 440, standard.strings, null)).toMatchObject({ index: 0 });
    expect(nearestString(146.8, 440, standard.strings, null)).toMatchObject({ index: 2 });
    const locked = nearestString(82.41, 440, standard.strings, 1);
    expect(locked.midi).toBe(45);
    expect(locked.cents).toBeCloseTo(-500, 0);
  });

  it('setzt Noten richtig auf die Linien', () => {
    expect(staffPosition(64)).toEqual({ step: 0, accidental: null }); // e' auf der untersten Linie
    expect(staffPosition(60)).toEqual({ step: -2, accidental: null }); // c' auf der Hilfslinie
    expect(staffPosition(77)).toEqual({ step: 8, accidental: null }); // f'' auf der obersten
    expect(staffPosition(70)).toEqual({ step: 4, accidental: '♭' }); // b' mit ♭ auf der H-Linie
    expect(staffPosition(66)).toEqual({ step: 1, accidental: '♯' });
  });
});

describe('Anzeige beruhigen', () => {
  const pitch = (hz: number) => ({ hz, clarity: 0.99 });

  it('überspringt den Anschlag und glättet Ausreißer', () => {
    const tracker = new Tracker();
    expect(tracker.push(pitch(300), 0.2, 0)).toBeNull(); // Anschlag
    expect(tracker.push(pitch(440), 0.2, 80)).toBeNull();
    expect(tracker.push(pitch(441), 0.2, 130)).toBe(441);
    tracker.push(pitch(446), 0.2, 180);
    expect(tracker.push(pitch(440.5), 0.2, 230)).toBe(441);
  });

  it('hält den Ton kurz und lässt ihn dann los', () => {
    const tracker = new Tracker();
    tracker.push(pitch(440), 0.01, 0);
    tracker.push(pitch(440), 0.01, 50);
    expect(tracker.push(null, 0, 400)).toBe(440);
    expect(tracker.push(null, 0, 900)).toBeNull();
  });
});

describe('Tendenzen', () => {
  it('zählt nur ausgehaltene Töne', () => {
    const collector = new Collector();
    const taken = Array.from({ length: 10 }, () => collector.add(69, 8));
    expect(taken.filter(Boolean)).toHaveLength(4);
    expect(collector.add(71, 8)).toBe(false); // neuer Ton, neuer Ansatz
    for (let i = 0; i < 8; i++) collector.add(71, 0);
    expect(collector.add(71, 48)).toBe(false);
    expect(collector.add(null, 0)).toBe(false);
  });

  it('mittelt und nennt die auffälligsten Töne', () => {
    let stats: Stats = {};
    for (let i = 0; i < ENOUGH; i++) {
      stats = record(stats, 72, 14);
      stats = record(stats, 60, -7);
      stats = record(stats, 65, 1);
    }
    stats = record(stats, 80, 30); // zu selten
    expect(tendencies(stats).map((t) => [t.midi, Math.round(t.cents)])).toEqual([[60, -7], [65, 1], [72, 14]]);
    expect(worst(tendencies(stats)).map((t) => t.midi)).toEqual([72, 60]);
  });

  it('vergisst Altes langsam', () => {
    let stats: Stats = { 69: { n: 2000, sum: 20000 } };
    stats = record(stats, 69, 10);
    expect(stats[69]).toEqual({ n: 1001, sum: 10010 });
  });
});
