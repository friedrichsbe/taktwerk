import { takeStart, type Take } from './model';

/** Gefüllte Hüllkurve eines Takes an seiner Stelle im Stück. */
export function Waveform({ take, length }: { take: Take; length: number }) {
  const start = takeStart(take);
  const seconds = take.frames / take.sampleRate;
  const step = seconds / Math.max(1, take.peaks.length);
  const top = take.peaks.map((p, i) => `L${(start + (i + 0.5) * step).toFixed(3)} ${(50 - Math.max(1.5, p * 46)).toFixed(1)}`);
  const bottom = take.peaks.map((p, i) => `L${(start + (i + 0.5) * step).toFixed(3)} ${(50 + Math.max(1.5, p * 46)).toFixed(1)}`).reverse();
  return (
    <svg className="wave" viewBox={`0 0 ${length} 100`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`M${start} 50 ${top.join(' ')} L${start + seconds} 50 ${bottom.join(' ')} Z`} />
    </svg>
  );
}
