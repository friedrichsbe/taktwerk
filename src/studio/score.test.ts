import { describe, expect, test } from 'vitest';
import { packProject, unpackProject } from './bundle';
import { newProject } from './model';
import { barAt, compile, countIn, endOf, formatTime, labelEvery, newSection, nextLetter, positionIn, snap, ticks, type Section } from './score';

const section = (part: Partial<Section>): Section => ({ ...newSection('s', 'A', '4/4', 120), bars: 2, ...part });
const plain = compile({ bpm: 120, meter: '4/4' }, 10);

describe('Partitur ohne Ablauf', () => {
  test('rechnet Sekunden in Takt und Schlag um, auch im Vorzähler', () => {
    expect(positionIn(plain, 0)).toMatchObject({ bar: 0, beat: 0, t: 0, section: -1 });
    expect(positionIn(plain, 2.75)).toMatchObject({ bar: 1, beat: 1, t: 0.5 });
    expect(positionIn(plain, -0.5)).toMatchObject({ bar: -1, beat: 3, t: 0 });
    expect(endOf(plain)).toBe(10);
  });

  test('kennt ungleich lange Schläge', () => {
    // 7/8 bei 120 Achteln: 0,5 s je Achtel.
    const at = positionIn(compile({ bpm: 120, meter: '7/8 2+2+3' }, 8), 2.5);
    expect(at).toMatchObject({ beat: 2, beats: 3, unit: 5 });
    expect(at.t).toBeCloseTo(1 / 3);
  });

  test('rastet auf Schläge ein', () => {
    expect([snap(plain, 0.7), snap(plain, 0.8), snap(plain, 1.9), snap(plain, -1)]).toEqual([0.5, 1, 2, 0]);
  });
});

describe('Ablauf mit Abschnitten', () => {
  const piece = { bpm: 90, meter: '4/4', sections: [section({}), section({ id: 'b', name: 'B', meter: '3/4', bpm: 60 })] };
  const score = compile(piece);

  test('wechselt Takt und Tempo an der Grenze', () => {
    expect(score.written).toBe(4);
    expect(score.bars.map((b) => b.time)).toEqual([0, 2, 4, 7]);
    expect(positionIn(score, 3.9)).toMatchObject({ section: 0, figure: '4', bar: 1, beat: 3 });
    expect(positionIn(score, 4)).toMatchObject({ section: 1, figure: '3', bar: 2, beat: 0 });
    expect(barAt(score, 6.99)).toBe(2);
    // Dahinter geht es im letzten Takt und Tempo weiter.
    expect(compile(piece, 20).bars.at(-1)).toMatchObject({ section: 1, seconds: 3 });
  });

  test('gleitet Schlag für Schlag und bleibt dann', () => {
    const ramp = compile({ ...piece, sections: [section({}), section({ id: 'b', bpm: 60, ramp: true })] }, 0, 5);
    const lengths = ramp.bars.slice(2, 4).flatMap((b) => b.beats.map((beat) => 60 / beat.seconds));
    expect(lengths.map(Math.round)).toEqual([113, 105, 98, 90, 83, 75, 68, 60]);
    expect(ramp.bars[4].seconds).toBeCloseTo(4);
  });

  test('wiederholt und hält die Fermate erst beim letzten Mal', () => {
    const held = compile({ ...piece, sections: [section({ bars: 1, repeat: true, fermata: 2 })] });
    expect(held.bars.map((b) => b.seconds)).toEqual([2, 3]);
    // Während der Fermate steht der Schlag, danach läuft er aus.
    expect(positionIn(held, 3.5 + 0.9)).toMatchObject({ beat: 3, t: 0, fermata: true });
    expect(positionIn(held, 3.5 + 1.25).t).toBeCloseTo(0.5);
    // Geklickt wird nur einmal zu Beginn des gehaltenen Schlags.
    expect(ticks(held, 3.5, endOf(held))).toEqual([{ time: 3.5, level: 2 }]);
  });

  test('klickt jeden Takt in seinem Maß', () => {
    expect(ticks(score, 4, 7).map((t) => [t.time, t.level])).toEqual([[4, 3], [5, 2], [6, 2]]);
    expect(ticks(score, 3.5, 4.5).map((t) => t.time)).toEqual([3.5, 4]);
    // 6/8 in zwei zählt die Achtel mit.
    const six = compile({ bpm: 60, meter: '6/8 in 2' });
    expect(ticks(six, 0, endOf(six))).toHaveLength(6);
  });

  test('zählt im Maß der Einstiegsstelle vor', () => {
    const lead = countIn(score, 5, 2);
    expect(lead.seconds).toBe(6);
    expect(lead.lastBeat).toBe(1);
    expect(lead.ticks.map((t) => t.time)).toEqual([-6, -5, -4, -3, -2, -1]);
  });

  test('vergibt Buchstaben und schreibt die Zeit', () => {
    expect(nextLetter([])).toBe('A');
    expect(nextLetter([section({}), section({ name: 'C' })])).toBe('B');
    expect([formatTime(0), formatTime(75.9), formatTime(-3)]).toEqual(['0:00', '1:15', '0:00']);
  });

  test('Sicherung behält den Ablauf und begrenzt Unsinn', () => {
    const project = { ...newProject('Probe'), sections: [section({ name: 'B', meter: '7/8 3+2+2', ramp: true }), section({ bars: 1e9, bpm: -5, fermata: 99, meter: 'x' })] };
    const back = unpackProject(packProject(project, new Map())).project.sections!;
    expect(back[0]).toMatchObject({ name: 'B', bars: 2, meter: '7/8 3+2+2', bpm: 120, ramp: true });
    expect(back[1]).toMatchObject({ bars: 200, bpm: 20, fermata: 8, meter: '4/4' });
  });
});

test('schreibt nur so viele Taktzahlen ins Lineal, wie nebeneinander passen', () => {
  expect(labelEvery(8, 200)).toBe(4);
  expect(labelEvery(92, 200)).toBe(32);
  expect(labelEvery(92, 92 * 50)).toBe(1);
});
