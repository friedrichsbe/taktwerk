import { useEffect, useRef, useState } from 'react';
import { unpackProject } from './bundle';
import { InstrumentIcon } from './InstrumentIcon';
import { activeTake, duration, newProject, TEMPLATES, type Project } from './model';
import { ProjectScreen } from './ProjectScreen';
import { collectGarbage, keepStorage, listProjects, removeProject, saveAudio, saveProject } from './store';
import { formatTime } from './transport';

// Nur einmal je App-Start: Danach darf nichts mehr gelöscht werden, was „Rückgängig“ noch braucht.
let cleaned: Promise<void> | null = null;

export function StudioScreen({ active }: { active: boolean }) {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [deleted, setDeleted] = useState<Project | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const reload = () => listProjects().then(setProjects);

  useEffect(() => {
    cleaned ??= collectGarbage().catch((e) => console.warn('Aufräumen fehlgeschlagen', e));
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

  const importFile = async (file: File) => {
    setError('');
    try {
      const { project, audio } = unpackProject(new Uint8Array(await file.arrayBuffer()));
      await cleaned; // sonst könnte das Aufräumen den neuen Ton gleich wieder mitnehmen
      for (const [id, data] of audio) await saveAudio(id, data);
      await add(project);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error && !(e instanceof SyntaxError) ? e.message : 'Die Datei ließ sich nicht lesen.');
    }
  };

  const remove = async (project: Project) => {
    setOpenId(null);
    await removeProject(project.id);
    setDeleted(project);
    await reload();
  };

  const open = projects?.find((p) => p.id === openId);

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
                      {project.meter.split(' ')[0]} · {project.bpm} bpm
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
            <button className="import" onClick={() => picker.current!.click()}>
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
