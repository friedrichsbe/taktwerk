/** Ein ruhiger Halteton zum Nachstimmen: Sägezahn, weich gefiltert. */
export function startDrone(hz: number) {
  const ctx = new AudioContext();
  const oscillator = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  oscillator.type = 'sawtooth';
  oscillator.frequency.value = hz;
  filter.type = 'lowpass';
  filter.frequency.value = Math.max(700, hz * 3.5);
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.08);
  oscillator.connect(filter).connect(gain).connect(ctx.destination);
  oscillator.start();
  ctx.resume();

  return {
    set(next: number) {
      oscillator.frequency.setTargetAtTime(next, ctx.currentTime, 0.02);
      filter.frequency.setTargetAtTime(Math.max(700, next * 3.5), ctx.currentTime, 0.02);
    },
    stop() {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      setTimeout(() => ctx.close(), 300);
    },
  };
}
