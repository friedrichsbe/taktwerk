// Während der Aufnahme wandert der Ton sekundenweise in die Datenbank. Stürzt die App ab
// oder wird sie beendet, liegt er noch da und wird beim nächsten Start zum Take.

import { newId, toInt16, type Project } from './model';
import { listProjects, loadAudio, removeAudio, saveAudio, saveProject } from './store';
import { storeTake, type Spot } from './takes';

interface Note {
  id: string;
  projectId: string;
  trackId: string;
  start: number;
  sampleRate: number;
  /** Ersetzt nur eine Stelle in einem vorhandenen Take. */
  spot: { baseId: string | null; from: number; until: number | null } | null;
}

const KEY = 'aufnahme';
const block = (id: string, index: number) => `rec:${id}:${index}`;

export function concat<T extends Float32Array | Int16Array>(parts: T[]): T {
  const Kind = (parts[0]?.constructor ?? Float32Array) as new (length: number) => T;
  const out = new Kind(parts.reduce((sum, p) => sum + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

export function startJournal(projectId: string, trackId: string, start: number, spot: Spot | null = null) {
  const id = newId();
  let pending: Float32Array[] = [];
  let length = 0;
  let index = 0;
  let written = Promise.resolve<unknown>(undefined);

  return {
    add(chunk: Float32Array, sampleRate: number) {
      if (index === 0 && length === 0) {
        const into = spot && { baseId: spot.base?.id ?? null, from: spot.from, until: spot.until };
        const note: Note = { id, projectId, trackId, start, sampleRate, spot: into };
        localStorage.setItem(KEY, JSON.stringify(note));
      }
      pending.push(chunk);
      length += chunk.length;
      if (length < sampleRate) return;
      const audio = { samples: toInt16(concat(pending)), sampleRate };
      const key = block(id, index++);
      pending = [];
      length = 0;
      written = written.then(() => saveAudio(key, audio)).catch((e) => console.warn('Zwischensichern fehlgeschlagen', e));
    },
    /** Der Take ist sicher gespeichert (oder verworfen): Die Zwischenstücke können weg. */
    async discard() {
      await written;
      localStorage.removeItem(KEY);
      for (let i = 0; i < index; i++) await removeAudio(block(id, i)).catch(() => {});
    },
  };
}

/** Holt eine unterbrochene Aufnahme zurück. Gibt den Titel des Stücks zurück, falls eine da war. */
export async function recover(): Promise<string | null> {
  let note: Note;
  try {
    note = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!note?.id) return null;
  } catch {
    localStorage.removeItem(KEY);
    return null;
  }
  const parts: Int16Array[] = [];
  for (;;) {
    const audio = await loadAudio(block(note.id, parts.length));
    if (!audio) break;
    parts.push(audio.samples);
  }

  let title: string | null = null;
  const project: Project | undefined = (await listProjects()).find((p) => p.id === note.projectId);
  const track = project?.tracks.find((t) => t.id === note.trackId);
  if (project && track && parts.length) {
    const base = track.takes.find((t) => t.id === note.spot?.baseId) ?? null;
    const take = await storeTake({ samples: concat(parts), sampleRate: note.sampleRate }, note.start, note.spot && { ...note.spot, base });
    track.takes.push(take);
    track.activeTake = take.id;
    await saveProject({ ...project, updatedAt: Date.now() });
    title = project.title;
  }
  localStorage.removeItem(KEY);
  for (let i = 0; i < parts.length; i++) await removeAudio(block(note.id, i));
  return title;
}
