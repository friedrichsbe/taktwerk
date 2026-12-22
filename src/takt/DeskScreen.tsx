import { useEffect, useState } from 'react';
import { useBack } from '../back';
import { Drawer } from '../Drawer';
import { currentInstrument } from '../heft/practice';
import { useLineup } from '../start/lineup';
import { INSTRUMENTS } from '../studio/InstrumentIcon';
import type { Instrument, Project } from '../studio/model';
import { listProjects } from '../studio/store';
import { ListeningBird } from '../tuner/ListeningBird';
import { changeDesk, readDesk, useDesk } from './desk';
import { ladder, whenPractised, type Piece } from './pieces';
import { clampBpm } from './tempo';

const ORDINALS = ['ersten', 'zweiten', 'dritten', 'vierten', 'fünften', 'sechsten', 'siebten'];
const NAMES = Object.fromEntries(INSTRUMENTS.map((i) => [i.id, i.label])) as Record<Instrument, string>;

interface Form {
  id: string | null;
  name: string;
  instrument: Instrument;
  meter: string;
  now: string;
  goal: string;
}

interface Props {
  /** Was im Takt gerade eingestellt ist, als Vorschlag für ein neues Stück. */
  bpm: number;
  meter: string;
  onPractise: (piece: Piece, bpm: number) => void;
  onClose: () => void;
}

/** Die Übungstempi: eine Treppe aus Papier, und die Amsel sitzt da, wo man zuletzt war. */
export function Desk({ bpm, meter, onPractise, onClose }: Props) {
  const { pieces, current } = useDesk();
  const lineup = useLineup();
  const sorted = [...pieces].sort((a, b) => (b.lastAt ?? 0) - (a.lastAt ?? 0));
  const [shownId, setShownId] = useState(current);
  const [chosen, setChosen] = useState<number | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [studio, setStudio] = useState<Project[]>([]);
  const [undo, setUndo] = useState<{ piece: Piece; current: string } | null>(null);
  useBack(true, onClose, 0);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(timer);
  }, [undo]);

  const piece = pieces.find((p) => p.id === shownId) ?? sorted[0];
  const steps = piece ? ladder(piece) : [];
  const at = piece ? steps.indexOf(piece.now) : -1;
  const target = chosen !== null && steps.includes(chosen) ? chosen : piece?.now;
  const reached = !!piece && piece.now >= piece.goal;

  const show = (id: string) => {
    setShownId(id);
    setChosen(null);
  };

  const add = () => {
    const both = lineup.trompete && lineup.gitarre;
    setForm({ id: null, name: '', instrument: both ? currentInstrument() : lineup.gitarre ? 'gitarre' : 'trompete', meter, now: String(bpm), goal: String(clampBpm(bpm + 24)) });
    listProjects().then((all) => setStudio(all.slice(0, 6)), () => {});
  };

  const save = () => {
    const { id, name, instrument, meter } = form!;
    if (!name.trim()) return;
    const now = clampBpm(Number(form!.now) || bpm);
    const goal = clampBpm(Number(form!.goal) || now);
    const all = readDesk().pieces;
    const saved: Piece = id
      ? { ...all.find((p) => p.id === id)!, name: name.trim(), instrument, now, goal }
      : { id: crypto.randomUUID(), name: name.trim(), instrument, meter, start: now, now, goal, lastAt: null };
    changeDesk({ pieces: id ? all.map((p) => (p.id === id ? saved : p)) : [...all, saved] });
    show(saved.id);
    setForm(null);
  };

  return (
    <div className="desk">
      <div className="desk-page">
        <header>
          <button className="back" aria-label="Zurück zum Takt" onClick={onClose}>
            ‹
          </button>
          <div>
            <h1>{piece ? piece.name : 'Übungstempi'}</h1>
            <p>{!piece ? 'Noch ist das Pult leer.' : reached ? 'Ganz oben angekommen.' : piece.lastAt === null ? 'Hier geht es los.' : `Zuletzt auf der ${ORDINALS[at]} Stufe.`}</p>
          </div>
        </header>

        {piece && (
          <div className="ladder" role="group" aria-label="Tempo wählen">
            {steps.map((step, i) => (
              <button
                key={i}
                className={step === target ? 'chosen' : i <= at ? 'climbed' : undefined}
                aria-pressed={step === target}
                aria-label={`${step} Schläge pro Minute${step === piece.goal ? ', das Ziel' : ''}`}
                style={{ height: `${steps.length === 1 ? 70 : 18 + (52 * i) / (steps.length - 1)}%` }}
                onClick={() => setChosen(step)}
              >
                {step}
              </button>
            ))}
            <span
              className="perch"
              style={{ left: `${((steps.indexOf(target!) + 0.5) / steps.length) * 100}%`, bottom: `${steps.length === 1 ? 70 : 18 + (52 * steps.indexOf(target!)) / (steps.length - 1)}%` }}
            >
              <ListeningBird happy={target! >= piece.goal} />
            </span>
          </div>
        )}

        <div className="desk-sheet">
          {piece && (
            <div className="actions">
              <button className="go" onClick={() => onPractise(piece, target!)}>
                Mit {target} üben
              </button>
              <button className="more" onClick={() => setForm({ ...piece, now: String(piece.now), goal: String(piece.goal) })}>
                Ändern
              </button>
            </div>
          )}
          {!piece && <p>Leg ein Stück darauf und sag, wie schnell es werden soll. Die App merkt sich, wo du aufgehört hast.</p>}

          {sorted.length > 1 && (
            <section>
              <h2>Liegt auch auf dem Pult</h2>
              <ul>
                {sorted
                  .filter((p) => p !== piece)
                  .map((p) => (
                    <li key={p.id}>
                      <button onClick={() => show(p.id)}>
                        <strong>{p.name}</strong>
                        <span>
                          <b>{p.now}</b> von {p.goal}
                        </span>
                        <small>
                          {NAMES[p.instrument]}, {whenPractised(p.lastAt, Date.now())}
                          {p.now >= p.goal && '. Ziel erreicht.'}
                        </small>
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          )}

          <div className="desk-foot">
            <button className="quiet" onClick={add}>
              Neues Stück aufs Pult
            </button>
            {current && (
              <button
                className="quiet"
                onClick={() => {
                  changeDesk({ current: '' });
                  onClose();
                }}
              >
                Ohne Stück üben
              </button>
            )}
          </div>
        </div>
      </div>

      {form && (
        <Drawer title={form.id ? 'Stück ändern' : 'Neues Stück'} onClose={() => setForm(null)}>
          <label className="field">
            <span>Name</span>
            <input value={form.name} maxLength={60} placeholder="Etüde, Tonleiter, Refrain …" onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          {!form.id && studio.length > 0 && (
            <>
              <h3>Oder aus dem Studio</h3>
              <div className="choices">
                {studio.map((p) => (
                  <button key={p.id} onClick={() => setForm({ ...form, name: p.title, meter: p.meter, goal: String(p.bpm), now: String(Math.min(p.bpm, Number(form.now) || p.bpm)) })}>
                    {p.title}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="pair even">
            <label className="field">
              <span>Geht sicher mit</span>
              <input type="number" inputMode="numeric" min={20} max={300} value={form.now} onChange={(e) => setForm({ ...form, now: e.target.value })} />
            </label>
            <label className="field">
              <span>Ziel</span>
              <input type="number" inputMode="numeric" min={20} max={300} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} />
            </label>
          </div>
          {lineup.trompete && lineup.gitarre && (
            <div className="choices" role="group" aria-label="Instrument">
              {INSTRUMENTS.map((i) => (
                <button key={i.id} aria-pressed={form.instrument === i.id} onClick={() => setForm({ ...form, instrument: i.id })}>
                  {i.label}
                </button>
              ))}
            </div>
          )}
          <button className="go" onClick={save} disabled={!form.name.trim()}>
            {form.id ? 'Speichern' : 'Aufs Pult legen'}
          </button>
          {form.id && (
            <div className="choices">
              <button
                onClick={() => {
                  const desk = readDesk();
                  setUndo({ piece: desk.pieces.find((p) => p.id === form.id)!, current: desk.current });
                  changeDesk({ pieces: desk.pieces.filter((p) => p.id !== form.id), current: desk.current === form.id ? '' : desk.current });
                  setForm(null);
                }}
              >
                Vom Pult nehmen
              </button>
            </div>
          )}
        </Drawer>
      )}

      {undo && (
        <div className="undo" role="status">
          <span>„{undo.piece.name}“ ist weg.</span>
          <button
            onClick={() => {
              changeDesk({ pieces: [...readDesk().pieces, undo.piece], current: undo.current });
              show(undo.piece.id);
              setUndo(null);
            }}
          >
            Rückgängig
          </button>
        </div>
      )}
    </div>
  );
}
