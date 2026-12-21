// Wo liegt ein Ton gewöhnlich? Sammelt, um wie viele Cent gehaltene Töne abweichen.
// Ohne Browser-APIs; gespeichert wird nur Summe und Anzahl je Ton.

export interface Stat {
  n: number;
  sum: number;
}
/** Je klingendem Ton (MIDI-Nummer). */
export type Stats = Record<string, Stat>;

const SETTLE = 6; // so viele Messungen am Stück, bis der Ansatz vorbei ist (etwa eine Viertelsekunde)
const STRAY = 40; // weiter weg ist eher ein anderer Ton als eine Tendenz
const MEMORY = 2000; // danach zählt Neues mehr als Altes
export const ENOUGH = 20; // etwa eine Sekunde gehalten

/** Lässt nur Messungen durch, die zu einem gehaltenen Ton gehören. */
export class Collector {
  private midi: number | null = null;
  private run = 0;

  add(midi: number | null, cents: number): boolean {
    if (midi !== this.midi) {
      this.midi = midi;
      this.run = 0;
    }
    this.run++;
    return midi !== null && this.run > SETTLE && Math.abs(cents) <= STRAY;
  }
}

export function record(stats: Stats, midi: number, cents: number): Stats {
  let { n, sum } = stats[midi] ?? { n: 0, sum: 0 };
  if (n >= MEMORY) {
    n /= 2;
    sum /= 2;
  }
  return { ...stats, [midi]: { n: n + 1, sum: sum + cents } };
}

export interface Tendency {
  midi: number;
  cents: number;
}

/** Alle oft genug gespielten Töne von tief nach hoch. */
export function tendencies(stats: Stats): Tendency[] {
  return Object.entries(stats)
    .filter(([, s]) => s.n >= ENOUGH)
    .map(([midi, s]) => ({ midi: Number(midi), cents: s.sum / s.n }))
    .sort((a, b) => a.midi - b.midi);
}

/** Die auffälligsten Töne, die man sich merken sollte. */
export const worst = (list: Tendency[], count = 3) =>
  list
    .filter((t) => Math.abs(t.cents) >= 5)
    .sort((a, b) => Math.abs(b.cents) - Math.abs(a.cents))
    .slice(0, count);
