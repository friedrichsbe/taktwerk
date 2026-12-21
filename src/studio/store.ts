// Stücke und ihr Ton, alles in der Datenbank des Geräts.

import type { Audio } from './bundle';
import type { Project } from './model';

let database: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('taktwerk', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('projects', { keyPath: 'id' });
      request.result.createObjectStore('audio');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      database = null;
      reject(request.error);
    };
  });
  return database;
}

/** Erst wenn die Transaktion durch ist, gilt etwas als gespeichert. */
async function run<T>(store: 'projects' | 'audio', mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = action(transaction.objectStore(store));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = transaction.onabort = () => reject(transaction.error ?? request.error);
  });
}

export async function listProjects(): Promise<Project[]> {
  const all = await run<Project[]>('projects', 'readonly', (s) => s.getAll());
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}
export const saveProject = (project: Project) => run('projects', 'readwrite', (s) => s.put(project));
export const removeProject = (id: string) => run('projects', 'readwrite', (s) => s.delete(id));
export const saveAudio = (takeId: string, audio: Audio) => run('audio', 'readwrite', (s) => s.put(audio, takeId));
export const removeAudio = (key: string) => run('audio', 'readwrite', (s) => s.delete(key));
export const loadAudio = (takeId: string) => run<Audio | undefined>('audio', 'readonly', (s) => s.get(takeId));

/**
 * Löscht Ton, den kein Stück mehr braucht. Läuft nur beim Öffnen der App, damit
 * „Rückgängig“ bis dahin immer funktioniert.
 */
export async function collectGarbage() {
  const used = new Set((await listProjects()).flatMap((p) => p.tracks.flatMap((t) => t.takes.map((take) => take.id))));
  const keys = await run<IDBValidKey[]>('audio', 'readonly', (s) => s.getAllKeys());
  for (const key of keys) {
    if (!used.has(String(key))) await run('audio', 'readwrite', (s) => s.delete(key));
  }
}

/** Bittet den Browser, die Aufnahmen nicht von sich aus zu löschen. */
export function keepStorage() {
  navigator.storage?.persist?.().catch(() => {});
}
