import type { CSSProperties } from 'react';
import type { Instrument, Track } from './model';
import { moodOf, seats, wireAt, WIDTH, WIRES, type Mood } from './orchestra';

const TRUMPET = 'M3 14 L19 13.5 L29 7 L30 25 L19 18.5 L3 18 Z M8 9 h3 v5 h-3 Z M13 9 h3 v5 h-3 Z M8 18 L19 18 L18 23 L9 23 Z M10 20 L10.5 21 L16.5 21 L17 20 Z';
const GUITAR = 'M12 14 C16 12 17 17 21 17 C27 18 27 29 18 30 C10 31 2 27 3 21 C4 16 9 16 12 14 Z M13 21 a3 3 0 1 0 0.1 0 Z M15 16 L27 3 L30 6 L18 19 Z';
const TILT = { wach: 0, froh: -8, schlaf: 16 };

interface Props {
  instrument: Instrument;
  mood: Exclude<Mood, 'leer'>;
  /** Wo die Füße stehen. */
  x: number;
  y: number;
  scale: number;
  /** Damit nicht alle zugleich blinzeln. */
  index?: number;
  landing?: boolean;
}

/** Ein Vogel für eine Stimme, als Teil eines SVG. */
export function Bird({ instrument, mood, x, y, scale, index = 0, landing }: Props) {
  const awake = mood !== 'schlaf';
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) translate(-40 -74)`}>
      <g className={`bird ${instrument} ${mood}${landing ? ' landing' : ''}`} style={{ '--nth': index } as CSSProperties}>
        <path d="M34 62 V74 M46 62 V74" stroke="#ee6a4d" strokeWidth="3" strokeLinecap="round" />
        <path className="feather" d="M22 50 C12 55 5 62 0 70 L22 65 Z" />
        <path className="plumage" d="M17 60 C14 46 22 34 38 34 C56 34 64 46 61 58 C58 68 46 69 36 68 C26 68 19 67 17 60 Z" />
        <path d="M44 66 C56 65 61 57 59 48 C52 48 45 55 44 66 Z" fill="#f8f6ef" opacity="0.75" />
        <path className="feather" d="M20 48 C28 42 40 46 42 54 C36 62 26 62 20 58 Z" />
        <g transform={`rotate(${TILT[mood]} 44 40)`}>
          <path className="plumage" d="M25 28 C24 13 35 6 46 7 C58 8 65 18 64 29 C62 41 52 47 43 46 C32 45 26 39 25 28 Z" />
          <path className="feather" d="M27 20 C31 8 42 4 50 7 C46 14 36 20 27 20 Z" />
          {mood === 'wach' ? (
            <g className="bird-eye">
              <circle cx="51" cy="23" r="3.6" fill="#16141a" />
              <circle cx="52.3" cy="21.6" r="1.2" fill="#f8f6ef" />
            </g>
          ) : (
            <path d={awake ? 'M47 24.5 Q51 19.5 55 24.5' : 'M47 23 Q51 27 55 23'} stroke="#16141a" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          )}
          {instrument === 'trompete' && awake && <path className="horn" transform="translate(70 12) scale(1.05)" d={TRUMPET} fillRule="evenodd" />}
          <path d={instrument === 'andere' && awake ? 'M61 20 L76 20 L62 28 Z M61 29 L73 34 L61 34 Z' : 'M62 22 L76 27 L62 33 C60 29 60 26 62 22 Z'} fill="#ee6a4d" />
        </g>
        {instrument === 'gitarre' && <path transform="translate(27 30) scale(1.12)" d={GUITAR} fill="#b5532f" fillRule="evenodd" />}
      </g>
    </g>
  );
}

/** Der Vogel im Kopf einer Stimme. Ohne Aufnahme bleibt nur sein Platz auf der Leitung. */
export function Perch({ instrument, mood, index }: { instrument: Instrument; mood: Mood; index?: number }) {
  return (
    <svg className="bird-perch" viewBox="0 0 62 52" aria-hidden="true">
      {mood === 'leer' ? (
        <path d="M3 48 L50 46" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 6" />
      ) : (
        <Bird instrument={instrument} mood={mood} x={23} y={50} scale={0.6} index={index} />
      )}
    </svg>
  );
}

/** Eine Leitung, die über den Bildrand hinausläuft. */
const wire = (y: number) => `M-900 ${y} L0 ${y} Q${WIDTH / 2} ${y + 14} ${WIDTH} ${y - 3} L1300 ${y - 3}`;

/** Die Stimmen eines Stücks sitzen wie Noten auf fünf Leitungen. */
export function Orchestra({ tracks }: { tracks: Track[] }) {
  // Hat noch niemand gespielt, dösen alle schon einmal auf ihrem Platz.
  const waiting = tracks.every((t) => moodOf(t, tracks) === 'leer');
  const sitting = waiting ? tracks : tracks.filter((t) => moodOf(t, tracks) !== 'leer');
  const places = seats(sitting.map((t) => t.instrument));
  return (
    <svg className="orchestra" viewBox={`0 0 ${WIDTH} 196`} aria-hidden="true">
      {WIRES.map((y) => (
        <path key={y} className="wire" d={wire(y)} />
      ))}
      <g transform="translate(8 78) scale(1.3)" stroke="#f8f6ef" strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path d="M22 79 C22 85 33 86 34 77 L25 10 C24 -1 33 -9 35 3 C37 15 17 24 14 42 C11 60 23 70 34 67 C46 64 45 46 33 45 C23 44 19 55 27 60" />
        <circle cx="24" cy="79" r="2.3" fill="#f8f6ef" />
      </g>
      {sitting.map((t, i) => (
        <Bird key={t.id} instrument={t.instrument} mood={waiting ? 'schlaf' : (moodOf(t, tracks) as Exclude<Mood, 'leer'>)} index={i} {...places[i]} />
      ))}
    </svg>
  );
}

/** Nach der Aufnahme: Der neue Vogel landet neben denen, die schon da sind. */
export function Landing({ tracks, trackId }: { tracks: Track[]; trackId: string }) {
  const others = tracks.filter((t) => t.id !== trackId && moodOf(t, tracks) !== 'leer');
  const fresh = tracks.find((t) => t.id === trackId);
  if (!fresh) return null;
  const step = Math.min(88, 190 / Math.max(1, others.length));
  const at = others.length ? 60 + step * others.length + 22 : WIDTH / 2 - 10;
  const y = (x: number) => wireAt(118, x) + 3;
  return (
    <svg className="landing-place" viewBox={`0 0 ${WIDTH} 146`} aria-hidden="true">
      <path className="wire" d={wire(118)} />
      <path className="wire" d={wire(138)} />
      {others.map((t, i) => (
        <Bird key={t.id} instrument={t.instrument} mood={moodOf(t, tracks, true) as Exclude<Mood, 'leer'>} x={60 + step * i} y={y(60 + step * i)} scale={Math.max(0.45, Math.min(0.95, step / 88))} index={i} />
      ))}
      <Bird instrument={fresh.instrument} mood="froh" x={at} y={y(at)} scale={1.12} landing />
      <path className="hurra" transform={`translate(${at - 248} 6)`} d="M205 30 q-9 -7 -6 -16 M222 18 q-4 -6 1 -12 M288 28 q9 -5 8 -14" />
    </svg>
  );
}
