import { describe, expect, test } from 'vitest';
import { positionAt, type BeatEvent } from './timeline';

const event = (beat: number, frame: number): BeatEvent => ({ beat, frame, beats: 4, framesPerBeat: 1000 });

describe('positionAt', () => {
  test('zeigt den hörbaren Schlag, auch wenn der nächste schon gemeldet ist', () => {
    const events = [event(0, 1000), event(1, 2000)];
    expect(positionAt(events, 1750)).toEqual({ beat: 0, beats: 4, t: 0.75 });
    expect(positionAt(events, 2000)).toEqual({ beat: 1, beats: 4, t: 0 });
    expect(events).toHaveLength(1);
  });

  test('bleibt vor dem Auftakt am Anfang und nach dem letzten Schlag am Ende', () => {
    expect(positionAt([event(-1, 500)], 100)?.t).toBe(0);
    expect(positionAt([event(3, 500)], 9999)?.t).toBe(1);
    expect(positionAt([], 0)).toBeNull();
  });
});
