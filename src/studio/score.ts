// Die Partitur eines Stücks: welcher Takt wann beginnt, auch mit Taktwechseln, gleitendem
// Tempo, Fermaten und Wiederholungen. Klick, Lineal, Schleife und Amsel lesen nur von hier.

import { buildPattern, defaultLevels, meterById, type Meter } from '../takt/meters';
import { clampBpm } from '../takt/tempo';
import type { Position } from '../takt/timeline';

export interface Section {
  id: string;
  /** Probenbuchstabe oder Name. */
  name: string;
  bars: number;
  meter: string;
  bpm: number;
  /** Vom Tempo davor allmählich zu `bpm` statt sofort (accel. oder rit.). */
  ramp: boolean;
  /** So viele zusätzliche Schläge wird der letzte Schlag gehalten, 0 = keine Fermate. */
  fermata: number;
  /** Wird zweimal gespielt. */
  repeat: boolean;
}

/** Was die Rechnung vom Stück braucht. */
export interface Piece {
  bpm: number;
  meter: string;
  sections?: Section[];
}

/** Ein dirigierter Schlag. Zeiten in Sekunden ab Takt 1. */
export interface Beat {
  time: number;
  seconds: number;
  /** Von `seconds` am Anfang wird stillgehalten (Fermate). */
  hold: number;
  unit: number;
  span: number;
}

export interface Bar {
  time: number;
  seconds: number;
  meter: Meter;
  /** Index des Abschnitts, -1 ohne Ablauf. */
  section: number;
  beats: Beat[];
}

export interface Score {
  bars: Bar[];
  /** Takte, die der Ablauf selbst vorgibt (ohne die angehängten). */
  written: number;
}

/**
 * Baut die Takte auf, mindestens bis `seconds` und `minBars`. Hinter dem Ablauf geht es
 * im letzten Takt und Tempo weiter, falls jemand weiterspielt.
 */
export function compile(piece: Piece, seconds = 0, minBars = 1): Score {
  const bars: Bar[] = [];
  let time = 0;
  let bpm = piece.bpm;

  const add = (meter: Meter, section: number, tempo: (beat: number) => number, fermata = 0) => {
    let unit = 0;
    const start = time;
    const beats = meter.beats.map((span, i): Beat => {
      const plain = (span * 60) / tempo(i);
      const hold = i === meter.beats.length - 1 ? (fermata * 60) / tempo(i) : 0;
      const beat = { time, seconds: plain + hold, hold, unit, span };
      time += plain + hold;
      unit += span;
      return beat;
    });
    bars.push({ time: start, seconds: time - start, meter, section, beats });
  };

  (piece.sections ?? []).forEach((section, index) => {
    const meter = meterById(section.meter);
    const from = bpm;
    const to = section.bpm;
    const passes = section.repeat ? 2 : 1;
    const ramped = section.ramp && index > 0 && from !== to;
    const total = section.bars * meter.beats.length;
    let done = 0;
    for (let pass = 0; pass < passes; pass++) {
      for (let bar = 0; bar < section.bars; bar++) {
        const last = pass === passes - 1 && bar === section.bars - 1;
        const first = done;
        // Nur beim ersten Durchgang wird geglitten, danach steht das Tempo.
        add(meter, index, (i) => (ramped && pass === 0 ? from + ((to - from) * (first + i + 1)) / total : to), last ? section.fermata : 0);
        done += meter.beats.length;
      }
    }
    bpm = to;
  });

  const written = bars.length;
  const tail = written ? bars[written - 1].meter : meterById(piece.meter);
  const section = written ? bars[written - 1].section : -1;
  while (bars.length < minBars || time < seconds - 1e-9 || bars.length === 0) add(tail, section, () => bpm);
  return { bars, written };
}

export const endOf = (score: Score) => {
  const last = score.bars[score.bars.length - 1];
  return last.time + last.seconds;
};

/** Der Takt, in dem eine Sekunde liegt. */
export function barAt(score: Score, seconds: number): number {
  let low = 0;
  let high = score.bars.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (score.bars[mid].time <= seconds + 1e-9) low = mid;
    else high = mid - 1;
  }
  return low;
}

function within(bar: Bar, seconds: number) {
  let beat = bar.beats.length - 1;
  while (beat > 0 && bar.beats[beat].time > seconds + 1e-9) beat--;
  const b = bar.beats[beat];
  const played = b.seconds - b.hold;
  const t = Math.min(1, Math.max(0, (seconds - b.time - b.hold) / played));
  return { beat, b, t };
}

/**
 * Wo im Stück ist diese Sekunde? Vor Takt 1 wird rückwärts im ersten Takt gezählt
 * (Vorzähler), Takt -1, -2 …
 */
export function positionIn(score: Score, seconds: number): Position & { bar: number; section: number; fermata: boolean } {
  let index = barAt(score, seconds);
  let at = seconds;
  if (seconds < 0) {
    const first = score.bars[0];
    index = Math.floor(seconds / first.seconds + 1e-9);
    at = seconds - index * first.seconds;
  }
  const bar = score.bars[Math.max(0, index)];
  const { beat, b, t } = within(bar, at);
  return {
    bar: index,
    section: bar.section,
    fermata: b.hold > 0,
    beat,
    beats: bar.meter.beats.length,
    figure: bar.meter.figure,
    unit: b.unit + Math.min(b.span - 1, Math.floor(t * b.span + 1e-9)),
    t,
  };
}

/** Auf den nächsten ganzen Schlag einrasten. */
export function snap(score: Score, seconds: number): number {
  const bar = score.bars[barAt(score, Math.max(0, seconds))];
  const marks = [...bar.beats.map((b) => b.time), bar.time + bar.seconds];
  return marks.reduce((best, mark) => (Math.abs(mark - seconds) < Math.abs(best - seconds) ? mark : best), marks[0]);
}

export interface Tick {
  time: number;
  level: number;
}

/** Die Klicks eines Takts, verschoben an die Zeit `at`. */
export function barTicks(bar: Bar, at = bar.time): Tick[] {
  const pattern = buildPattern(bar.meter, defaultLevels(bar.meter));
  return pattern.steps
    .filter((step) => step.level > 0)
    .map((step) => {
      const b = [...bar.beats].reverse().find((beat) => beat.unit <= step.at + 1e-9)!;
      // Während der Fermate wird nicht geklickt, danach geht es weiter.
      const offset = ((step.at - b.unit) / b.span) * (b.seconds - b.hold);
      return { time: at + b.time - bar.time + offset, level: step.level };
    });
}

/** Alle Klicks von `from` bis vor `to`. */
export function ticks(score: Score, from: number, to: number): Tick[] {
  const out: Tick[] = [];
  for (let i = barAt(score, Math.max(0, from)); i < score.bars.length && score.bars[i].time < to; i++) {
    out.push(...barTicks(score.bars[i]).filter((t) => t.time >= from - 1e-6 && t.time < to - 1e-6));
  }
  return out;
}

/**
 * Der Vorzähler vor `from`: ganze Takte in Takt und Tempo der Stelle. Die Zeiten sind
 * negativ und zählen rückwärts von `from`.
 */
export function countIn(score: Score, from: number, bars: number): { seconds: number; lastBeat: number; ticks: Tick[]; bar: Bar } {
  const bar = score.bars[barAt(score, from)];
  // Ohne Fermate, der Vorzähler läuft gerade durch.
  const beats = bar.beats.map((b) => ({ ...b, seconds: b.seconds - b.hold, hold: 0 }));
  let time = 0;
  for (const beat of beats) {
    beat.time = time;
    time += beat.seconds;
  }
  const plain: Bar = { time: 0, seconds: time, meter: bar.meter, section: bar.section, beats };
  const list: Tick[] = [];
  for (let i = bars; i > 0; i--) list.push(...barTicks(plain, -i * time));
  return { seconds: bars * time, lastBeat: beats[beats.length - 1].seconds, ticks: list, bar: plain };
}

export const newSection = (id: string, name: string, meter: string, bpm: number): Section => ({
  id,
  name,
  bars: 8,
  meter,
  bpm: clampBpm(bpm),
  ramp: false,
  fermata: 0,
  repeat: false,
});

/** A, B, C … die nächste freie Probenmarke. */
export function nextLetter(sections: Section[]): string {
  const used = new Set(sections.map((s) => s.name));
  for (let i = 0; ; i++) {
    const letter = String.fromCharCode(65 + (i % 26)) + (i >= 26 ? String(Math.floor(i / 26) + 1) : '');
    if (!used.has(letter)) return letter;
  }
}

/** Jede wievielte Taktzahl im Lineal steht, damit sich die Kästchen nicht überdecken. */
export function labelEvery(bars: number, width: number): number {
  const wide = width / Math.max(1, bars);
  if (wide >= 38) return 1;
  let every = 4;
  while (wide * every < 38 && every < bars) every *= 2;
  return every;
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, seconds);
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}
