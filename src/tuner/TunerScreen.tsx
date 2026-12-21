import { useCallback, useEffect, useRef, useState } from 'react';
import { Drawer } from '../Drawer';
import { chooseInstrument, Sitting } from '../heft/practice';
import { microphoneProblem } from '../audio/mic';
import { loadSettings, saveSettings } from '../settings';
import { startDrone } from './drone';
import { listen, type Reading } from './listener';
import { ListeningBird } from './ListeningBird';
import {
  MAX_A4,
  MIN_A4,
  midiToHz,
  nearestNote,
  nearestString,
  noteName,
  octave,
  PROFILES,
  REFERENCES,
  TUNINGS,
  type Notation,
  type ProfileId,
} from './notes';
import { Staff } from './Staff';
import { Tendencies } from './Tendencies';
import { Collector, record, type Stats } from './tendency';

const IN_TUNE = 3;
const HISTORY = 110; // etwa fünf Sekunden

const DEFAULTS = { profile: 'trompete' as ProfileId, a4: 442, notation: 'de' as Notation, tuning: 'standard', micAllowed: false, collect: false };

const decimal = (value: number) => value.toFixed(1).replace('.', ',');

export function TunerScreen() {
  const [settings, setSettings] = useState(() => loadSettings('tuner', DEFAULTS));
  const [wanted, setWanted] = useState(settings.micAllowed);
  const [problem, setProblem] = useState('');
  const [reading, setReading] = useState<Reading>({ hz: null, peak: 0 });
  const [locked, setLocked] = useState<number | null>(null);
  const [droning, setDroning] = useState<number | null>(null);
  const [visible, setVisible] = useState(document.visibilityState === 'visible');
  const [showReference, setShowReference] = useState(false);
  const [showTendencies, setShowTendencies] = useState(false);
  // Je Instrumentenprofil eigene Tendenzen.
  const [profiles, setProfiles] = useState(() => loadSettings('intonation', { profiles: {} as Record<string, Stats> }).profiles);
  const collector = useRef(new Collector());
  const history = useRef<(number | null)[]>([]);
  const lastMidi = useRef<number | null>(null);
  const drone = useRef<ReturnType<typeof startDrone> | null>(null);

  const { a4, notation } = settings;
  const profile = PROFILES.find((p) => p.id === settings.profile) ?? PROFILES[0];
  const tuning = TUNINGS.find((t) => t.id === settings.tuning) ?? TUNINGS[0];
  const guitar = profile.id === 'gitarre';
  const change = (part: Partial<typeof DEFAULTS>) => setSettings((s) => ({ ...s, ...part }));

  useEffect(() => saveSettings('tuner', settings), [settings]);

  // Übezeit: zählt, solange Töne kommen. Pausen bis zu einer Minute gehören dazu.
  const sitting = useRef<Sitting | null>(null);
  useEffect(() => {
    sitting.current = new Sitting(guitar ? 'gitarre' : 'trompete', 'tuner', 60_000);
    return () => sitting.current?.flush();
  }, [guitar]);
  useEffect(() => {
    if (reading.hz !== null) sitting.current?.ping();
  }, [reading]);

  useEffect(() => {
    const update = () => setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  // Zuhören nur, solange der Tuner zu sehen ist: Danach ist das Mikrofon wieder aus.
  useEffect(() => {
    if (!wanted || !visible) return;
    let stop: (() => void) | null = null;
    let done = false;
    listen(setReading).then(
      (stopListening) => {
        if (done) return stopListening();
        stop = stopListening;
        setProblem('');
        change({ micAllowed: true });
      },
      (error) => {
        if (done) return;
        console.warn(error);
        setProblem(microphoneProblem(error));
        setWanted(false);
        change({ micAllowed: false });
      },
    );
    return () => {
      done = true;
      stop?.();
      setReading({ hz: null, peak: 0 });
    };
  }, [wanted, visible]);

  const stopDrone = useCallback(() => {
    drone.current?.stop();
    drone.current = null;
    setDroning(null);
  }, []);
  useEffect(() => stopDrone, [stopDrone]);
  useEffect(() => {
    if (!visible) stopDrone();
  }, [visible, stopDrone]);

  // Was klingt, auf den Zielton bezogen.
  const target =
    reading.hz === null
      ? null
      : guitar
        ? nearestString(reading.hz, a4, tuning.strings, locked)
        : nearestNote(reading.hz, a4);
  if (target) lastMidi.current = target.midi;
  const stringIndex = guitar ? (locked ?? (target && 'index' in target ? (target.index as number) : null)) : null;
  const shownMidi = target?.midi ?? (guitar && locked !== null ? tuning.strings[locked] : null);
  const inTune = target !== null && Math.abs(target.cents) <= IN_TUNE;

  useEffect(() => {
    history.current.push(target ? Math.max(-50, Math.min(50, target.cents)) : null);
    if (history.current.length > HISTORY) history.current.shift();
  }, [reading]);

  // Gehaltene Töne mitschreiben, wenn gewünscht. Bei der Gitarre wäre es nur das Stimmen der Saiten.
  // Nicht während die App selbst einen Ton vorspielt, sonst hört sie sich selbst zu.
  useEffect(() => {
    if (!settings.collect || guitar || droning !== null) return;
    if (collector.current.add(target?.midi ?? null, target?.cents ?? 0)) {
      setProfiles((all) => ({ ...all, [profile.id]: record(all[profile.id] ?? {}, target!.midi, target!.cents) }));
    }
  }, [reading]);
  // Nicht bei jeder Messung schreiben.
  const unsaved = useRef(profiles);
  unsaved.current = profiles;
  useEffect(() => {
    const timer = setInterval(() => saveSettings('intonation', { profiles: unsaved.current }), 3000);
    return () => {
      clearInterval(timer);
      saveSettings('intonation', { profiles: unsaved.current });
    };
  }, []);

  const toggleDrone = () => {
    if (droning !== null) return stopDrone();
    const midi = (guitar && locked !== null ? tuning.strings[locked] : lastMidi.current) ?? 69;
    drone.current = startDrone(midiToHz(midi, a4));
    setDroning(midi);
  };

  const pickString = (index: number) => {
    const next = locked === index ? null : index;
    setLocked(next);
    if (drone.current && next !== null) {
      drone.current.set(midiToHz(tuning.strings[next], a4));
      setDroning(tuning.strings[next]);
    }
  };

  useEffect(() => {
    if (droning !== null) drone.current?.set(midiToHz(droning, a4));
  }, [a4]);

  const remark =
    problem ||
    (!wanted
      ? 'Die Amsel spitzt die Ohren, wenn du magst.'
      : reading.peak > 0.98
        ? 'Zu laut: Stell das Handy etwas weiter weg.'
        : 'Sie lauscht.');

  // Gitarre wird eine Oktave höher notiert, als sie klingt.
  const written = shownMidi === null ? null : guitar ? shownMidi + 12 : shownMidi + profile.shift;
  const displayMidi = shownMidi === null ? null : guitar ? shownMidi : shownMidi + profile.shift;
  const cents = target ? Math.round(target.cents) : null;
  const needle = target ? 50 + Math.max(-50, Math.min(50, target.cents)) : 50;

  return (
    <div className="tuner-page">
      <div className="tuner">
        <header>
          <div>
            <h1>Tuner</h1>
            <p aria-live="polite">{remark}</p>
          </div>
          <button className="fork" onClick={() => setShowReference((v) => !v)} aria-expanded={showReference} aria-label={`Stimmton a ${a4} Hertz ändern`}>
            <span>a′</span>
            <strong>{a4}</strong>
          </button>
        </header>

        {showReference && (
          <div className="reference">
            <button aria-label="Stimmton tiefer" onClick={() => change({ a4: Math.max(MIN_A4, a4 - 1) })}>
              −
            </button>
            {REFERENCES.map((hz) => (
              <button key={hz} aria-pressed={a4 === hz} onClick={() => change({ a4: hz })}>
                {hz}
              </button>
            ))}
            <button aria-label="Stimmton höher" onClick={() => change({ a4: Math.min(MAX_A4, a4 + 1) })}>
              +
            </button>
          </div>
        )}

        <div className="chips" role="group" aria-label="Instrument">
          {PROFILES.map((p) => (
            <button
              key={p.id}
              aria-pressed={p.id === profile.id}
              onClick={() => {
                change({ profile: p.id });
                chooseInstrument(p.id === 'gitarre' ? 'gitarre' : 'trompete');
                setLocked(null);
                stopDrone();
                history.current = [];
                lastMidi.current = null;
              }}
            >
              <strong>{p.label}</strong>
              <span>{p.hint}</span>
            </button>
          ))}
        </div>

        <div className="readout">
          <div className="heard">
            <div className="big-note">
              {displayMidi === null ? '–' : noteName(displayMidi, notation)}
              {displayMidi !== null && <sub>{octave(displayMidi)}</sub>}
            </div>
            <p>
              {reading.hz === null || !target
                ? 'Spiel einen Ton.'
                : `${profile.shift !== 0 ? `klingt ${noteName(target.midi, notation)}${octave(target.midi)} · ` : ''}${decimal(reading.hz)} Hz`}
            </p>
          </div>
          <div className="slip">
            <ListeningBird happy={inTune} />
            <Staff written={written} octaveBelow={guitar} />
          </div>
        </div>

        <div className="sheet">
          {!wanted ? (
            <button
              className="go"
              onClick={() => {
                setProblem('');
                setWanted(true);
              }}
            >
              Mikrofon einschalten
            </button>
          ) : (
            <>
              <div className={inTune ? 'scale locked' : 'scale'} role="meter" aria-valuemin={-50} aria-valuemax={50} aria-valuenow={cents ?? 0} aria-label="Abweichung in Cent">
                <div className="ticks">
                  {Array.from({ length: 21 }, (_, i) => (
                    <i key={i} style={{ left: `${i * 5}%` }} className={i % 5 === 0 ? 'long' : undefined} />
                  ))}
                </div>
                <div className="bracket" />
                {target && <div className="needle" style={{ left: `${needle}%` }} />}
              </div>
              <div className="verdict">
                <span className={target && !inTune && target.cents < 0 ? 'on' : undefined}>‹ zu tief</span>
                <strong className={inTune ? 'good' : undefined}>
                  {cents === null ? '·' : inTune ? 'sitzt' : `${cents > 0 ? '+' : '−'}${Math.abs(cents)} ct`}
                </strong>
                <span className={target && !inTune && target.cents > 0 ? 'on' : undefined}>zu hoch ›</span>
              </div>
              <svg className="trace" viewBox={`0 -50 ${HISTORY - 1} 100`} preserveAspectRatio="none" aria-label="Verlauf der letzten fünf Sekunden" role="img">
                <rect x="0" y={-IN_TUNE} width={HISTORY - 1} height={IN_TUNE * 2} />
                <path
                  d={history.current
                    .map((value, i, all) =>
                      value === null ? '' : `${i === 0 || all[i - 1] === null ? 'M' : 'L'}${i + HISTORY - all.length} ${-value}`,
                    )
                    .join('')}
                />
              </svg>
            </>
          )}

          {guitar && (
            <>
              <div className="strings" role="group" aria-label="Saiten: antippen hält eine Saite fest">
                {tuning.strings.map((midi, i) => (
                  <button key={i} aria-pressed={locked === i} className={stringIndex === i ? 'heard-string' : undefined} onClick={() => pickString(i)}>
                    {noteName(midi, notation)}
                    <small>{octave(midi)}</small>
                  </button>
                ))}
              </div>
              <label className="select">
                Stimmung
                <select
                  value={tuning.id}
                  onChange={(e) => {
                    change({ tuning: e.target.value });
                    setLocked(null);
                    stopDrone();
                  }}
                >
                  {TUNINGS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          <div className="row">
            <button className="quiet" aria-pressed={droning !== null} onClick={toggleDrone}>
              {droning !== null ? 'Ton aus' : 'Ton vorspielen'}
            </button>
            {!guitar && (
              <button className="quiet" onClick={() => setShowTendencies(true)}>
                Tendenzen
              </button>
            )}
            <button className="quiet" onClick={() => change({ notation: notation === 'de' ? 'int' : 'de' })} aria-label="Notennamen umschalten">
              {notation === 'de' ? 'H · B' : 'B · B♭'}
            </button>
          </div>
        </div>
      </div>

      {showTendencies && !guitar && (
        <Drawer title={`Tendenzen · ${profile.label}`} onClose={() => setShowTendencies(false)}>
          <Tendencies
            stats={profiles[profile.id] ?? {}}
            shift={profile.shift}
            notation={notation}
            on={settings.collect}
            onToggle={() => change({ collect: !settings.collect })}
            onForget={() => {
              const next = { ...profiles, [profile.id]: {} };
              setProfiles(next);
              saveSettings('intonation', { profiles: next });
            }}
          />
        </Drawer>
      )}
    </div>
  );
}
