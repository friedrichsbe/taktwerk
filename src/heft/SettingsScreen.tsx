import { useEffect, useRef, useState } from 'react';
import { useOutput } from '../audio/output';
import { useBack } from '../back';
import { Drawer } from '../Drawer';
import { changeLineup, useLineup } from '../start/lineup';
import { archiveProblem, audioBytes, backUp, megabytes, readArchive } from '../studio/archive';
import { DelayPanel, measureDelay, useDelays, type Way } from '../studio/Delay';
import { StudioEngine } from '../studio/engine';
import { listProjects } from '../studio/store';
import { ListeningBird } from '../tuner/ListeningBird';
import { MAX_A4, MIN_A4, REFERENCES } from '../tuner/notes';
import { changeTuner, readTuner } from '../tuner/preferences';

type Panel = 'lineup' | 'pitch' | Way | null;

/** Alles, was für die ganze App gilt, aufgeschrieben wie ein Konzertprogramm. */
export function SettingsScreen({ onClose, onArrive }: { onClose: () => void; onArrive: () => void }) {
  const lineup = useLineup();
  const delays = useDelays();
  const output = useOutput();
  const [tuner, setTuner] = useState(readTuner);
  const [panel, setPanel] = useState<Panel>(null);
  const [size, setSize] = useState<number | null>(null);
  const [busy, setBusy] = useState<'save' | 'open' | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const [message, setMessage] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const engine = useRef<StudioEngine | null>(null);
  useBack(true, onClose, 0);
  useEffect(() => () => void engine.current?.close(), []);

  useEffect(() => {
    listProjects().then((all) => setSize(audioBytes(all)), () => {});
  }, [busy]);

  const tune = (part: Partial<typeof tuner>) => {
    changeTuner(part);
    setTuner(readTuner());
  };
  const open = (next: Panel) => {
    setMessage('');
    setPanel(next);
  };
  const work = async (kind: 'save' | 'open', job: () => Promise<string>) => {
    setMessage('');
    setBusy(kind);
    setMessage(await job());
    setBusy(null);
  };

  const names = [lineup.trompete && 'Trompete', lineup.gitarre && 'Gitarre'].filter(Boolean).join(', ');
  const delay = (way: Way) => (delays[way] === null ? 'geschätzt' : `${Math.round(delays[way]!)} ms`);
  // Gemessen wird, was gerade angeschlossen ist.
  const wrongWay = panel === 'bluetoothMs' ? output === 'kabel' || output === 'lautsprecher' : output === 'bluetooth';

  return (
    <div className="settings">
      <div className="settings-page">
        <header>
          <button className="back" aria-label="Zurück zum Heft" onClick={onClose}>
            ‹
          </button>
          <h1>Einstellungen</h1>
          <ListeningBird happy={false} />
        </header>
        <div className="settings-sheet">
          {message && !panel && (
            <p className="note-strip" role="status">
              {message}
            </p>
          )}
          <section>
            <h2>Besetzung</h2>
            <button onClick={() => open('lineup')}>
              <span>Instrumente</span>
              <strong>{names}</strong>
            </button>
            <button onClick={() => tune({ notation: tuner.notation === 'de' ? 'int' : 'de' })}>
              <span>
                Notennamen
                <small>Antippen wechselt</small>
              </span>
              <strong>{tuner.notation === 'de' ? 'B und H' : 'B♭ und B'}</strong>
            </button>
            <button onClick={() => open('pitch')}>
              <span>Stimmton a′</span>
              <strong>{tuner.a4} Hz</strong>
            </button>
          </section>
          <section>
            <h2>Aufnahme</h2>
            <button onClick={() => open('latencyMs')}>
              <span>Verzögerung mit Kabel</span>
              <strong>{delay('latencyMs')}</strong>
            </button>
            <button onClick={() => open('bluetoothMs')}>
              <span>Verzögerung mit Bluetooth</span>
              <strong>{delay('bluetoothMs')}</strong>
            </button>
          </section>
          <section>
            <h2>Archiv</h2>
            <button
              disabled={busy !== null}
              onClick={() =>
                work('save', () =>
                  backUp().then(
                    () => 'Die Sicherung ist gepackt. Heb sie am besten woanders auf.',
                    (e) => (console.error(e), 'Die Sicherung ist fehlgeschlagen.'),
                  ),
                )
              }
            >
              <span>
                Alles sichern
                <small>Stücke, Heft und Pult in einer Datei</small>
              </span>
              <strong>{busy === 'save' ? 'packt …' : size === null ? 'packen' : megabytes(size)}</strong>
            </button>
            <button disabled={busy !== null} onClick={() => picker.current!.click()}>
              <span>
                Sicherung einlesen
                <small>Was schon da ist, bleibt</small>
              </span>
              <strong>{busy === 'open' ? 'liest …' : 'öffnen'}</strong>
            </button>
            <input
              ref={picker}
              type="file"
              accept=".zip,application/zip"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) work('open', () => readArchive(file).then(({ text }) => text, archiveProblem));
              }}
            />
          </section>
          <button className="link" onClick={onArrive}>
            Einrichtung noch einmal zeigen
          </button>
        </div>
      </div>

      {panel === 'lineup' && (
        <Drawer title="Instrumente" onClose={() => setPanel(null)}>
          <div className="choices" role="group" aria-label="Was du spielst">
            <button aria-pressed={lineup.trompete} onClick={() => changeLineup({ trompete: !lineup.trompete || !lineup.gitarre, gitarre: lineup.gitarre })}>
              Trompete
            </button>
            <button aria-pressed={lineup.gitarre} onClick={() => changeLineup({ trompete: lineup.trompete, gitarre: !lineup.gitarre || !lineup.trompete })}>
              Gitarre
            </button>
          </div>
          <p className="hint">Mit nur einem Instrument fragt die App nicht mehr, wofür die Übezeit zählt.</p>
        </Drawer>
      )}
      {panel === 'pitch' && (
        <Drawer title="Stimmton a′" onClose={() => setPanel(null)}>
          <div className="choices" role="group" aria-label="Übliche Stimmtöne">
            {REFERENCES.map((hz) => (
              <button key={hz} aria-pressed={tuner.a4 === hz} onClick={() => tune({ a4: hz })}>
                {hz}
              </button>
            ))}
          </div>
          <div className="stepper">
            <span>Genau</span>
            <button aria-label="Tiefer" onClick={() => tune({ a4: Math.max(MIN_A4, tuner.a4 - 1) })}>
              −
            </button>
            <strong>{tuner.a4}</strong>
            <button aria-label="Höher" onClick={() => tune({ a4: Math.min(MAX_A4, tuner.a4 + 1) })}>
              +
            </button>
          </div>
        </Drawer>
      )}
      {(panel === 'latencyMs' || panel === 'bluetoothMs') && (
        <Drawer title={panel === 'latencyMs' ? 'Verzögerung mit Kabel' : 'Verzögerung mit Bluetooth'} onClose={() => setPanel(null)}>
          <DelayPanel
            way={panel}
            measuring={measuring}
            disabled={measuring || wrongWay}
            onMeasure={async () => {
              setMessage('');
              setMeasuring(true);
              engine.current ??= new StudioEngine();
              setMessage((await measureDelay(engine.current, panel)).text);
              setMeasuring(false);
            }}
          />
          {wrongWay && <p className="hint">{panel === 'bluetoothMs' ? 'Verbinde zum Messen erst einen Bluetooth-Kopfhörer.' : 'Gerade läuft der Ton über Bluetooth. Trenne ihn zum Messen.'}</p>}
          {message && (
            <p className="hint" role="status">
              {message}
            </p>
          )}
        </Drawer>
      )}
    </div>
  );
}
