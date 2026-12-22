// Aus einer Aufnahme wird ein Take, ganz neu oder in einen vorhandenen eingesetzt.

import type { Audio } from './bundle';
import { newId, patch, peaksOf, takeStart, type Take } from './model';
import { loadAudio, saveAudio } from './store';

/** Wohin eine Aufnahme gehört, wenn sie nur eine Stelle ersetzt. */
export interface Spot {
  /** Der Take, dessen Rest stehen bleibt; `null`, wenn die Stimme noch leer ist. */
  base: Take | null;
  /** Ab hier zählt das Neue (Sekunden im Stück). Aufgenommen wird für den Übergang etwas früher. */
  from: number;
  /** Bis hier; `null` heißt bis zum Ende der Aufnahme. */
  until: number | null;
}

/** Speichert erst den Ton und gibt dann den Take zurück, der darauf verweist. */
export async function storeTake(fresh: Audio, start: number, spot: Spot | null): Promise<Take> {
  let { samples } = fresh;
  const { sampleRate } = fresh;
  let at = start;
  let part: Take['part'];
  if (spot) {
    const old = spot.base && (await loadAudio(spot.base.id));
    if (spot.base && !old) throw new Error('Der alte Take fehlt im Speicher.');
    const end = Math.min(spot.until ?? Infinity, start + samples.length / sampleRate);
    ({ samples, start: at } = patch(old ? { ...old, start: takeStart(spot.base!) } : null, { ...fresh, start }, spot.until ?? Infinity));
    if (spot.base) part = { from: spot.from, to: end };
  }
  const take: Take = { id: newId(), createdAt: Date.now(), sampleRate, frames: samples.length, start: at, nudgeMs: 0, peaks: peaksOf(samples, sampleRate), part };
  await saveAudio(take.id, { samples, sampleRate });
  return take;
}
