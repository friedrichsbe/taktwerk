import { describe, expect, test } from 'vitest';
import { credit, formatDuration, monthGrid, noteValue, Sitting, toCsv, weekStart, weekTotals, type Entry } from './practice';

const at = (day: number, hour = 10, minute = 0) => new Date(2026, 2, day, hour, minute).getTime();
const entry = (extra: Partial<Entry> = {}): Entry => ({
  id: 'a',
  startedAt: at(9),
  endedAt: at(9, 10, 10),
  seconds: 600,
  instrument: 'trompete',
  source: 'takt',
  ...extra,
});

describe('Gutschreiben', () => {
  const add = (entries: Entry[], extra: Partial<Parameters<typeof credit>[1]>) =>
    credit(entries, { instrument: 'trompete', source: 'takt', seconds: 60, now: at(9, 10, 13), min: 30, id: 'neu', ...extra });

  test('hängt an die laufende Einheit an, solange die Pause kurz war', () => {
    const { entries } = add([entry()], { source: 'studio' });
    expect(entries).toEqual([entry({ seconds: 660, endedAt: at(9, 10, 13), source: 'studio' })]);
  });

  test('beginnt neu nach langer Pause, beim anderen Instrument und nach Handeinträgen', () => {
    expect(add([entry()], { now: at(9, 11) }).entries).toHaveLength(2);
    expect(add([entry()], { instrument: 'gitarre' }).entries).toHaveLength(2);
    expect(add([entry({ source: 'hand' })], {}).entries).toHaveLength(2);
  });

  test('hält Versehen aus dem Heft heraus', () => {
    expect(add([], { seconds: 12 })).toEqual({ entries: [], used: false });
    expect(add([], { seconds: 0 }).used).toBe(false);
  });
});

describe('Sitzung', () => {
  const run = (maxGap: number) => {
    const clock = { now: at(1) };
    const saved: number[] = [];
    const make = () =>
      new Sitting('gitarre', 'tuner', maxGap, (_i, _s, seconds) => (saved.push(seconds), true), () => clock.now);
    return { clock, saved, make };
  };

  test('zählt nur Zeit mit Lebenszeichen', () => {
    const { clock, saved, make } = run(10_000);
    const sitting = make();
    for (const step of [0, 5, 5, 600, 4]) {
      clock.now += step * 1000;
      sitting.ping();
    }
    sitting.flush();
    expect(saved.reduce((a, b) => a + b, 0)).toBe(14);
  });

  test('zählt zwei gleichzeitige Sitzungen nicht doppelt', () => {
    const { clock, saved, make } = run(10_000);
    clock.now = at(2);
    const a = make();
    const b = make();
    for (let i = 0; i <= 10; i++) {
      a.ping();
      clock.now += 500;
      b.ping();
      clock.now += 500;
    }
    a.flush();
    b.flush();
    expect(saved.reduce((x, y) => x + y, 0)).toBeCloseTo(10.5);
  });
});

describe('Auswertung', () => {
  test('beginnt Wochen am Montag und trennt die Instrumente', () => {
    expect(weekStart(at(15, 23))).toBe(at(9, 0));
    const weeks = weekTotals([entry(), entry({ instrument: 'gitarre', seconds: 300, startedAt: at(2) })], at(12), 2);
    expect(weeks.map((w) => [w.trompete, w.gitarre])).toEqual([
      [0, 300],
      [600, 0],
    ]);
  });

  test('legt den Monat in ganze Wochen', () => {
    const march = monthGrid(2026, 2); // der 1. März 2026 ist ein Sonntag
    expect(march.slice(0, 8)).toEqual([null, null, null, null, null, null, 1, 2]);
    expect(march.length % 7).toBe(0);
    expect(march.filter(Boolean)).toHaveLength(31);
  });

  test('übersetzt Zeit in Notenwerte und Worte', () => {
    expect([0, 300, 900, 1800, 3600].map(noteValue)).toEqual([0, 1, 2, 3, 4]);
    expect([20, 1500, 3600, 5400].map(formatDuration)).toEqual(['1 Min', '25 Min', '1 Std', '1 Std 30 Min']);
  });

  test('schreibt CSV, das keine Formeln ausführt', () => {
    const csv = toCsv([entry({ note: '=HYPERLINK("x")' })]);
    expect(csv.split('\r\n')[1]).toBe('"2026-03-09";"10:00";"10";"trompete";"takt";"\'=HYPERLINK(""x"")"');
  });
});
