import { useEffect, useRef, useState } from 'react';
import { mergeEntries, readEntries, writeEntries } from '../heft/practice';
import { unpackAll, unpackProject } from './bundle';
import { exportEverything } from './export';
import { InstrumentIcon } from './InstrumentIcon';
import { recover } from './journal';
import { activeTake, duration, newProject, TEMPLATES, type Project } from './model';
import { ProjectScreen } from './ProjectScreen';
import { collectGarbage, keepStorage, listProjects, removeProject, saveAudio, saveProject } from './store';
import { formatTime } from './score';

const megabytes = (bytes: number) => `${Math.max(0.1, bytes / 1e6).toFixed(1).replace('.', ',')} MB`;

// Nur einmal je App-Start: Danach darf nichts mehr gelöscht werden, was „Rückgängig“ noch braucht.
let cleaned: Promise<void> | null = null;

export function StudioScreen({ active }: { active: boolean }) {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [deleted, setDeleted] = useState<Project | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState<number | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const reload = () => listProjects().then(setProjects);
  const size = projects?.flatMap((p) => p.tracks.flatMap((t) => t.takes)).reduce((sum, take) => sum + take.frames * 2, 0) ?? 0;

  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => setUsed(e.usage ?? null), () => {});
  }, [projects]);

  useEffect(() => {
    // Erst retten, dann aufräumen: Die Zwischenstücke gehören noch zu keinem Stück.
    cleaned ??= recover()
      .then((title) => title && setNotice(`Die unterbrochene Aufnahme in „${title}“ ist gerettet.`))
      .then(collectGarbage)
      .catch((e) => console.warn('Aufräumen fehlgeschlagen', e));
    cleaned.then(reload).catch((e) => {
      console.error(e);
      setError('Der Speicher des Geräts lässt sich nicht öffnen. Im privaten Modus geht das Studio nicht.');
      setProjects([]);
    });
  }, []);

  useEffect(() => {
    if (!deleted) return;
    const timer = setTimeout(() => setDeleted(null), 5000);
    return () => clearTimeout(timer);
  }, [deleted]);

  const add = async (project: Project) => {
    keepStorage();
    await saveProject(project);
    await reload();
    setOpenId(project.id);
  };

  const create = (template: (typeof TEMPLATES)[number]) => add(newProject(`Stück ${(projects?.length ?? 0) + 1}`, template));

  const keepAudio = async (audio: ReturnType<typeof unpackProject>['audio']) => {
    await cleaned; // sonst könnte das Aufräumen den neuen Ton gleich wieder mitnehmen
    for (const [id, data] of audio) await saveAudio(id, data);
  };

  const importFile = async (file: File) => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const everything = unpackAll(bytes);
      if (!everything) {
        // Ein einzelnes Stück wird immer als neues angelegt.
        const { project, audio } = unpackProject(bytes);
        await keepAudio(audio);
        await add(project);
      } else {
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
        keepStorage();
        await reload();
        const kept = everything.bundles.length - restored;
        setNotice(`Zurückgeholt: ${restored} ${restored === 1 ? 'Stück' : 'Stücke'} und das Übungsheft.${kept ? ` Schon da: ${kept}.` : ''}`);
      }
    } catch (e) {
      console.error(e);
      setError(e instanceof Error && !(e instanceof SyntaxError) ? e.message : 'Die Datei ließ sich nicht lesen.');
    }
    setBusy(false);
  };

  const backup = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await exportEverything(projects ?? []);
      localStorage.setItem('gesichert', String(Date.now()));
    } catch (e) {
      console.error(e);
      setError('Die Sicherung ist fehlgeschlagen.');
    }
    setBusy(false);
  };

  const remove = async (project: Project) => {
    setOpenId(null);
    await removeProject(project.id);
    setDeleted(project);
    await reload();
  };

  const open = projects?.find((p) => p.id === openId);
  // Einmal im Monat daran erinnern, sobald es etwas zu verlieren gibt.
  const since = Number(localStorage.getItem('gesichert')) || Math.min(...(projects ?? []).map((p) => p.createdAt));
  const overdue = size > 0 && Date.now() - since > 30 * 864e5;

  return (
    <div className="studio">
      {open ? (
        <ProjectScreen
          key={open.id}
          initial={open}
          active={active}
          onBack={() => {
            setOpenId(null);
            reload();
          }}
          onDelete={remove}
          onDuplicate={add}
        />
      ) : (
        <div className="library">
          <header>
            <h1>Studio</h1>
            <p>{projects?.length ? 'Deine Stücke.' : 'Spiel mit dir selbst im Orchester.'}</p>
          </header>

          {error && (
            <p className="banner" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="banner" role="status">
              {notice}
            </p>
          )}

          {overdue && (
            <p className="banner">
              Lange nicht gesichert. Unten auf „Alles sichern“ tippen und die Datei woanders ablegen.
            </p>
          )}

          <ol className="programme">
            {projects?.map((project) => {
              const takes = project.tracks.filter((t) => activeTake(t)).length;
              return (
                <li key={project.id}>
                  <button onClick={() => setOpenId(project.id)}>
                    <strong>{project.title}</strong>
                    <span className="dots" aria-hidden="true" />
                    <span className="length">{takes ? formatTime(duration(project)) : 'tacet'}</span>
                    <span className="about">
                      {project.tracks.map((t) => (
                        <InstrumentIcon key={t.id} instrument={t.instrument} />
                      ))}
                      {project.sections ? 'mit Ablauf' : `${project.meter.split(' ')[0]} · ${project.bpm} bpm`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="new-piece">
            <h2>Neues Stück</h2>
            {TEMPLATES.map((template) => (
              <button key={template.id} onClick={() => create(template)}>
                {template.label}
              </button>
            ))}
            <h2>Sichern</h2>
            <p>Alles liegt nur auf diesem Gerät{used !== null && ` (belegt: ${megabytes(used)})`}. Eine Sicherung hebst du am besten woanders auf.</p>
            <button className="import" onClick={backup} disabled={busy || !projects}>
              {busy ? 'Einen Moment …' : `Alles sichern · etwa ${megabytes(size)}`}
            </button>
            <button className="import" onClick={() => picker.current!.click()} disabled={busy}>
              Sicherung öffnen …
            </button>
            <input
              ref={picker}
              type="file"
              accept=".zip,application/zip"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) importFile(file);
              }}
            />
          </div>
        </div>
      )}

      {deleted && (
        <div className="undo" role="status">
          <span>„{deleted.title}“ gelöscht.</span>
          <button
            onClick={async () => {
              const project = deleted;
              setDeleted(null);
              await saveProject(project);
              await reload();
            }}
          >
            Rückgängig
          </button>
        </div>
      )}
    </div>
  );
}
