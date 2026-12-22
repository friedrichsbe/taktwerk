import { useEffect, useState } from 'react';
import { Drawer } from '../Drawer';
import { saveFile } from '../share';
import { InstrumentIcon, INSTRUMENTS } from '../studio/InstrumentIcon';
import type { Instrument } from '../studio/model';
import { useLineup } from '../start/lineup';
import { NoteSign } from './NoteSign';
import {
  chooseInstrument,
  currentInstrument,
  dayKey,
  formatDuration,
  monthGrid,
  noteValue,
  readEntries,
  secondsByDay,
  toCsv,
  weekStart,
  weekTotals,
  writeEntries,
  type Entry,
  type Source,
} from './practice';
import { SettingsScreen } from './SettingsScreen';

const SOURCES: Record<Source, string> = { takt: 'mit Takt', tuner: 'am Tuner', studio: 'im Studio', hand: 'nachgetragen' };
const NAMES: Record<Instrument, string> = { trompete: 'Trompete', gitarre: 'Gitarre', andere: 'Anderes' };

type Editing = { id: string | null; date: string; minutes: number; instrument: Instrument; note: string };

export function HeftScreen({ onArrive }: { onArrive: () => void }) {
  const [entries, setEntries] = useState(readEntries);
  const [instrument, setInstrument] = useState(currentInstrument);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [day, setDay] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [undo, setUndo] = useState<Entry | null>(null);
  const [problem, setProblem] = useState('');
  const [settings, setSettings] = useState(false);
  const lineup = useLineup();

  // Läuft der Takt weiter, wächst sein Eintrag, während man hier liest.
  useEffect(() => {
    const timer = setInterval(() => setEntries(readEntries()), 15_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(timer);
  }, [undo]);

  // Immer auf dem gespeicherten Stand ändern: Ein laufender Takt schreibt nebenher mit.
  const store = (change: (entries: Entry[]) => Entry[]) => {
    const next = change(readEntries());
    writeEntries(next);
    setEntries(next);
  };

  const now = Date.now();
  const days = secondsByDay(entries);
  const weeks = weekTotals(entries, now, 6);
  const tallest = Math.max(3600, ...weeks.map((w) => w.trompete + w.gitarre + w.andere));
  const thisWeek = entries.filter((e) => weekStart(e.startedAt) === weekStart(now)).reduce((sum, e) => sum + e.seconds, 0);
  const listed = entries
    .filter((e) => !day || dayKey(e.startedAt) === day)
    .sort((a, b) => b.startedAt - a.startedAt)
    .slice(0, day ? 100 : 20);

  const pick = (next: 'trompete' | 'gitarre') => {
    chooseInstrument(next);
    setInstrument(next);
  };

  const save = () => {
    const form = editing!;
    const seconds = Math.round(Math.min(600, Math.max(1, form.minutes || 1)) * 60);
    const old = entries.find((e) => e.id === form.id);
    // Mittags, damit die Zeitumstellung den Tag nicht verschiebt.
    const startedAt = old && dayKey(old.startedAt) === form.date ? old.startedAt : new Date(`${form.date}T12:00`).getTime();
    if (!Number.isFinite(startedAt)) return;
    const entry: Entry = {
      id: old?.id ?? crypto.randomUUID(),
      startedAt,
      endedAt: startedAt + seconds * 1000,
      seconds,
      instrument: form.instrument,
      source: old?.source ?? 'hand',
      note: form.note.trim() || undefined,
    };
    store((all) => (all.some((e) => e.id === entry.id) ? all.map((e) => (e.id === entry.id ? entry : e)) : [...all, entry]));
    setEditing(null);
  };

  const exportAs = async (kind: 'csv' | 'json') => {
    setProblem('');
    // Das BOM sagt Excel, dass Umlaute in UTF-8 stehen.
    const content = kind === 'csv' ? '﻿' + toCsv(entries) : JSON.stringify(entries, null, 2);
    try {
      await saveFile(`Taktwerk Übungsheft.${kind}`, new TextEncoder().encode(content), kind === 'csv' ? 'text/csv' : 'application/json');
    } catch (e) {
      console.error(e);
      setProblem('Der Export ist fehlgeschlagen.');
    }
  };

  const monthLabel = month.toLocaleString('de', { month: 'long', year: 'numeric' });
  const move = (by: number) => {
    setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
    setDay(null);
  };

  if (settings) {
    return (
      <div className="heft">
        <SettingsScreen
          onArrive={onArrive}
          onClose={() => {
            setEntries(readEntries());
            setInstrument(currentInstrument());
            setSettings(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="heft">
      <div className="pages">
        <header>
          <div>
            <h1>Heft</h1>
            <p>{thisWeek ? `Diese Woche ${formatDuration(thisWeek)}.` : 'Diese Woche noch ein leeres Blatt.'}</p>
          </div>
          <button className="log" onClick={() => setEditing({ id: null, date: dayKey(now), minutes: 15, instrument, note: '' })}>
            Nachtragen
          </button>
          <button className="faders" aria-label="Einstellungen" onClick={() => setSettings(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 3 V21 M12 3 V21 M19 3 V21" />
              <path className="knob" d="M2 14 L8 13.6 L8 18 L2 18 Z M9 6 L15 6.4 L15 10.4 L9 10 Z M16 12 L22 11.6 L22 16 L16 16 Z" />
            </svg>
          </button>
        </header>

        {lineup.trompete && lineup.gitarre && (
          <div className="counting" role="group" aria-label="Takt und Tuner zählen für">
            <span>Gerade übst du</span>
            {(['trompete', 'gitarre'] as const).map((id) => (
              <button key={id} aria-pressed={instrument === id} onClick={() => pick(id)}>
                {NAMES[id]}
              </button>
            ))}
          </div>
        )}

        <section className="calendar">
          <div className="month">
            <button aria-label="Voriger Monat" onClick={() => move(-1)}>
              ‹
            </button>
            <h2>{monthLabel}</h2>
            <button aria-label="Nächster Monat" onClick={() => move(1)} disabled={month.getTime() >= new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1).getTime()}>
              ›
            </button>
          </div>
          <div className="days">
            {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((name) => (
              <span key={name} className="weekday">
                {name}
              </span>
            ))}
            {monthGrid(month.getFullYear(), month.getMonth()).map((n, i) => {
              if (n === null) return <span key={i} />;
              const key = dayKey(new Date(month.getFullYear(), month.getMonth(), n, 12).getTime());
              const seconds = days.get(key) ?? 0;
              const value = noteValue(seconds);
              return (
                <button
                  key={i}
                  className={`day v${value}${key === dayKey(now) ? ' today' : ''}`}
                  aria-pressed={day === key}
                  aria-label={`${n}. ${monthLabel}: ${seconds ? formatDuration(seconds) : 'nichts'}`}
                  onClick={() => setDay(day === key ? null : key)}
                >
                  <small>{n}</small>
                  {value > 0 && <NoteSign value={value as 1 | 2 | 3 | 4} />}
                </button>
              );
            })}
          </div>
          <p className="legend">
            {([1, 2, 3, 4] as const).map((v) => (
              <span key={v}>
                <NoteSign value={v} />
                {['bis 15', 'bis 30', 'bis 60', 'über 60'][v - 1]}
              </span>
            ))}
            <span>Min</span>
          </p>
        </section>

        <section className="weeks">
          <h2>Sechs Wochen</h2>
          <ol>
            {weeks.map((w) => {
              const total = w.trompete + w.gitarre + w.andere;
              const label = new Date(w.start).toLocaleDateString('de', { day: 'numeric', month: 'numeric' });
              return (
                <li key={w.start} aria-label={`Woche ab ${label}: Trompete ${formatDuration(w.trompete) || '0'}, Gitarre ${formatDuration(w.gitarre)}`}>
                  <div className="column">
                    {(['trompete', 'gitarre', 'andere'] as const).map(
                      (id) => w[id] > 0 && <i key={id} className={id} style={{ height: `${(w[id] / tallest) * 100}%` }} />,
                    )}
                  </div>
                  <strong>{total ? Math.round(total / 60) : '–'}</strong>
                  <span>{label}</span>
                </li>
              );
            })}
          </ol>
          <p className="legend">
            <span>
              <b className="trompete" />
              Trompete
            </span>
            <span>
              <b className="gitarre" />
              Gitarre
            </span>
            <span>Minuten je Woche</span>
          </p>
        </section>

        <section className="entries">
          <h2>{day ? new Date(`${day}T12:00`).toLocaleDateString('de', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Zuletzt'}</h2>
          {listed.length === 0 && <p>{day ? 'An dem Tag steht nichts im Heft.' : 'Takt, Tuner und Studio schreiben hier von selbst mit.'}</p>}
          <ul>
            {listed.map((e) => (
              <li key={e.id}>
                <button onClick={() => setEditing({ id: e.id, date: dayKey(e.startedAt), minutes: Math.round(e.seconds / 60), instrument: e.instrument, note: e.note ?? '' })}>
                  <InstrumentIcon instrument={e.instrument} />
                  <span>
                    <strong>{formatDuration(e.seconds)}</strong>
                    {!day && ` · ${new Date(e.startedAt).toLocaleDateString('de', { day: 'numeric', month: 'numeric' })}`} · {SOURCES[e.source]}
                    {e.note && <em>{e.note}</em>}
                    {e.source !== 'hand' && e.seconds > 90 * 60 && <em className="doubt">So lange? Antippen, wenn der Takt nur weitergelaufen ist.</em>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {entries.length > 0 && (
            <div className="row">
              <button className="quiet" onClick={() => exportAs('csv')}>
                Als Tabelle (CSV)
              </button>
              <button className="quiet" onClick={() => exportAs('json')}>
                Als JSON
              </button>
            </div>
          )}
          {problem && <p role="alert">{problem}</p>}
          <p className="about">
            Taktwerk speichert alles nur auf diesem Gerät. <a href="lizenzen.txt">Lizenzen</a>
          </p>
        </section>
      </div>

      {editing && (
        <Drawer title={editing.id ? 'Eintrag' : 'Nachtragen'} onClose={() => setEditing(null)}>
          <div className="pair">
            <label className="field">
              <span>Minuten</span>
              <input type="number" inputMode="numeric" min={1} max={600} value={editing.minutes || ''} onChange={(e) => setEditing({ ...editing, minutes: Number(e.target.value) })} />
            </label>
            <label className="field">
              <span>Tag</span>
              <input type="date" max={dayKey(now)} value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value })} />
            </label>
          </div>
          <div className="choices" role="group" aria-label="Instrument">
            {INSTRUMENTS.map((i) => (
              <button key={i.id} aria-pressed={editing.instrument === i.id} onClick={() => setEditing({ ...editing, instrument: i.id })}>
                {i.label}
              </button>
            ))}
          </div>
          <label className="field">
            <span>Was hast du gespielt?</span>
            <input value={editing.note} maxLength={120} placeholder="Akkorde, Lippenbindungen …" onChange={(e) => setEditing({ ...editing, note: e.target.value })} />
          </label>
          <div className="choices">
            <button aria-pressed="true" onClick={save}>
              Ins Heft schreiben
            </button>
            {editing.id && (
              <button
                className="danger"
                onClick={() => {
                  setUndo(entries.find((e) => e.id === editing.id) ?? null);
                  store((all) => all.filter((e) => e.id !== editing.id));
                  setEditing(null);
                }}
              >
                Löschen
              </button>
            )}
          </div>
        </Drawer>
      )}

      {undo && (
        <div className="undo" role="status">
          <span>Eintrag gelöscht.</span>
          <button
            onClick={() => {
              store((all) => [...all, undo]);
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
