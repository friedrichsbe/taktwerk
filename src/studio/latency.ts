// Einmessen: kurze Töne abspielen, in der Aufnahme wiederfinden, den Versatz merken.

/** Kurzer Frequenz-Sweep: lässt sich viel eindeutiger wiederfinden als ein Klick. */
export function makeChirp(sampleRate: number, ms = 10, f0 = 1500, f1 = 6000): Float32Array {
  const n = Math.round((sampleRate * ms) / 1000);
  const out = new Float32Array(n);
  const seconds = n / sampleRate;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const window = Math.sin((Math.PI * i) / n) ** 2;
    out[i] = window * Math.sin(2 * Math.PI * (f0 * t + ((f1 - f0) * t * t) / (2 * seconds)));
  }
  return out;
}

/** Bester Versatz von `template` in `signal` im Bereich [from, from + maxLag] (normierte Korrelation). */
export function findLag(signal: Float32Array, template: Float32Array, from: number, maxLag: number) {
  const n = template.length;
  let templateEnergy = 0;
  for (let i = 0; i < n; i++) templateEnergy += template[i] * template[i];
  let energy = 0;
  for (let i = 0; i < n; i++) energy += (signal[from + i] || 0) ** 2;

  let best = { lag: -1, score: 0 };
  for (let lag = 0; lag <= maxLag; lag++) {
    const start = from + lag;
    if (start + n > signal.length) break;
    if (energy > 1e-6) {
      let dot = 0;
      for (let i = 0; i < n; i++) dot += signal[start + i] * template[i];
      const score = Math.abs(dot) / Math.sqrt(energy * templateEnergy);
      if (score > best.score) best = { lag, score };
    }
    energy += (signal[start + n] || 0) ** 2 - signal[start] ** 2;
    if (energy < 0) energy = 0;
  }
  return best;
}

const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

export type Measurement = { ok: true; ms: number; found: number } | { ok: false; found: number };

/**
 * Wie weit liegen die Töne in `recording` hinter den Zeitpunkten `starts` (in Frames)?
 * Gilt nur, wenn die meisten gefunden wurden und sich auf 3 ms einig sind.
 */
export function measureLatency(recording: Float32Array, template: Float32Array, starts: number[], sampleRate: number): Measurement {
  // Nie bis zum nächsten Ton suchen, sonst wird er mit diesem verwechselt.
  const gaps = starts.slice(1).map((start, i) => start - starts[i]);
  const maxLag = Math.min(Math.round(sampleRate * 0.8), ...gaps.map((gap) => gap - template.length));
  const hits = starts.map((start) => findLag(recording, template, start, maxLag)).filter((hit) => hit.score >= 0.3);
  if (hits.length === 0) return { ok: false, found: 0 };
  const lag = median(hits.map((h) => h.lag));
  const agreeing = hits.filter((h) => Math.abs(h.lag - lag) <= sampleRate * 0.003).length;
  if (agreeing < Math.ceil(starts.length * 0.66)) return { ok: false, found: agreeing };
  return { ok: true, ms: Math.round((lag / sampleRate) * 10000) / 10, found: agreeing };
}
