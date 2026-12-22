import { describe, expect, test } from 'vitest';
import { newTrack, type Instrument, type Take, type Track } from './model';
import { moodOf, seats, WIDTH } from './orchestra';

const take = { id: 'a' } as Take;
const recorded = (part: Partial<Track> = {}): Track => ({ ...newTrack('Trompete', 'trompete'), takes: [take], activeTake: 'a', ...part });

describe('Orchester', () => {
  test('ohne Aufnahme bleibt der Platz leer, auch wenn die Stimme stumm ist', () => {
    const empty = { ...newTrack('Gitarre', 'gitarre'), mute: true };
    expect(moodOf(empty, [empty])).toBe('leer');
  });

  test('Stumme schlafen, und bei einem Solo alle anderen', () => {
    const muted = recorded({ mute: true });
    const other = recorded();
    expect(moodOf(muted, [muted, other])).toBe('schlaf');
    expect(moodOf(other, [muted, other])).toBe('wach');
    const solo = recorded({ solo: true });
    expect(moodOf(other, [other, solo], true)).toBe('schlaf');
    expect(moodOf(solo, [other, solo], true)).toBe('froh');
  });

  test('bis zu acht Vögel passen nebeneinander ins Bild', () => {
    const kinds: Instrument[] = ['gitarre', 'trompete', 'trompete', 'andere', 'trompete', 'gitarre', 'andere', 'trompete'];
    for (let n = 1; n <= 8; n++) {
      const places = seats(kinds.slice(0, n));
      // Von der Mitte bis zum Trichter sind es 66 Einheiten.
      for (const { x, scale } of places) expect(x + 66 * scale).toBeLessThanOrEqual(WIDTH);
      for (let i = 1; i < n; i++) expect(places[i].x).toBeGreaterThan(places[i - 1].x);
    }
  });
});
