import { describe, expect, test } from 'vitest';
import { packProject, unpackProject } from './bundle';
import { newProject } from './model';
import { impulse, placeAt, PRESETS, ROOMS, seatOf, stripSettings } from './stage';

const project = newProject('Probe');
const [guitar] = project.tracks;

describe('Bühne und Raum', () => {
  test('ohne Einstellungen bleibt alles, wie es war', () => {
    const s = stripSettings(project, guitar);
    expect(s).toMatchObject({ gain: 1, pan: 0, send: 0, low: 0, mid: 0, high: 0 });
    expect(s.comp.ratio).toBe(1);
  });

  test('hinten ist leiser und halliger, vorn lauter', () => {
    const room = { ...project, room: 'saal' as const };
    const front = stripSettings(room, { ...guitar, depth: 0 });
    const back = stripSettings(room, { ...guitar, depth: 1 });
    expect(back.gain).toBeLessThan(front.gain);
    expect(back.send).toBeGreaterThan(front.send);
    // Vorn hört man erst die Stimme, dann den Raum.
    expect(front.delay).toBeGreaterThan(back.delay);
  });

  test('trocken anhören nimmt Klang und Raum weg, nicht Lautstärke und Seite', () => {
    const dry = { ...project, room: 'saal' as const, effects: false };
    const s = stripSettings(dry, { ...guitar, volume: 0.5, pan: -1, depth: 1, tone: PRESETS[1].tone });
    expect(s).toMatchObject({ gain: 0.5, pan: -1, send: 0, mid: 0, cutHz: 10 });
  });

  test('jeder Raum klingt anders lang, immer gleich und mit gleicher Kraft', () => {
    expect(impulse('ohne', 48000)).toBeNull();
    for (const room of ROOMS.slice(1)) {
      const [left, right] = impulse(room.id, 8000)!;
      expect(left.length).toBe(Math.round(room.predelay * 8000) + Math.round(room.seconds * 8000));
      expect(left.reduce((sum, v) => sum + v * v, 0)).toBeCloseTo(1, 3);
      expect(left).not.toEqual(right);
      expect(impulse(room.id, 8000)![0]).toEqual(left);
      // Am Ende ist der Hall verklungen.
      expect(Math.max(...left.slice(-80).map(Math.abs))).toBeLessThan(0.002);
    }
  });

  test('Platz auf der Bühne hin und zurück', () => {
    for (const [pan, depth] of [[0, 0], [-1, 0.5], [0.4, 1], [1, 0.3]]) {
      const [x, y] = seatOf(pan, depth);
      const back = placeAt(x, y);
      expect(back.pan).toBeCloseTo(pan, 1);
      expect(back.depth).toBeCloseTo(depth, 1);
    }
    expect(placeAt(-500, 900)).toEqual({ pan: -1, depth: 0 });
    expect(placeAt(900, -500)).toEqual({ pan: 1, depth: 1 });
  });

  test('Sicherung behält Klang und Raum und begrenzt Unsinn', () => {
    const original = {
      ...project,
      room: 'kirche' as const,
      roomAmount: 0.8,
      tracks: [{ ...guitar, depth: 0.9, tone: { preset: 'gitarre' as const, low: 99, mid: -3, high: 1, cut: true } }],
    };
    const { project: back } = unpackProject(packProject(original, new Map()));
    expect(back).toMatchObject({ room: 'kirche', roomAmount: 0.8 });
    expect(back.tracks[0]).toMatchObject({ depth: 0.9, tone: { preset: 'gitarre', low: 12, mid: -3, high: 1, cut: true } });
  });
});
