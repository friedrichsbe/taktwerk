// Taktarten und was der Taktgeber daraus in einem Takt spielt. Reine Rechnung.

export interface Meter {
  id: string;
  top: number;
  bottom: number;
  /** Zusatz, wenn dieselbe Taktart verschieden gezählt wird. */
  note?: string;
  /** Länge jedes dirigierten Schlags in Zähleinheiten. Das Tempo zählt die Einheiten. */
  beats: number[];
  /** Natürliche Unterteilung einer Einheit (3 bei punktierten Vierteln). */
  sub: number;
  /** Welche Schlagfigur die Amsel zeigt. */
  figure: string;
}

const meter = (top: number, bottom: number, beats: number[], extra: Partial<Meter> = {}): Meter => ({
  id: `${top}/${bottom}${extra.note ? ` ${extra.note}` : ''}`,
  top,
  bottom,
  beats,
  sub: 1,
  figure: String(beats.length),
  ...extra,
});
const ones = (n: number) => Array<number>(n).fill(1);

export const METERS: Meter[] = [
  meter(1, 4, ones(1)),
  meter(2, 4, ones(2)),
  meter(3, 4, ones(3)),
  meter(4, 4, ones(4)),
  meter(5, 4, ones(5), { note: '3+2' }),
  meter(5, 4, ones(5), { note: '2+3', figure: '5b' }),
  meter(6, 4, ones(6)),
  meter(3, 8, ones(3)),
  meter(6, 8, ones(2), { note: 'in 2', sub: 3 }),
  meter(6, 8, ones(6), { note: 'in 6' }),
  meter(7, 8, [2, 2, 3], { note: '2+2+3' }),
  meter(7, 8, [3, 2, 2], { note: '3+2+2' }),
  meter(9, 8, ones(3), { sub: 3 }),
  meter(12, 8, ones(4), { sub: 3 }),
];

export const DEFAULT_METER = '4/4';
export const meterById = (id: string) => METERS.find((m) => m.id === id) ?? METERS.find((m) => m.id === DEFAULT_METER)!;
export const unitCount = (m: Meter) => m.beats.reduce((sum, n) => sum + n, 0);

/** 0 stumm, 1 leise, 2 normal, 3 betont. */
export type Level = 0 | 1 | 2 | 3;

/** Betont die Eins und bei zusammengesetzten Takten den Beginn jeder Gruppe. */
export function defaultLevels(m: Meter): Level[] {
  const levels: Level[] = Array<Level>(unitCount(m)).fill(2);
  if (m.beats.some((n) => n > 1)) {
    levels.fill(1);
    let at = 0;
    for (const length of m.beats) {
      levels[at] = 2;
      at += length;
    }
  }
  if (m.note === '3+2') levels[3] = 3;
  if (m.note === '2+3') levels[2] = 3;
  if (m.figure === '6' && m.bottom === 8) levels[3] = 3;
  levels[0] = 3;
  return levels;
}

export interface Step {
  /** Stelle im Takt in Zähleinheiten. */
  at: number;
  /** Lautstärke; 4 ist ein Zwischenschlag der Unterteilung. */
  level: Level | 4;
  /** Hier beginnt dieser dirigierte Schlag, sonst -1. */
  beat: number;
  /** Dauer des dirigierten Schlags in Einheiten (nur wenn `beat` ≥ 0). */
  span: number;
  /** Erste Einheit des dirigierten Schlags (nur wenn `beat` ≥ 0). */
  unit: number;
}

export interface Pattern {
  steps: Step[];
  /** Länge des Takts in Einheiten. */
  length: number;
  /** Anzahl dirigierter Schläge. */
  beats: number;
  figure: string;
}

/**
 * @param subdivision Klicks je Einheit; 0 = wie die Taktart es vorgibt.
 * @param swing Anteil der ersten Achtel in Prozent (50 = gerade), nur bei Zweierteilung.
 */
export function buildPattern(m: Meter, levels: Level[], subdivision = 0, swing = 50): Pattern {
  const parts = subdivision > 0 ? subdivision : m.sub;
  const count = unitCount(m);
  const fallback = defaultLevels(m);
  const steps: Step[] = [];
  let unit = 0;
  m.beats.forEach((length, beat) => {
    for (let k = 0; k < length; k++, unit++) {
      const level = levels.length === count ? levels[unit] : fallback[unit];
      steps.push({ at: unit, level, beat: k === 0 ? beat : -1, span: k === 0 ? length : 0, unit: k === 0 ? unit : 0 });
      for (let part = 1; part < parts; part++) {
        const offset = parts === 2 ? swing / 100 : part / parts;
        steps.push({ at: unit + offset, level: level === 0 ? 0 : 4, beat: -1, span: 0, unit: 0 });
      }
    }
  });
  return { steps, length: count, beats: m.beats.length, figure: m.figure };
}
