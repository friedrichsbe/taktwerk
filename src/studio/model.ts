// Was ein Stück ist, und die Rechnungen dazu. Ohne Browser-APIs, damit alles testbar bleibt.

export type Instrument = 'trompete' | 'gitarre' | 'andere';
export type ClickMode = 'aus' | 'vorzaehler' | 'immer';

export interface Take {
  id: string;
  createdAt: number;
  sampleRate: number;
  frames: number;
  /** Ab welcher Sekunde des Stücks der Take klingt. */
  start: number;
  /** Feinschieben von Hand in Millisekunden, negativ = früher. */
  nudgeMs: number;
  /** Höchster Ausschlag je Abschnitt (0 bis 1) für die Zeichnung. */
  peaks: number[];
}

export interface Track {
  id: string;
  name: string;
  instrument: Instrument;
  /** 0 bis 1,5. */
  volume: number;
  /** -1 links bis 1 rechts. */
  pan: number;
  mute: boolean;
  solo: boolean;
  takes: Take[];
  activeTake: string | null;
}

export interface Project {
  id: string;
  title: string;
  bpm: number;
  meter: string;
  countInBars: number;
  click: ClickMode;
  note?: string;
  createdAt: number;
  updatedAt: number;
  tracks: Track[];
}

export const newId = () => crypto.randomUUID();

export function newTrack(name: string, instrument: Instrument, pan = 0): Track {
  return { id: newId(), name, instrument, volume: 1, pan, mute: false, solo: false, takes: [], activeTake: null };
}

export const TEMPLATES = [
  {
    id: 'duett',
    label: 'Zwei Trompeten und Gitarre',
    tracks: () => [newTrack('Gitarre', 'gitarre'), newTrack('Trompete 1', 'trompete', -0.35), newTrack('Trompete 2', 'trompete', 0.35)],
  },
  { id: 'solo', label: 'Trompete mit Begleitung', tracks: () => [newTrack('Gitarre', 'gitarre', -0.2), newTrack('Trompete', 'trompete', 0.2)] },
  { id: 'frei', label: 'Leeres Blatt', tracks: () => [newTrack('Stimme 1', 'andere')] },
];

export function newProject(title: string, template = TEMPLATES[0], now = Date.now()): Project {
  return { id: newId(), title, bpm: 92, meter: '4/4', countInBars: 1, click: 'vorzaehler', createdAt: now, updatedAt: now, tracks: template.tracks() };
}

export const activeTake = (track: Track) => track.takes.find((t) => t.id === track.activeTake) ?? null;

/** Sind Stimmen solo geschaltet, klingen nur diese; stumme nie. */
export function audibleTracks(tracks: Track[]): Track[] {
  const solo = tracks.some((t) => t.solo);
  return tracks.filter((t) => !t.mute && (!solo || t.solo));
}

/** Wo der Take im Stück liegt (Sekunden), inklusive Feinschieben. */
export const takeStart = (take: Take) => take.start + take.nudgeMs / 1000;
export const takeEnd = (take: Take) => takeStart(take) + take.frames / take.sampleRate;

/** Länge des Stücks: bis zum Ende des längsten aktiven Takes. */
export function duration(project: Project): number {
  return Math.max(0, ...project.tracks.map((t) => activeTake(t)).map((take) => (take ? takeEnd(take) : 0)));
}

/** Gleiche Lautheit über das ganze Panorama. */
export function panGains(pan: number): [number, number] {
  const angle = ((Math.max(-1, Math.min(1, pan)) + 1) * Math.PI) / 4;
  return [Math.cos(angle), Math.sin(angle)];
}

export function peaksOf(samples: Float32Array | Int16Array, buckets = 240): number[] {
  const scale = samples instanceof Int16Array ? 1 / 32768 : 1;
  const count = Math.min(buckets, samples.length);
  return Array.from({ length: count }, (_, b) => {
    const from = Math.floor((b * samples.length) / count);
    const to = Math.floor(((b + 1) * samples.length) / count);
    let peak = 0;
    for (let i = from; i < to; i++) peak = Math.max(peak, Math.abs(samples[i] * scale));
    return Math.round(peak * 1000) / 1000;
  });
}

/** Für Takes, die auf einem Gerät mit anderer Abtastrate aufgenommen wurden. */
export function resample(samples: Int16Array, from: number, to: number): Int16Array {
  if (from === to) return samples;
  const out = new Int16Array(Math.round((samples.length * to) / from));
  for (let i = 0; i < out.length; i++) {
    const at = (i * from) / to;
    const left = Math.floor(at);
    const right = Math.min(samples.length - 1, left + 1);
    out[i] = samples[left] + (samples[right] - samples[left]) * (at - left);
  }
  return out;
}

/** War das Mikrofon übersteuert? Einzelne Spitzen am Anschlag zählen noch nicht. */
export function isClipped(samples: Int16Array): boolean {
  let at = 0;
  for (let i = 0; i < samples.length; i++) if (samples[i] >= 32500 || samples[i] <= -32500) at++;
  return at > Math.max(20, samples.length * 0.0002);
}

export function toInt16(samples: Float32Array): Int16Array {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    out[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
  }
  return out;
}

export interface Voice {
  samples: Int16Array;
  /** Erstes Frame im Stück; negativ schneidet den Anfang ab. */
  offset: number;
  volume: number;
  pan: number;
}

/** Mischt die Stimmen zu Stereo. Würde es übersteuern, wird das Ganze leiser gemacht. */
export function mixdown(voices: Voice[], frames: number): [Float32Array, Float32Array] {
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  for (const voice of voices) {
    const [l, r] = panGains(voice.pan);
    const gainL = (voice.volume * l) / 32768;
    const gainR = (voice.volume * r) / 32768;
    const from = Math.max(0, -voice.offset);
    const to = Math.min(voice.samples.length, frames - voice.offset);
    for (let i = from; i < to; i++) {
      left[i + voice.offset] += voice.samples[i] * gainL;
      right[i + voice.offset] += voice.samples[i] * gainR;
    }
  }
  let peak = 0;
  for (let i = 0; i < frames; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  if (peak > 0.99) {
    const gain = 0.99 / peak;
    for (let i = 0; i < frames; i++) {
      left[i] *= gain;
      right[i] *= gain;
    }
  }
  return [left, right];
}
