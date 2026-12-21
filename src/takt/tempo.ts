export const MIN_BPM = 20;
export const MAX_BPM = 300;

export const clampBpm = (bpm: number) => Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));

export function tempoTerm(bpm: number): string {
  if (bpm < 60) return 'Largo';
  if (bpm < 76) return 'Adagio';
  if (bpm < 108) return 'Andante';
  if (bpm < 120) return 'Moderato';
  if (bpm < 156) return 'Allegro';
  if (bpm < 176) return 'Vivace';
  return 'Presto';
}

/**
 * Nimmt einen Antipper (Zeit in ms) auf und liefert das Tempo, sobald es zwei sind.
 * Der Median verzeiht einen verrutschten Schlag. Nach 2,5 s Pause beginnt es neu.
 */
export function tapTempo(taps: number[], now: number): number | null {
  if (taps.length && now - taps[taps.length - 1] > 2500) taps.length = 0;
  taps.push(now);
  if (taps.length > 6) taps.shift();
  if (taps.length < 2) return null;
  const gaps = taps.slice(1).map((time, i) => time - taps[i]).sort((a, b) => a - b);
  const mid = Math.floor(gaps.length / 2);
  const median = gaps.length % 2 ? gaps[mid] : (gaps[mid - 1] + gaps[mid]) / 2;
  return clampBpm(60000 / median);
}

/** Die Stufen der Tempo-Treppe vom Start bis zum Ziel, beide eingeschlossen. */
export function stairs(from: number, to: number, step: number): number[] {
  const out = [from];
  while (out[out.length - 1] !== to && step > 0 && out.length < 500) {
    const last = out[out.length - 1];
    out.push(to > last ? Math.min(to, last + step) : Math.max(to, last - step));
  }
  return out;
}
