import { useState } from 'react';
import { meterById, METERS } from '../takt/meters';
import { clampBpm } from '../takt/tempo';
import { newId, type Project } from './model';
import { newSection, nextLetter, type Section } from './score';

interface Props {
  project: Project;
  hasAudio: boolean;
  change: (next: (p: Project) => Project) => void;
  /** Entfernen mit „Rückgängig“. */
  destroy: (text: string, next: (p: Project) => Project) => void;
}

/** Was in einer Zeile über den Abschnitt steht. */
function summary(section: Section, before: number) {
  const tempo = section.ramp && before !== section.bpm ? `${before < section.bpm ? 'accel.' : 'rit.'} bis ${section.bpm}` : `${section.bpm}`;
  return [`${section.bars} ${section.bars === 1 ? 'Takt' : 'Takte'}`, meterById(section.meter).id, tempo, section.repeat && 'zweimal', section.fermata > 0 && 'Fermate']
    .filter(Boolean)
    .join(' · ');
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="stepper">
      <span>{label}</span>
      <button aria-label={`${label} weniger`} onClick={() => onChange(Math.max(min, value - 1))}>
        −
      </button>
      <strong>{value}</strong>
      <button aria-label={`${label} mehr`} onClick={() => onChange(Math.min(max, value + 1))}>
        +
      </button>
    </div>
  );
}

/** Der Ablauf eines Stücks als Liste von Abschnitten mit Probenbuchstaben. */
export function ScoreEditor({ project, hasAudio, change, destroy }: Props) {
  const sections = project.sections ?? [];
  const [openId, setOpen] = useState<string | null>(null);

  const edit = (id: string, part: Partial<Section>) => change((p) => ({ ...p, sections: p.sections?.map((s) => (s.id === id ? { ...s, ...part } : s)) }));

  const add = () => {
    const last = sections.at(-1);
    const section = newSection(newId(), nextLetter(sections), last?.meter ?? project.meter, last?.bpm ?? project.bpm);
    change((p) => ({ ...p, sections: [...(p.sections ?? []), section] }));
    setOpen(section.id);
  };

  return (
    <>
      <div className="choices">
        <button aria-pressed={project.conductor === true} onClick={() => change((p) => ({ ...p, conductor: p.conductor ? undefined : true }))}>
          Die Amsel dirigiert mit
        </button>
      </div>

      {sections.length === 0 ? (
        <p className="hint">
          Wechselt im Stück der Takt oder das Tempo? Dann lege hier Abschnitte an: A, B, C wie in den Noten. Klick, Lineal und Amsel richten sich
          danach.
        </p>
      ) : (
        <ol className="sections">
          {sections.map((section, index) => (
            <li key={section.id}>
              <button className="section-head" aria-expanded={openId === section.id} onClick={() => setOpen(openId === section.id ? null : section.id)}>
                <b>{section.name}</b>
                <span>{summary(section, sections[index - 1]?.bpm ?? section.bpm)}</span>
              </button>
              {openId === section.id && (
                <div className="section-body">
                  <label className="field">
                    <span>Name</span>
                    <input value={section.name} maxLength={12} onChange={(e) => edit(section.id, { name: e.target.value })} />
                  </label>
                  <Stepper label="Takte" value={section.bars} min={1} max={200} onChange={(bars) => edit(section.id, { bars })} />
                  <div className="pair">
                    <label className="field">
                      <span>Tempo</span>
                      <input
                        key={section.bpm}
                        type="number"
                        inputMode="numeric"
                        defaultValue={section.bpm}
                        onBlur={(e) => edit(section.id, { bpm: clampBpm(Number(e.target.value) || section.bpm) })}
                      />
                    </label>
                    <label className="field">
                      <span>Takt</span>
                      <select value={section.meter} onChange={(e) => edit(section.id, { meter: e.target.value })}>
                        {METERS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.id}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <Stepper label="Fermate (Schläge)" value={section.fermata} min={0} max={8} onChange={(fermata) => edit(section.id, { fermata })} />
                  <div className="choices">
                    {index > 0 && (
                      <button aria-pressed={section.ramp} onClick={() => edit(section.id, { ramp: !section.ramp })}>
                        Tempo gleitend
                      </button>
                    )}
                    <button aria-pressed={section.repeat} onClick={() => edit(section.id, { repeat: !section.repeat })}>
                      Zweimal spielen
                    </button>
                    <button
                      className="danger"
                      onClick={() =>
                        destroy(`Abschnitt ${section.name} entfernt.`, (p) => {
                          const rest = p.sections?.filter((s) => s.id !== section.id);
                          return { ...p, sections: rest?.length ? rest : undefined };
                        })
                      }
                    >
                      Entfernen
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}

      <div className="choices">
        <button onClick={add} disabled={sections.length >= 60}>
          {sections.length === 0 ? 'Ablauf anlegen' : '+ Abschnitt'}
        </button>
      </div>
      {hasAudio && sections.length > 0 && <p className="hint">Schon Aufgenommenes wird nicht mitgedehnt. Änderst du Tempo oder Takt, passt es nicht mehr zusammen.</p>}
    </>
  );
}
