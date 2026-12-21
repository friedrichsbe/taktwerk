import { closeStream, openMicrophone } from '../audio/mic';
import { detectPitch, rms } from './pitch';
import { Tracker } from './tracker';

export interface Reading {
  /** Beruhigte Tonhöhe oder `null`, wenn nichts klingt. */
  hz: number | null;
  /** Spitzenpegel von 0 bis 1. */
  peak: number;
}

const INTERVAL_MS = 45;

/** Hört zu und meldet etwa zwanzigmal pro Sekunde, was klingt. */
export async function listen(onReading: (reading: Reading) => void): Promise<() => void> {
  const stream = await openMicrophone();
  const ctx = new AudioContext();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 4096;
  ctx.createMediaStreamSource(stream).connect(analyser);
  await ctx.resume();

  const samples = new Float32Array(analyser.fftSize);
  const tracker = new Tracker();
  // Nur für die Anzeige, darum genügt hier ein gewöhnlicher Zeitgeber.
  const timer = window.setInterval(() => {
    analyser.getFloatTimeDomainData(samples);
    let peak = 0;
    for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
    const hz = tracker.push(detectPitch(samples, ctx.sampleRate), rms(samples), performance.now());
    onReading({ hz, peak });
  }, INTERVAL_MS);

  return () => {
    clearInterval(timer);
    closeStream(stream);
    ctx.close();
  };
}
