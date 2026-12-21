// Aus den Takes werden Dateien zum Mitnehmen.

import { zipSync, type Zippable } from 'fflate';
import { safeFileName, saveFile } from '../share';
import { readEntries } from '../heft/practice';
import { packAll, packProject, type Audio } from './bundle';
import { activeTake, audibleTracks, duration, mixdown, resample, takeStart, type Project, type Track, type Voice } from './model';
import { loadAudio } from './store';
import { encodeWav } from './wav';

async function load(takeId: string): Promise<Audio> {
  const audio = await loadAudio(takeId);
  if (!audio) throw new Error('Eine Aufnahme fehlt im Speicher.');
  return audio;
}

async function voice(track: Track, rate: number): Promise<Voice | null> {
  const take = activeTake(track);
  if (!take) return null;
  const audio = await load(take.id);
  return {
    samples: resample(audio.samples, audio.sampleRate, rate),
    offset: Math.round(takeStart(take) * rate),
    volume: track.volume,
    pan: track.pan,
  };
}

const rateOf = (project: Project) => project.tracks.map(activeTake).find(Boolean)?.sampleRate ?? 48000;
const frames = (project: Project, rate: number) => Math.ceil(duration(project) * rate);

/** Ungefähre Dateigrößen in Bytes, damit man vor dem Export weiß, was kommt. */
export function exportSizes(project: Project) {
  const rate = rateOf(project);
  const mono = frames(project, rate) * 2;
  return {
    mix: mono * 2,
    stems: mono * project.tracks.filter((t) => activeTake(t)).length,
    backup: project.tracks.flatMap((t) => t.takes).reduce((sum, take) => sum + take.frames * 2, 0),
  };
}

/** Alles, was gerade zu hören wäre, als eine Stereo-Datei. */
export async function exportMix(project: Project) {
  const rate = rateOf(project);
  const voices: Voice[] = [];
  for (const track of audibleTracks(project.tracks)) {
    const v = await voice(track, rate);
    if (v) voices.push(v);
  }
  const channels = mixdown(voices, frames(project, rate));
  await saveFile(`${safeFileName(project.title)}.wav`, encodeWav(channels, rate), 'audio/wav');
}

/** Jede Stimme einzeln, alle ab Takt 1 gleich lang: passt in jedes Schnittprogramm. */
export async function exportStems(project: Project) {
  const rate = rateOf(project);
  const length = frames(project, rate);
  const files: Zippable = {};
  for (const [index, track] of project.tracks.entries()) {
    const v = await voice(track, rate);
    if (!v) continue;
    const out = new Int16Array(length);
    const skip = Math.max(0, -v.offset);
    out.set(v.samples.subarray(skip, skip + Math.max(0, length - Math.max(0, v.offset))), Math.max(0, v.offset));
    files[`${String(index + 1).padStart(2, '0')} ${safeFileName(track.name)}.wav`] = [encodeWav([out], rate), { level: 0 }];
  }
  await saveFile(`${safeFileName(project.title)} Stimmen.zip`, zipSync(files), 'application/zip');
}

async function bundle(project: Project) {
  const audio = new Map<string, Audio>();
  for (const track of project.tracks) {
    for (const take of track.takes) audio.set(take.id, await load(take.id));
  }
  return packProject(project, audio);
}

export async function exportBackup(project: Project) {
  await saveFile(`${safeFileName(project.title)}.taktwerk.zip`, await bundle(project), 'application/zip');
}

/** Alle Stücke und das Heft in einer Datei, für einen neuen oder verlorenen Apparat. */
export async function exportEverything(projects: Project[]) {
  const bundles: { name: string; bytes: Uint8Array }[] = [];
  for (const project of projects) bundles.push({ name: safeFileName(project.title), bytes: await bundle(project) });
  const date = new Date().toISOString().slice(0, 10);
  await saveFile(`Taktwerk Sicherung ${date}.zip`, packAll(bundles, readEntries()), 'application/zip');
}
