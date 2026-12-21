// Reine Rechenfunktionen, ohne Browser-APIs (auch in Node testbar).

/** Kurzer Frequenz-Sweep: lässt sich viel eindeutiger wiederfinden als ein Sinus-Klick. */
export function makeChirp(sampleRate, ms = 10, f0 = 1500, f1 = 6000) {
  const n = Math.round((sampleRate * ms) / 1000);
  const out = new Float32Array(n);
  const dur = n / sampleRate;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const window = Math.sin((Math.PI * i) / n) ** 2;
    out[i] = window * Math.sin(2 * Math.PI * (f0 * t + ((f1 - f0) * t * t) / (2 * dur)));
  }
  return out;
}

/** Bester Versatz von `template` in `signal` im Bereich [from, from + maxLag] (normierte Korrelation). */
export function findLag(signal, template, from, maxLag) {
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

export function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * Misst, um wie viele Samples die Klicks in `recording` hinter `clickStarts` liegen.
 * Verlässlich nur, wenn die meisten Klicks gefunden wurden und sich einig sind.
 */
export function measureLatency(recording, template, clickStarts, sampleRate, { maxMs = 800, minScore = 0.3 } = {}) {
  const maxLag = Math.round((sampleRate * maxMs) / 1000);
  const hits = clickStarts
    .map((start) => findLag(recording, template, start, maxLag))
    .filter((hit) => hit.score >= minScore);

  if (hits.length === 0) return { ok: false, found: 0, total: clickStarts.length };

  const lag = Math.round(median(hits.map((h) => h.lag)));
  const tolerance = Math.round(sampleRate * 0.003);
  const agreeing = hits.filter((h) => Math.abs(h.lag - lag) <= tolerance);
  return {
    ok: agreeing.length >= Math.ceil(clickStarts.length * 0.66),
    found: agreeing.length,
    total: clickStarts.length,
    lagFrames: lag,
    lagMs: (lag / sampleRate) * 1000,
    spreadMs: (Math.max(...hits.map((h) => Math.abs(h.lag - lag))) / sampleRate) * 1000,
    score: median(hits.map((h) => h.score)),
  };
}

/** Schneidet die Latenz und den Vorzähler weg, damit der Take bei Frame 0 beginnt. */
export function alignTake(recording, lagFrames, countInFrames, lengthFrames) {
  const out = new Float32Array(lengthFrames);
  const from = Math.max(0, lagFrames + countInFrames);
  out.set(recording.subarray(from, from + lengthFrames));
  return out;
}

export function peakDb(samples) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  return peak > 0 ? 20 * Math.log10(peak) : -Infinity;
}

export function encodeWav(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const text = (offset, s) => [...s].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
  }
  return buffer;
}
