// Tonhöhe nach der McLeod-Methode: vergleicht das Signal mit sich selbst, verschoben um
// eine mögliche Periode. Findet den Grundton auch, wenn (wie bei der Trompete) die
// Obertöne lauter sind als er.

export interface Pitch {
  hz: number;
  /** 0 bis 1: wie eindeutig periodisch das Signal ist. */
  clarity: number;
}

export interface PitchOptions {
  minHz?: number;
  maxHz?: number;
  /** Leiser als das (Effektivwert) gilt als Stille. */
  gate?: number;
  minClarity?: number;
}

export function rms(samples: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

export function detectPitch(
  samples: Float32Array,
  sampleRate: number,
  { minHz = 55, maxHz = 1600, gate = 0.006, minClarity = 0.8 }: PitchOptions = {},
): Pitch | null {
  const length = samples.length;
  if (rms(samples) < gate) return null;

  const maxLag = Math.min(Math.ceil(sampleRate / minHz), length >> 1);
  const nsdf = new Float64Array(maxLag + 1);
  let energy = 0;
  for (let i = 0; i < length; i++) energy += 2 * samples[i] * samples[i];
  for (let lag = 0; lag <= maxLag; lag++) {
    if (lag > 0) energy -= samples[lag - 1] ** 2 + samples[length - lag] ** 2;
    let sum = 0;
    for (let i = 0; i < length - lag; i++) sum += samples[i] * samples[i + lag];
    nsdf[lag] = energy > 0 ? (2 * sum) / energy : 0;
  }

  // Je Hügel oberhalb der Nulllinie der höchste Punkt; der erste Hügel (Verschiebung 0) zählt nicht.
  const peaks: number[] = [];
  let lag = 1;
  while (lag < maxLag && nsdf[lag] > 0) lag++;
  while (lag < maxLag) {
    while (lag < maxLag && nsdf[lag] <= 0) lag++;
    let best = -1;
    while (lag < maxLag && nsdf[lag] > 0) {
      if (nsdf[lag] >= nsdf[lag - 1] && nsdf[lag] >= nsdf[lag + 1] && (best < 0 || nsdf[lag] > nsdf[best])) best = lag;
      lag++;
    }
    if (best > 0) peaks.push(best);
  }
  if (peaks.length === 0) return null;

  // Nicht der höchste, sondern der erste fast so hohe: sonst landet man eine Oktave zu tief.
  const highest = Math.max(...peaks.map((p) => nsdf[p]));
  const peak = peaks.find((p) => nsdf[p] >= highest * 0.9)!;

  // Parabel durch die drei Punkte um den Gipfel, für Genauigkeit zwischen den Samples.
  const [a, b, c] = [nsdf[peak - 1], nsdf[peak], nsdf[peak + 1]];
  const curve = a - 2 * b + c;
  const shift = curve === 0 ? 0 : (a - c) / (2 * curve);
  const clarity = Math.min(1, b - ((a - c) * shift) / 4);
  const hz = sampleRate / (peak + shift);
  if (clarity < minClarity || hz < minHz || hz > maxHz) return null;
  return { hz, clarity };
}
