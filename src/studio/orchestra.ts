// Wer wo sitzt und wie es den Vögeln geht. Je Stimme einer. Ohne Browser-APIs.

import { activeTake, audibleTracks, type Instrument, type Track } from './model';

/** `leer`: Es ist noch nichts aufgenommen, der Platz ist frei. */
export type Mood = 'wach' | 'froh' | 'schlaf' | 'leer';

/** Stumme schlafen. Wer gerade zu hören ist, singt. */
export function moodOf(track: Track, tracks: Track[], singing = false): Mood {
  if (!activeTake(track)) return 'leer';
  if (!audibleTracks(tracks).includes(track)) return 'schlaf';
  return singing ? 'froh' : 'wach';
}

export interface Seat {
  x: number;
  y: number;
  scale: number;
}

/** Breite des Bildes, in der gerechnet wird. */
export const WIDTH = 390;
/** Höhe der fünf Leitungen, von oben. */
export const WIRES = [82, 104, 126, 148, 170];

/** Die Leitungen hängen etwas durch. */
export function wireAt(wire: number, x: number): number {
  const t = x / WIDTH;
  return wire + 28 * t * (1 - t) - 3 * t * t;
}

/** Auf welcher Leitung ein Instrument sitzt: Gitarre tief, Trompete hoch. Gleiche wechseln sich ab. */
const PLACES: Record<Instrument, number[]> = { trompete: [1, 0, 2], gitarre: [3, 4], andere: [2, 3] };

/** Verteilt die Vögel rechts neben dem Notenschlüssel auf die Leitungen. */
export function seats(instruments: Instrument[]): Seat[] {
  const step = Math.min(92, 196 / Math.max(1, instruments.length - 1));
  const scale = Math.max(0.5, Math.min(1.02, step / 88));
  const seen: Partial<Record<Instrument, number>> = {};
  return instruments.map((instrument, i) => {
    const nth = (seen[instrument] = (seen[instrument] ?? -1) + 1);
    const x = 122 + i * step;
    return { x, y: wireAt(WIRES[PLACES[instrument][nth % PLACES[instrument].length]], x) + 3, scale };
  });
}
