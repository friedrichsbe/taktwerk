import type { Pitch } from './pitch';

/**
 * Beruhigt die Rohmessungen für die Anzeige: ignoriert den Anschlag, nimmt den
 * Mittelwert der Mitte (Median) und hält den letzten Ton kurz, bevor er verschwindet.
 */
export class Tracker {
  private recent: number[] = [];
  private loudness = 0;
  private skipUntil = 0;
  private lastHeard = 0;
  private shown: number | null = null;

  constructor(
    private readonly window = 5,
    private readonly holdMs = 700,
    private readonly onsetMs = 60,
  ) {}

  push(pitch: Pitch | null, level: number, now: number): number | null {
    // Plötzlich viel lauter: ein Anschlag oder Zungenstoß, dessen Tonhöhe noch nicht stimmt.
    if (level > 0.02 && level > this.loudness * 2.5) {
      this.skipUntil = now + this.onsetMs;
      this.recent = [];
    }
    this.loudness = level;

    if (pitch && now >= this.skipUntil) {
      // Ein Sprung um mehr als einen halben Ton ist ein neuer Ton, kein Schwanken.
      const last = this.recent.at(-1);
      if (last && Math.abs(Math.log2(pitch.hz / last)) > 1 / 24) this.recent = [];
      this.recent.push(pitch.hz);
      if (this.recent.length > this.window) this.recent.shift();
      this.lastHeard = now;
      if (this.recent.length >= 2) {
        const sorted = [...this.recent].sort((a, b) => a - b);
        this.shown = sorted[Math.floor(sorted.length / 2)];
      }
    } else if (now - this.lastHeard > this.holdMs) {
      this.shown = null;
      this.recent = [];
    }
    return this.shown;
  }
}
