import { expect, test } from 'vitest';
import { ladder, mergePieces, practised, whenPractised, type Piece } from './pieces';

const piece: Piece = { id: 'a', name: 'Etüde', instrument: 'trompete', meter: '4/4', start: 72, now: 92, goal: 120, lastAt: null };

test('die Treppe geht vom Anfang bis zum Ziel und enthält das letzte Tempo', () => {
  for (let now = 60; now <= 130; now++) {
    const steps = ladder({ ...piece, now });
    expect(steps).toContain(now);
    expect(steps[0]).toBe(Math.min(72, now));
    expect(steps.at(-1)).toBe(Math.max(120, now));
    expect(steps.length).toBeLessThanOrEqual(7);
    steps.slice(1).forEach((s, i) => expect(s).toBeGreaterThan(steps[i]));
  }
  expect(ladder({ start: 90, now: 90, goal: 90 })).toEqual([90]);
  expect(ladder({ start: 90, now: 90, goal: 91 })).toEqual([90, 91]);
  expect(ladder({ start: 90, now: 91, goal: 92 })).toEqual([90, 91, 92]);
});

test('merkt sich das letzte Tempo nur beim geübten Stück', () => {
  const [a, b] = practised([piece, { ...piece, id: 'b' }], 'a', 104, '3/4', 5);
  expect(a).toEqual({ ...piece, now: 104, meter: '3/4', lastAt: 5 });
  expect(b.now).toBe(92);
});

test('sagt, wann zuletzt geübt wurde', () => {
  const now = new Date(2026, 11, 22, 8).getTime();
  expect(whenPractised(null, now)).toBe('noch nicht geübt');
  expect(whenPractised(now - 3600e3, now)).toBe('heute');
  expect(whenPractised(new Date(2026, 11, 21, 23, 50).getTime(), now)).toBe('gestern');
  expect(whenPractised(new Date(2026, 11, 20, 9).getTime(), now)).toBe('am Sonntag');
  expect(whenPractised(new Date(2026, 11, 3, 9).getTime(), now)).toBe('am 3. Dezember');
});

test('nimmt aus Sicherungen nur saubere Stücke und nichts doppelt', () => {
  const bad = [piece, { ...piece, id: 'b', meter: '99/1' }, { ...piece, id: 'c', now: 'x' }, { ...piece, id: 'd', name: ' ' }, null];
  expect(mergePieces([piece], bad)).toEqual([piece]);
  expect(mergePieces([], [{ ...piece, goal: 9999, fremd: 1 }])).toEqual([{ ...piece, goal: 300 }]);
  expect(mergePieces([], 'unsinn')).toEqual([]);
});
