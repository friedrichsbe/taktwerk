// Das Sicherungsformat: eine ZIP mit der Beschreibung des Stücks und jedem Take als WAV.

import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import { meterById } from '../takt/meters';
import { clampBpm } from '../takt/tempo';
import { MAX_PEAKS, newId, type Project, type Take, type Track } from './model';
import type { Section } from './score';
import { PRESETS, ROOMS, type Tone } from './stage';
import { decodeWav, encodeWav } from './wav';

export interface Audio {
  samples: Int16Array;
  sampleRate: number;
}

const FORMAT = 'taktwerk-bundle';
const SUFFIX = '.taktwerk.zip';
const MAX_BYTES = 600 * 1024 * 1024;

export function packProject(project: Project, audio: Map<string, Audio>): Uint8Array {
  const files: Zippable = {
    'manifest.json': strToU8(JSON.stringify({ format: FORMAT, schemaVersion: '1.0.0', exportedAt: new Date().toISOString() })),
    'project.json': strToU8(JSON.stringify(project)),
  };
  for (const [id, { samples, sampleRate }] of audio) {
    // Audio lässt sich kaum komprimieren, also gar nicht erst versuchen.
    files[`audio/${id}.wav`] = [encodeWav([samples], sampleRate), { level: 0 }];
  }
  return zipSync(files);
}

const text = (value: unknown, fallback: string) => (typeof value === 'string' && value.trim() ? value.slice(0, 80) : fallback);
const number = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

function tone(value: any): Tone | undefined {
  const preset = PRESETS.find((p) => p.id === value?.preset);
  if (!preset) return undefined;
  const db = (v: unknown) => number(v, 0, -12, 12);
  return { preset: preset.id, low: db(value.low), mid: db(value.mid), high: db(value.high), cut: value.cut === true };
}

function sections(value: unknown): Section[] | undefined {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  return value.slice(0, 60).map((raw: any, i) => ({
    id: newId(),
    name: text(raw?.name, String(i + 1)).slice(0, 12),
    bars: Math.round(number(raw?.bars, 8, 1, 200)),
    meter: meterById(String(raw?.meter)).id,
    bpm: clampBpm(number(raw?.bpm, 92, 20, 300)),
    ramp: raw?.ramp === true,
    fermata: Math.round(number(raw?.fermata, 0, 0, 8)),
    repeat: raw?.repeat === true,
  }));
}

/**
 * Liest eine Sicherung. Alles aus der Datei wird geprüft und bekommt neue Kennungen,
 * damit sie nie ein vorhandenes Stück überschreibt.
 */
export function unpackProject(bytes: Uint8Array): { project: Project; audio: Map<string, Audio>; originalId: string | null } {
  let total = 0;
  const files = unzipSync(bytes, {
    filter: (file) => {
      total += file.originalSize;
      if (total > MAX_BYTES) throw new Error('Die Sicherung ist zu groß.');
      return true;
    },
  });
  if (!files['manifest.json'] || !files['project.json']) throw new Error('Das ist keine Taktwerk-Sicherung.');
  const manifest = JSON.parse(strFromU8(files['manifest.json']));
  if (manifest?.format !== FORMAT || !String(manifest.schemaVersion).startsWith('1.')) {
    throw new Error('Diese Sicherung stammt aus einer anderen Version.');
  }
  const raw = JSON.parse(strFromU8(files['project.json']));
  if (!raw || !Array.isArray(raw.tracks) || raw.tracks.length > 64) throw new Error('Die Sicherung ist beschädigt.');

  const audio = new Map<string, Audio>();
  const tracks: Track[] = raw.tracks.map((track: any, index: number): Track => {
    let active: string | null = null;
    const takes: Take[] = [];
    for (const take of Array.isArray(track?.takes) ? track.takes : []) {
      const file = files[`audio/${take?.id}.wav`];
      if (!file) continue;
      const decoded = decodeWav(file);
      const id = newId();
      audio.set(id, decoded);
      if (take.id === track.activeTake) active = id;
      takes.push({
        id,
        createdAt: number(take.createdAt, Date.now(), 0, 1e14),
        sampleRate: decoded.sampleRate,
        frames: decoded.samples.length,
        start: number(take.start, 0, 0, 36000),
        nudgeMs: number(take.nudgeMs, 0, -2000, 2000),
        peaks: Array.isArray(take.peaks) ? take.peaks.slice(0, MAX_PEAKS).map((p: unknown) => number(p, 0, 0, 1)) : [],
        part: take.part ? { from: number(take.part.from, 0, 0, 36000), to: number(take.part.to, 0, 0, 36000) } : undefined,
      });
    }
    return {
      id: newId(),
      name: text(track?.name, `Stimme ${index + 1}`),
      instrument: ['trompete', 'gitarre'].includes(track?.instrument) ? track.instrument : 'andere',
      volume: number(track?.volume, 1, 0, 1.5),
      pan: number(track?.pan, 0, -1, 1),
      mute: track?.mute === true,
      solo: track?.solo === true,
      tone: tone(track?.tone),
      depth: typeof track?.depth === 'number' ? number(track.depth, 0.3, 0, 1) : undefined,
      takes,
      activeTake: active ?? takes.at(-1)?.id ?? null,
    };
  });

  const project: Project = {
    id: newId(),
    title: text(raw.title, 'Ohne Titel'),
    bpm: clampBpm(number(raw.bpm, 92, 20, 300)),
    meter: meterById(String(raw.meter)).id,
    countInBars: Math.round(number(raw.countInBars, 1, 0, 2)),
    click: ['aus', 'immer'].includes(raw.click) ? raw.click : 'vorzaehler',
    note: typeof raw.note === 'string' ? raw.note.slice(0, 2000) : '',
    room: ROOMS.find((r) => r.id === raw.room)?.id,
    roomAmount: typeof raw.roomAmount === 'number' ? number(raw.roomAmount, 0.35, 0, 1) : undefined,
    effects: raw.effects === false ? false : undefined,
    sections: sections(raw.sections),
    conductor: raw.conductor === true ? true : undefined,
    createdAt: number(raw.createdAt, Date.now(), 0, 1e14),
    updatedAt: Date.now(),
    tracks,
  };
  const originalId = typeof raw.id === 'string' && /^[0-9a-f-]{36}$/i.test(raw.id) ? raw.id : null;
  return { project, audio, originalId };
}

/** Alles auf einmal: jedes Stück als eigene Sicherung, dazu das Übungsheft. */
export function packAll(bundles: { name: string; bytes: Uint8Array }[], practice: unknown, pieces: unknown): Uint8Array {
  const files: Zippable = { 'heft.json': strToU8(JSON.stringify(practice)), 'pult.json': strToU8(JSON.stringify(pieces)) };
  bundles.forEach(({ name, bytes }, i) => (files[`${String(i + 1).padStart(2, '0')} ${name}${SUFFIX}`] = [bytes, { level: 0 }]));
  return zipSync(files);
}

/** Ist es eine Gesamtsicherung? Dann ihre Stücke und das Heft, sonst `null`. */
export function unpackAll(bytes: Uint8Array): { bundles: Uint8Array[]; practice: unknown; pieces: unknown } | null {
  let total = 0;
  let single = false;
  const files = unzipSync(bytes, {
    filter: (file) => {
      if (file.name === 'manifest.json') single = true;
      const wanted = file.name === 'heft.json' || file.name === 'pult.json' || file.name.endsWith(SUFFIX);
      if (wanted) total += file.originalSize;
      if (total > MAX_BYTES) throw new Error('Die Sicherung ist zu groß.');
      return wanted;
    },
  });
  if (single || (!files['heft.json'] && Object.keys(files).length === 0)) return null;
  return {
    bundles: Object.keys(files)
      .filter((name) => name.endsWith(SUFFIX))
      .sort()
      .map((name) => files[name]),
    practice: files['heft.json'] ? JSON.parse(strFromU8(files['heft.json'])) : [],
    // Kam mit 0.3 dazu.
    pieces: files['pult.json'] ? JSON.parse(strFromU8(files['pult.json'])) : [],
  };
}
