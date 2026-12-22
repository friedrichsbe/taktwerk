import { useEffect, useRef, useState } from 'react';
import { archiveProblem, audioBytes, backUp, megabytes, readArchive, tidy } from './archive';
import { Orchestra, Perch } from './Bird';
import { activeTake, duration, newProject, TEMPLATES, type Project } from './model';
import { moodOf } from './orchestra';
import { ProjectScreen } from './ProjectScreen';
import { keepStorage, listProjects, removeProject, saveProject } from './store';
import { formatTime } from './score';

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
  const size = audioBytes(projects ?? []);

  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => setUsed(e.usage ?? null), () => {});
  }, [projects]);

  useEffect(() => {
    tidy()
      .then((title) => title && setNotice(`Die unterbrochene Aufnahme in „${title}“ ist gerettet.`))
      .then(reload)
      .catch((e) => {
        console.error(e);
        setError('Der Speicher des Geräts lässt sich nicht öffnen. Im privaten Modus geht das Studio nicht.');
        setProjects([]);
      });
    // Aus einer Sicherung kam etwas dazu, vielleicht über die Einstellungen.
    window.addEventListener('taktwerk:archive', reload);
    return () => window.removeEventListener('taktwerk:archive', reload);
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
    setNotice('');
    setBusy(true);
    try {
      const { project, text } = await readArchive(file);
      if (project) setOpenId(project.id);
      else setNotice(text);
    } catch (e) {
      setError(archiveProblem(e));
    }
    setBusy(false);
  };

  const backup = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await backUp();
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

  /** Wer im Bild sitzt, solange es noch kein Stück gibt. */
  const [strangers] = useState(() => TEMPLATES[0].tracks());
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
            <p>{projects?.length ? `Zuletzt geprobt: ${projects[0].title}` : 'Spiel mit dir selbst im Orchester.'}</p>
          </header>
          {projects && <Orchestra tracks={projects[0]?.tracks ?? strangers} />}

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
                    <span className="length">{takes ? formatTime(duration(project)) : 'tacet'}</span>
                    <span className="about">
                      <span className="flock">
                        {project.tracks.map((t, i) => (
                          <Perch key={t.id} instrument={t.instrument} mood={moodOf(t, project.tracks)} index={i} />
                        ))}
                      </span>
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
