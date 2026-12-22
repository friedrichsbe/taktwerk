// Sicherung und Rückweg. Das Studio und die Einstellungen benutzen beide diesen Weg.

import { mergeEntries, readEntries, writeEntries } from '../heft/practice';
import { changeDesk, readDesk } from '../takt/desk';
import { mergePieces } from '../takt/pieces';
import { unpackAll, unpackProject } from './bundle';
import { exportEverything } from './export';
import { recover } from './journal';
import type { Project } from './model';
import { collectGarbage, keepStorage, listProjects, saveAudio, saveProject } from './store';

export const megabytes = (bytes: number) => `${Math.max(0.1, bytes / 1e6).toFixed(1).replace('.', ',')} MB`;
export const audioBytes = (projects: Project[]) => projects.flatMap((p) => p.tracks.flatMap((t) => t.takes)).reduce((sum, take) => sum + take.frames * 2, 0);

let cleaned: Promise<string | null> | null = null;
/**
 * Rettet eine abgebrochene Aufnahme und räumt dann auf; die Zwischenstücke gehören noch zu keinem Stück.
 * Nur einmal je App-Start: Danach darf nichts mehr gelöscht werden, was „Rückgängig“ noch braucht.
 * Liefert den Titel des geretteten Stücks.
 */
export function tidy() {
  return (cleaned ??= (async () => {
    let title: string | null = null;
    try {
      title = (await recover()) || null;
      await collectGarbage();
    } catch (e) {
      console.warn('Aufräumen fehlgeschlagen', e);
    }
    return title;
  })());
}

export async function backUp() {
  await tidy();
  await exportEverything(await listProjects());
  localStorage.setItem('gesichert', String(Date.now()));
}

async function keepAudio(audio: ReturnType<typeof unpackProject>['audio']) {
  await tidy(); // sonst könnte das Aufräumen den neuen Ton gleich wieder mitnehmen
  for (const [id, data] of audio) await saveAudio(id, data);
}

/** Liest ein einzelnes Stück (`project`) oder eine ganze Sicherung ein und sagt, was passiert ist. */
export async function readArchive(file: File): Promise<{ project: Project | null; text: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const everything = unpackAll(bytes);
  keepStorage();
  if (!everything) {
    // Ein einzelnes Stück wird immer als neues angelegt.
    const { project, audio } = unpackProject(bytes);
    await keepAudio(audio);
    await saveProject(project);
    window.dispatchEvent(new Event('taktwerk:archive'));
    return { project, text: `„${project.title}“ liegt jetzt im Studio.` };
  }
  const present = new Set((await listProjects()).map((p) => p.id));
  let restored = 0;
  for (const bundle of everything.bundles) {
    const { project, audio, originalId } = unpackProject(bundle);
    // Was noch da ist, bleibt unangetastet.
    if (originalId && present.has(originalId)) continue;
    await keepAudio(audio);
    await saveProject({ ...project, id: originalId ?? project.id });
    restored++;
  }
  writeEntries(mergeEntries(readEntries(), everything.practice));
  changeDesk({ pieces: mergePieces(readDesk().pieces, everything.pieces) });
  window.dispatchEvent(new Event('taktwerk:archive'));
  const kept = everything.bundles.length - restored;
  return { project: null, text: `Zurückgeholt: ${restored} ${restored === 1 ? 'Stück' : 'Stücke'}, Übungsheft und Pult.${kept ? ` Schon da: ${kept}.` : ''}` };
}

export function archiveProblem(e: unknown): string {
  console.error(e);
  return e instanceof Error && !(e instanceof SyntaxError) ? e.message : 'Die Datei ließ sich nicht lesen.';
}
