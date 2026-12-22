// Was ein Stück ist, und die Rechnungen dazu. Ohne Browser-APIs, damit alles testbar bleibt.

import type { Section } from './score';
import type { RoomId, Tone } from './stage';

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
  /** Nur diese Stelle (Sekunden im Stück) ist neu, der Rest stammt aus einem früheren Take. */
  part?: { from: number; to: number };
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
  /** Klang der Stimme; fehlt = roh. */
  tone?: Tone;
  /** Platz auf der Bühne: 0 ganz vorn, 1 hinten. */
  depth?: number;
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
  /** Ablauf mit Taktwechseln; ohne ihn gelten `bpm` und `meter` durchgehend. */
  sections?: Section[];
  /** Die Amsel dirigiert beim Spielen und Aufnehmen sichtbar mit. */
  conductor?: boolean;
  room?: RoomId;
  /** Wie viel Hall, 0 bis 1. */
  roomAmount?: number;
  /** Auf `false` klingt alles trocken, die Einstellungen bleiben. */
  effects?: boolean;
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

/** Setzt an ihren alten Platz zurück, was zwischen `before` und `after` verschwunden ist. */
function reinsert<T extends { id: string }>(before: T[], after: T[], now: T[]): T[] {
  const result = [...now];
  const has = (list: T[], id: string) => list.some((x) => x.id === id);
  before.forEach((item, i) => {
    if (has(after, item.id) || has(result, item.id)) return;
    const neighbour = before.slice(0, i).reverse().find((x) => has(result, x.id));
    result.splice(neighbour ? result.findIndex((x) => x.id === neighbour.id) + 1 : 0, 0, item);
  });
  return result;
}

/**
 * „Rückgängig“: holt nur das Gelöschte zurück. Was seit dem Löschen dazukam, etwa eine
 * neue Aufnahme, bleibt und bleibt auch gewählt.
 */
export function restore(before: Project, after: Project, now: Project): Project {
  const tracks = reinsert(before.tracks, after.tracks, now.tracks).map((track) => {
    const old = before.tracks.find((t) => t.id === track.id);
    const cut = after.tracks.find((t) => t.id === track.id);
    if (!old || !cut || old.takes === cut.takes) return track;
    return {
      ...track,
      takes: reinsert(old.takes, cut.takes, track.takes),
      activeTake: track.activeTake === cut.activeTake ? old.activeTake : track.activeTake,
    };
  });
  const sections = reinsert(before.sections ?? [], after.sections ?? [], now.sections ?? []);
  return { ...now, tracks, sections: sections.length ? sections : undefined };
}

/** Wie viele Spitzen ein Take braucht: 20 je Sekunde, damit man auch vergrößert die Einsätze sieht. */
export const peakCount = (frames: number, sampleRate: number) => Math.max(1, Math.min(MAX_PEAKS, Math.ceil((frames / sampleRate) * 20)));
export const MAX_PEAKS = 6000;

export function peaksOf(samples: Float32Array | Int16Array, sampleRate: number): number[] {
  const scale = samples instanceof Int16Array ? 1 / 32768 : 1;
  const count = Math.min(peakCount(samples.length, sampleRate), samples.length);
  return Array.from({ length: count }, (_, b) => {
    const from = Math.floor((b * samples.length) / count);
    const to = Math.floor(((b + 1) * samples.length) / count);
    let peak = 0;
    for (let i = from; i < to; i++) peak = Math.max(peak, Math.abs(samples[i] * scale));
    return Math.round(peak * 1000) / 1000;
  });
}

interface Placed {
  samples: Int16Array;
  sampleRate: number;
  /** Sekunde im Stück. */
  start: number;
}

/** So lang gehen Alt und Neu ineinander über. */
export const FADE = 0.03;

/**
 * Setzt eine neue Aufnahme in eine alte ein. Davor und nach `until` bleibt die alte stehen.
 * Der erste Übergang liegt am Anfang der neuen Aufnahme, der zweite direkt hinter `until`.
 */
export function patch(old: Placed | null, fresh: Placed, until = Infinity): { samples: Int16Array; start: number } {
  const rate = fresh.sampleRate;
  const fade = Math.round(FADE * rate);
  const at = Math.round(fresh.start * rate);
  const kept = old ? resample(old.samples, old.sampleRate, rate) : new Int16Array(0);
  const keptAt = old ? Math.round(old.start * rate) : at;
  const length = Math.max(0, Math.min(fresh.samples.length, Math.round(until * rate) - at + fade));
  const begin = Math.max(0, Math.min(keptAt, at));
  const out = new Int16Array(Math.max(keptAt + kept.length, at + length) - begin);
  out.set(kept.subarray(Math.max(0, begin - keptAt)), Math.max(0, keptAt - begin));
  // Beginnt das Neue vor dem Alten, gibt es nichts zu überblenden.
  const fadeIn = at <= keptAt ? 0 : fade;
  for (let i = 0; i < length; i++) {
    const rise = i < fadeIn ? Math.sin(((i / fadeIn) * Math.PI) / 2) : 1;
    const fall = length - i < fade ? Math.sin((((length - i) / fade) * Math.PI) / 2) : 1;
    const gain = rise * fall;
    const n = at - begin + i;
    const mixed = out[n] * Math.sqrt(1 - gain * gain) + fresh.samples[i] * gain;
    out[n] = Math.max(-32768, Math.min(32767, Math.round(mixed)));
  }
  return { samples: out, start: begin / rate };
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

/** Würde die Mischung übersteuern, wird das Ganze leiser gemacht. */
export function limit(channels: Float32Array[]) {
  let peak = 0;
  for (const channel of channels) for (let i = 0; i < channel.length; i++) peak = Math.max(peak, Math.abs(channel[i]));
  if (peak <= 0.99) return;
  const gain = 0.99 / peak;
  for (const channel of channels) for (let i = 0; i < channel.length; i++) channel[i] *= gain;
}
