// Stücke auf dem Pult: womit man gerade übt, wie schnell es schon geht und wohin es soll.

import type { Instrument } from '../studio/model';
import { METERS } from './meters';
import { clampBpm } from './tempo';

export interface Piece {
  id: string;
  name: string;
  instrument: Instrument;
  meter: string;
  /** Tempo beim ersten Mal, zuletzt und am Ziel. */
  start: number;
  now: number;
  goal: number;
  lastAt: number | null;
}

/** Kürzer geübt zählt nicht als „zuletzt“. */
export const MIN_PRACTICE_MS = 15_000;

/** Die Stufen vom Anfang bis zum Ziel, höchstens sieben. Das letzte Tempo ist immer dabei. */
export function ladder({ start, now, goal }: Pick<Piece, 'start' | 'now' | 'goal'>): number[] {
  const low = Math.min(start, now);
  const top = Math.max(goal, now);
  const count = Math.min(7, top - low + 1);
  if (count === 1) return [top];
  const steps = Array.from({ length: count }, (_, i) => Math.round(low + ((top - low) * i) / (count - 1)));
  if (!steps.includes(now)) {
    let nearest = 1;
    for (let i = 2; i < count - 1; i++) if (Math.abs(steps[i] - now) < Math.abs(steps[nearest] - now)) nearest = i;
    steps[nearest] = now;
  }
  return steps;
}

/** Nach dem Üben: das zuletzt gespielte Tempo merken. */
export const practised = (pieces: Piece[], id: string, bpm: number, meter: string, at: number): Piece[] =>
  pieces.map((p) => (p.id === id ? { ...p, now: clampBpm(bpm), meter, lastAt: at } : p));

/** „gestern“, „am Sonntag“, „am 3. Dezember“. */
export function whenPractised(at: number | null, now: number): string {
  if (at === null) return 'noch nicht geübt';
  const day = (time: number) => new Date(time).setHours(12, 0, 0, 0);
  const days = Math.round((day(now) - day(at)) / 864e5);
  if (days <= 0) return 'heute';
  if (days === 1) return 'gestern';
  return `am ${new Date(at).toLocaleDateString('de', days < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'long' })}`;
}

/** Stücke aus einer Sicherung dazunehmen. Fremdes wird geprüft, Vorhandenes bleibt. */
export function mergePieces(current: Piece[], incoming: unknown): Piece[] {
  const known = new Set(current.map((p) => p.id));
  const added: Piece[] = [];
  for (const p of Array.isArray(incoming) ? incoming.slice(0, 1000) : []) {
    const fine =
      typeof p?.id === 'string' &&
      !known.has(p.id) &&
      typeof p.name === 'string' &&
      p.name.trim() &&
      ['trompete', 'gitarre', 'andere'].includes(p.instrument) &&
      METERS.some((m) => m.id === p.meter) &&
      [p.start, p.now, p.goal].every((n) => Number.isFinite(n)) &&
      (p.lastAt === null || Number.isFinite(p.lastAt));
    if (!fine) continue;
    known.add(p.id);
    added.push({
      id: p.id,
      name: p.name.slice(0, 60),
      instrument: p.instrument,
      meter: p.meter,
      start: clampBpm(p.start),
      now: clampBpm(p.now),
      goal: clampBpm(p.goal),
      lastAt: p.lastAt,
    });
  }
  return [...current, ...added];
}
