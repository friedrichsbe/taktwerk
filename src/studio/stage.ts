// Klang, Raum und Bühne als Zahlen. Ohne Browser-APIs; `engine.ts` baut daraus die Regler.

import type { Project, Track } from './model';

export type PresetId = 'roh' | 'trompete' | 'gitarre';
export type RoomId = 'ohne' | 'wohnzimmer' | 'proberaum' | 'kirche' | 'saal';

export interface Tone {
  preset: PresetId;
  /** Tiefen, Mitten, Höhen in dB, je -12 bis 12. */
  low: number;
  mid: number;
  high: number;
  /** Trittschall und Rumpeln wegschneiden. */
  cut: boolean;
}

export interface Compression {
  threshold: number;
  ratio: number;
  attack: number;
  release: number;
  knee: number;
}

const FLAT: Compression = { threshold: 0, ratio: 1, attack: 0.003, release: 0.25, knee: 0 };

/** `trim` gleicht aus, dass der Kompressor im Browser von selbst lauter macht (gemessen bei mittlerem Pegel). */
export const PRESETS: { id: PresetId; label: string; tone: Tone; comp: Compression; trim: number }[] = [
  { id: 'roh', label: 'Roh', tone: { preset: 'roh', low: 0, mid: 0, high: 0, cut: false }, comp: FLAT, trim: 1 },
  {
    id: 'trompete',
    label: 'Trompete weich',
    tone: { preset: 'trompete', low: 1, mid: -3, high: -1, cut: true },
    comp: { threshold: -20, ratio: 2.5, attack: 0.012, release: 0.22, knee: 12 },
    trim: 0.72,
  },
  {
    id: 'gitarre',
    label: 'Gitarre Anschlag',
    tone: { preset: 'gitarre', low: -1, mid: -2, high: 3, cut: true },
    comp: { threshold: -24, ratio: 3, attack: 0.02, release: 0.15, knee: 8 },
    trim: 0.82,
  },
];

/** `seconds`: Nachhall bis -60 dB. `bright`: wie viel Höhen der Raum zurückwirft (0 bis 1). */
export const ROOMS: { id: RoomId; label: string; seconds: number; predelay: number; bright: number }[] = [
  { id: 'ohne', label: 'Ohne', seconds: 0, predelay: 0, bright: 0 },
  { id: 'wohnzimmer', label: 'Wohnzimmer', seconds: 0.45, predelay: 0.004, bright: 0.35 },
  { id: 'proberaum', label: 'Proberaum', seconds: 0.8, predelay: 0.008, bright: 0.6 },
  { id: 'kirche', label: 'Holzkirche', seconds: 1.9, predelay: 0.02, bright: 0.45 },
  { id: 'saal', label: 'Konzertsaal', seconds: 2.4, predelay: 0.026, bright: 0.55 },
];

export const DEFAULT_DEPTH = 0.3;
export const DEFAULT_ROOM_AMOUNT = 0.35;

export const toneOf = (track: Track): Tone => track.tone ?? PRESETS[0].tone;
export const depthOf = (track: Track) => track.depth ?? DEFAULT_DEPTH;
export const roomOf = (project: Project): RoomId => (project.effects === false ? 'ohne' : (project.room ?? 'ohne'));

/** Alles, was eine Stimme auf ihrem Weg zum Lautsprecher braucht. */
export function stripSettings(project: Project, track: Track) {
  const on = project.effects !== false;
  const tone = on ? toneOf(track) : PRESETS[0].tone;
  const depth = depthOf(track);
  const preset = PRESETS.find((p) => p.id === tone.preset) ?? PRESETS[0];
  return {
    cutHz: tone.cut ? (tone.preset === 'trompete' ? 120 : 75) : 10,
    low: tone.low,
    mid: tone.mid,
    high: tone.high,
    comp: preset.comp,
    // In der zweiten Reihe sitzt man leiser, ganz vorn lauter.
    gain: track.volume * preset.trim * (on ? 1 - 0.5 * (depth - DEFAULT_DEPTH) : 1),
    pan: track.pan,
    // Weiter hinten hört man mehr Raum; vorn kommt er später nach.
    send: roomOf(project) === 'ohne' ? 0 : (project.roomAmount ?? DEFAULT_ROOM_AMOUNT) * (0.35 + depth),
    delay: 0.004 + 0.028 * (1 - depth),
  };
}

function noise(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  };
}

/** Der Nachhall eines Raums, aus Rauschen gerechnet. Immer gleich, links und rechts verschieden. */
export function impulse(id: RoomId, rate: number): [Float32Array, Float32Array] | null {
  const room = ROOMS.find((r) => r.id === id);
  if (!room?.seconds) return null;
  const start = Math.round(room.predelay * rate);
  const length = start + Math.round(room.seconds * rate);
  return [0, 1].map((channel) => {
    const out = new Float32Array(length);
    const random = noise(4711 + channel * 97);
    let smooth = 0;
    for (let i = start; i < length; i++) {
      const t = (i - start) / rate / room.seconds;
      // Die Höhen sterben zuerst.
      smooth += room.bright * (1 - 0.7 * t) * (random() - smooth);
      out[i] = smooth * Math.exp(-6.91 * t) * Math.min(1, (i - start) / (0.004 * rate));
    }
    let energy = 0;
    for (let i = start; i < length; i++) energy += out[i] * out[i];
    const scale = 1 / Math.sqrt(energy);
    for (let i = start; i < length; i++) out[i] *= scale;
    return out;
  }) as [Float32Array, Float32Array];
}

// Die Bühne von oben: Reihen im Bogen vor dem Pult. Seitlich ist das Panorama, in der Tiefe der Abstand.
export const STAGE = { width: 320, height: 210, x: 160, y: 196, inner: 62, outer: 170, half: 135, bend: 60 };

const bendAt = (pan: number) => Math.cos((pan * STAGE.bend * Math.PI) / 180);

export function seatOf(pan: number, depth: number): [number, number] {
  return [STAGE.x + pan * STAGE.half, STAGE.y - (STAGE.inner + depth * (STAGE.outer - STAGE.inner)) * bendAt(pan)];
}

export function placeAt(x: number, y: number): { pan: number; depth: number } {
  const clamp = (v: number, min: number) => Math.round(Math.min(1, Math.max(min, v)) * 100) / 100;
  const pan = clamp((x - STAGE.x) / STAGE.half, -1);
  const radius = (STAGE.y - y) / bendAt(pan);
  return { pan, depth: clamp((radius - STAGE.inner) / (STAGE.outer - STAGE.inner), 0) };
}
