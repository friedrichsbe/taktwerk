import { describe, expect, test } from 'vitest';
import { clampBpm, stairs, tapTempo, tempoTerm } from './tempo';

describe('tempo', () => {
  test('begrenzt und benennt', () => {
    expect([clampBpm(5), clampBpm(999), clampBpm(92.4)]).toEqual([20, 300, 92]);
    expect([tempoTerm(50), tempoTerm(92), tempoTerm(132), tempoTerm(200)]).toEqual(['Largo', 'Andante', 'Allegro', 'Presto']);
  });

  test('misst angetippte Schläge und verzeiht einen Ausreißer', () => {
    const taps: number[] = [];
    expect(tapTempo(taps, 0)).toBeNull();
    for (const time of [500, 1000, 1800, 2300]) tapTempo(taps, time);
    expect(tapTempo(taps, 2800)).toBe(120);
  });

  test('fängt nach einer Pause neu an', () => {
    const taps: number[] = [];
    tapTempo(taps, 0);
    tapTempo(taps, 500);
    expect(tapTempo(taps, 9000)).toBeNull();
    expect(tapTempo(taps, 10000)).toBe(60);
  });
});

test('Stufen der Treppe hinauf und hinab', () => {
  expect(stairs(100, 110, 4)).toEqual([100, 104, 108, 110]);
  expect(stairs(90, 80, 5)).toEqual([90, 85, 80]);
  expect(stairs(60, 60, 4)).toEqual([60]);
});
