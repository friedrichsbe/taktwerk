import { describe, expect, test } from 'vitest';
import { METERS } from './meters';
import { BONE, ICTUS, REST, poseAt, tipAt, wingFor } from './pose';

const near = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('Schlagfigur', () => {
  for (const beats of [1, 2, 3, 4, 5, 6]) {
    test(`${beats}er-Takt: Stab setzt auf jedem Schlag am Punkt auf`, () => {
      for (let beat = 0; beat < beats; beat++) {
        expect(near(tipAt({ beat, beats, t: 0 }), ICTUS[beats][beat])).toBeLessThan(0.001);
        expect(near(tipAt({ beat, beats, t: 1 }), ICTUS[beats][(beat + 1) % beats])).toBeLessThan(0.001);
      }
    });

    test(`${beats}er-Takt: er fällt von oben in den Schlag`, () => {
      for (let beat = 0; beat < beats; beat++) {
        const before = tipAt({ beat, beats, t: 0.97 });
        const on = tipAt({ beat, beats, t: 1 });
        expect(before[1]).toBeLessThan(on[1]);
      }
    });
  }

  test('keine Sprünge innerhalb eines Takts und vom Ruhepunkt in den Auftakt', () => {
    expect(near(tipAt({ beat: -1, beats: 4, t: 0 }), REST)).toBeLessThan(0.001);
    let last = tipAt({ beat: -1, beats: 4, t: 0 });
    for (const beat of [-1, 0, 1, 2, 3]) {
      // Fein abgetastet: Der Fall in den Schlag ist schnell, aber lückenlos.
      for (let i = 0; i <= 200; i++) {
        const tip = tipAt({ beat, beats: 4, t: i / 200 });
        expect(near(tip, last)).toBeLessThan(6);
        last = tip;
      }
    }
  });

  test('Ring und zugekniffene Augen nur kurz nach dem Schlag', () => {
    expect(poseAt({ beat: 0, beats: 4, t: 0.1 }).ring?.accent).toBe(true);
    expect(poseAt({ beat: 0, beats: 4, t: 0.1 }).happy).toBe(true);
    expect(poseAt({ beat: 1, beats: 4, t: 0.7 }).ring).toBeNull();
    expect(poseAt({ beat: -1, beats: 4, t: 0 }).ring).toBeNull();
  });

  test('„Bewegung reduzieren“ springt nur von Punkt zu Punkt', () => {
    const pose = poseAt({ beat: 2, beats: 4, t: 0.5 }, true);
    expect(pose.tip).toEqual(ICTUS[4][2]);
    expect([pose.trail, pose.bob, pose.tilt]).toEqual(['', 0, 0]);
  });

  test('jede Taktart hat eine Figur mit so vielen Punkten, wie sie Schläge hat', () => {
    for (const meter of METERS) expect(ICTUS[meter.figure], meter.id).toHaveLength(meter.beats.length);
  });

  test('der Flügel bleibt in jeder Figur ein Flügel: Gelenk in Reichweite, unter der Linie', () => {
    for (const meter of METERS) {
      for (const [beat] of ICTUS[meter.figure].entries()) {
        for (let i = 0; i <= 10; i++) {
          const pose = poseAt({ beat, beats: meter.beats.length, figure: meter.figure, t: i / 10 });
          expect(pose.wing + pose.arm).not.toContain('NaN');
          expect(near(pose.elbow, [186, 214])).toBeLessThan(BONE * 1.3);
          expect(pose.elbow[1]).toBeGreaterThan((214 + pose.hand[1]) / 2);
        }
      }
    }
    expect(wingFor(REST).wing).toContain('Z');
  });

  test('singt nur die Eins mit', () => {
    expect(poseAt({ beat: 0, beats: 4, t: 0 }).beak).toBeGreaterThan(10);
    expect(poseAt({ beat: 2, beats: 4, t: 0 }).beak).toBe(0);
    expect(poseAt({ beat: 0, beats: 4, t: 0 }, true).beak).toBe(0);
  });
});
