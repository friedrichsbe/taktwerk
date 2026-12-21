import { describe, expect, test } from 'vitest';
import { positionAt, type BeatEvent } from './timeline';

const event = (beat: number, frame: number, unit = beat, span = 1): BeatEvent => ({
  beat,
  frame,
  unit,
  span,
  beats: 4,
  figure: '4',
  framesPerBeat: 1000 * span,
});

describe('positionAt', () => {
  test('zeigt den hörbaren Schlag, auch wenn der nächste schon gemeldet ist', () => {
    const events = [event(0, 1000), event(1, 2000)];
    expect(positionAt(events, 1750)).toEqual({ beat: 0, beats: 4, figure: '4', unit: 0, t: 0.75 });
    expect(positionAt(events, 2000)).toEqual({ beat: 1, beats: 4, figure: '4', unit: 1, t: 0 });
    expect(events).toHaveLength(1);
  });

  test('zählt in einem langen Schlag die Einheiten durch', () => {
    // Dritter Schlag im 7/8 (2+2+3): Einheiten 4, 5, 6.
    const events = [event(2, 0, 4, 3)];
    expect([0, 999, 1000, 2500, 9999].map((frame) => positionAt(events, frame)!.unit)).toEqual([4, 4, 5, 6, 6]);
  });

  test('bleibt vor dem Auftakt am Anfang und nach dem letzten Schlag am Ende', () => {
    expect(positionAt([event(-1, 500)], 100)).toMatchObject({ t: 0, unit: -1 });
    expect(positionAt([event(3, 500)], 9999)?.t).toBe(1);
    expect(positionAt([], 0)).toBeNull();
  });
});
