import { describe, expect, test } from 'vitest';
import { clampBpm, tapTempo, tempoTerm } from './tempo';

describe('tempo', () => {
  test('begrenzt und benennt', () => {
    expect([clampBpm(5), clampBpm(999), clampBpm(92.4)]).toEqual([30, 240, 92]);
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
