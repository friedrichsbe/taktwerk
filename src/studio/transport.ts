// Wo im Takt ist eine Sekunde des Stücks? Gleiche Angaben wie vom Metronom, damit die
// Amsel auch beim Aufnehmen dirigieren kann.

import { meterById, unitCount, type Meter } from '../takt/meters';
import type { Position } from '../takt/timeline';

export const barSeconds = (bpm: number, meter: Meter) => (unitCount(meter) * 60) / bpm;

/**
 * @param seconds Zeit im Stück; negativ während des Vorzählers.
 */
export function positionAtTime(seconds: number, bpm: number, meterId: string): Position & { bar: number } {
  const meter = meterById(meterId);
  const count = unitCount(meter);
  const units = (seconds * bpm) / 60;
  const bar = Math.floor(units / count + 1e-9);
  let within = units - bar * count;
  let unitStart = 0;
  let beat = 0;
  while (beat < meter.beats.length - 1 && within >= unitStart + meter.beats[beat] - 1e-9) {
    unitStart += meter.beats[beat];
    beat++;
  }
  within = Math.max(0, within - unitStart);
  const span = meter.beats[beat];
  return {
    bar,
    beat,
    beats: meter.beats.length,
    figure: meter.figure,
    unit: unitStart + Math.min(span - 1, Math.floor(within + 1e-9)),
    t: Math.min(1, within / span),
  };
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, seconds);
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}
