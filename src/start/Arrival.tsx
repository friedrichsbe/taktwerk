import { useEffect, useRef, useState, type ReactNode } from 'react';
import { microphoneProblem } from '../audio/mic';
import { useBack } from '../back';
import { measureDelay } from '../studio/Delay';
import { StudioEngine } from '../studio/engine';
import { InstrumentIcon } from '../studio/InstrumentIcon';
import { Body, Edge, Leaf, Legs, SUN } from '../takt/Amsel';
import { wingFor, type Point } from '../takt/pose';
import { listen } from '../tuner/listener';
import { nearestNote, noteName, REFERENCES } from '../tuner/notes';
import { changeTuner, readTuner } from '../tuner/preferences';
import { Staff } from '../tuner/Staff';
import { useOutput } from '../audio/output';
import { changeLineup, useLineup } from './lineup';

const DONE = 'angekommen';
/** Nur beim allerersten Start. Wer schon Einstellungen hat, kennt die App. */
export const isNew = () => !localStorage.getItem(DONE) && !localStorage.getItem('takt');

function Scene({ label, sun, baton, tilt, beak, happy, height = 350, children, front }: { label: string; sun?: boolean; baton?: Point; tilt?: number; beak?: number; happy?: boolean; height?: number; children?: ReactNode; front?: ReactNode }) {
  // Ohne Stab liegt der Flügel an.
  const wing = wingFor(baton ?? [214, 290]);
  return (
    <svg className={happy ? 'stage idle happy' : 'stage idle'} viewBox={`0 ${400 - height} 390 ${height}`} preserveAspectRatio="xMidYMax meet" role="img" aria-label={label}>
      {sun && <path d={SUN} fill="#f5b81f" />}
      <path d="M-600 384 C-300 350 -120 388 -10 372 C60 352 112 366 190 356 C272 346 330 362 402 346 C520 326 700 372 990 352 L990 900 L-600 900 Z" fill="#1f3488" />
      <Leaf />
      <Edge tilt={tilt} beak={beak} wing={wing.wing} />
      <Legs />
      <Body tilt={tilt} beak={beak}>
        {children}
      </Body>
      <path d={wing.wing} fill="#16141a" stroke="#4257c4" strokeWidth="3" strokeLinejoin="round" />
      {baton && (
        <>
          <path d={wing.arm} fill="none" stroke="#4257c4" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
          <path d={`M${wing.hand[0]} ${wing.hand[1]} L${baton[0]} ${baton[1]}`} stroke="#f8f6ef" strokeWidth="5" strokeLinecap="round" fill="none" />
          <circle cx={wing.hand[0]} cy={wing.hand[1]} r="7" fill="#f8f6ef" />
          <circle cx={baton[0]} cy={baton[1]} r="7" fill="#ee6a4d" />
        </>
      )}
      {front}
    </svg>
  );
}

/** Die drei Schritte beim ersten Start. Jeder lässt sich auslassen, nichts davon ist Pflicht. */
export function Arrival({ again, onDone }: { again: boolean; onDone: () => void }) {
  const stored = useLineup();
  const [step, setStep] = useState(1);
  const [lineup, setLineup] = useState(again ? stored : { trompete: true, gitarre: false });
  const [tuner, setTuner] = useState(readTuner);
  const [listening, setListening] = useState(false);
  const [hz, setHz] = useState<number | null>(null);
  const [problem, setProblem] = useState('');
  const [measuring, setMeasuring] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const engine = useRef<StudioEngine | null>(null);
  const output = useOutput();

  const finish = () => {
    try {
      localStorage.setItem(DONE, '1');
    } catch {
      // Privater Modus: Dann kommt die Begrüßung eben noch einmal.
    }
    onDone();
  };
  useBack(again, onDone, 0);
  useBack(step >= 2, () => setStep(1), 0);
  useBack(step >= 3, () => setStep(2), 0);
  useEffect(() => () => void engine.current?.close(), []);

  // Zuhören nur in diesem Schritt und nur, solange die App zu sehen ist.
  useEffect(() => {
    if (!listening || step !== 2) return;
    let done = false;
    let stop: (() => void) | null = null;
    const quiet = () => document.visibilityState === 'hidden' && setListening(false);
    document.addEventListener('visibilitychange', quiet);
    listen((reading) => reading.hz !== null && setHz(reading.hz)).then(
      (end) => {
        if (done) return end();
        stop = end;
        changeTuner({ micAllowed: true });
      },
      (e) => {
        if (done) return;
        console.warn(e);
        setProblem(microphoneProblem(e));
        setListening(false);
      },
    );
    return () => {
      done = true;
      stop?.();
      document.removeEventListener('visibilitychange', quiet);
    };
  }, [listening, step]);

  const tune = (part: Partial<typeof tuner>) => {
    changeTuner(part);
    setTuner(readTuner());
  };
  const heard = hz === null ? null : nearestNote(hz, tuner.a4).midi;
  const written = heard === null ? '' : noteName(heard + 2, tuner.notation);

  const measure = async () => {
    setResult(null);
    setMeasuring(true);
    engine.current ??= new StudioEngine();
    setResult(await measureDelay(engine.current, output === 'bluetooth' ? 'bluetoothMs' : 'latencyMs'));
    setMeasuring(false);
  };

  return (
    <div className="arrive" key={step}>
      <header>
        <div className="arrive-steps" role="img" aria-label={`Schritt ${step} von 3`}>
          {[1, 2, 3].map((n) => (
            <span key={n} className={n === step ? 'on' : undefined}>
              {n}
            </span>
          ))}
        </div>
        <h1>
          {step === 1 ? (
            <>
              Guten Tag.
              <br />
              Was spielst du?
            </>
          ) : step === 2 ? (
            'Spiel mir einen Ton.'
          ) : (
            'Setz Kopfhörer auf.'
          )}
        </h1>
        <p>
          {step === 1
            ? 'Beides geht auch.'
            : step === 2
              ? 'Dafür braucht die App dein Mikrofon. Der Ton bleibt auf dem Handy.'
              : 'Jedes Handy hört ein wenig verspätet. Einmal messen, dann sitzen deine Stimmen genau übereinander.'}
        </p>
      </header>

      <div className="arrive-scene">
        {step === 1 && <Scene label="Die Amsel begrüßt dich mit erhobenem Taktstock" sun baton={[352, 112]} tilt={-8} beak={14} />}
        {step === 2 && (
          <>
            <Scene label="Die Amsel hört zu" happy={heard !== null} tilt={6} />
            <Staff written={heard === null ? null : lineup.trompete ? heard : heard + 12} octaveBelow={!lineup.trompete} />
          </>
        )}
        {step === 3 && (
          <Scene
            label="Die Amsel trägt Kopfhörer"
            tilt={-4}
            height={344}
            front={<path className={measuring ? 'waves sounding' : 'waves'} d="M296 150 q14 18 0 38 M314 138 q24 30 0 62 M332 126 q34 42 0 86" stroke="#f8f6ef" strokeWidth="4" strokeLinecap="round" fill="none" />}
          >
            <path d="M160 132 C158 84 216 76 226 118" stroke="#f8f6ef" strokeWidth="8" fill="none" strokeLinecap="round" />
            <path d="M148 126 C160 120 176 124 178 138 C180 154 172 164 160 163 C148 162 142 136 148 126 Z" fill="#ee6a4d" />
          </Scene>
        )}
      </div>

      <div className="sheet">
        {step === 1 && (
          <>
            <div className="lineup">
              <button aria-pressed={lineup.trompete} onClick={() => setLineup((l) => ({ ...l, trompete: !l.trompete || !l.gitarre }))}>
                <InstrumentIcon instrument="trompete" />
                <strong>Trompete</strong>
                <span>in B</span>
              </button>
              <button aria-pressed={lineup.gitarre} onClick={() => setLineup((l) => ({ ...l, gitarre: !l.gitarre || !l.trompete }))}>
                <InstrumentIcon instrument="gitarre" />
                <strong>Gitarre</strong>
                <span>sechs Saiten</span>
              </button>
            </div>
            <button
              className="go"
              onClick={() => {
                changeLineup(lineup);
                setTuner(readTuner());
                setStep(2);
              }}
            >
              Weiter
            </button>
            <button className="link" onClick={finish}>
              {again ? 'Zurück zur App' : 'Ohne Einrichtung loslegen'}
            </button>
          </>
        )}

        {step === 2 && (
          <>
            {listening || heard !== null ? (
              <p className="arrive-heard" aria-live="polite">
                <strong>{heard === null ? '…' : noteName(heard, tuner.notation)}</strong>
                <span>{heard === null ? 'Ich höre zu.' : !lineup.trompete ? 'klingt.' : lineup.gitarre ? `klingt. Auf der Trompete ein ${written}.` : `klingt. Du greifst ein ${written}.`}</span>
              </p>
            ) : (
              <button
                className="quiet"
                onClick={() => {
                  setProblem('');
                  setListening(true);
                }}
              >
                Mikrofon einschalten
              </button>
            )}
            {problem && <p role="alert">{problem}</p>}
            <div className="arrive-choice" role="group" aria-label="So heißen die Töne bei dir">
              <span>So heißen die Töne bei dir</span>
              <button aria-pressed={tuner.notation === 'de'} onClick={() => tune({ notation: 'de' })}>
                B und H
              </button>
              <button aria-pressed={tuner.notation === 'int'} onClick={() => tune({ notation: 'int' })}>
                B♭ und B
              </button>
            </div>
            <div className="arrive-choice" role="group" aria-label="Stimmton a′ in Hertz">
              <span>Stimmton a′ in deinem Orchester</span>
              {REFERENCES.map((a4) => (
                <button key={a4} aria-pressed={tuner.a4 === a4} onClick={() => tune({ a4 })}>
                  {a4}
                </button>
              ))}
            </div>
            <button className="go" onClick={() => setStep(3)}>
              Weiter
            </button>
          </>
        )}

        {step === 3 && (
          <>
            <ol className="arrive-how">
              <li>Halte eine Hörmuschel an das Mikrofon unten am Handy.</li>
              <li>Tippe auf „Messen“ und bleib kurz leise.</li>
            </ol>
            <button className="go" onClick={result?.ok ? finish : measure} disabled={measuring}>
              {measuring ? 'Hört zu …' : result?.ok ? 'Fertig' : 'Messen'}
            </button>
            <p className="arrive-result" aria-live="polite">
              {result?.text ?? 'Nur nötig, wenn du aufnehmen willst.'}
            </p>
            <button className="link" onClick={result?.ok ? measure : finish} disabled={measuring}>
              {result?.ok ? 'Noch einmal messen' : 'Später, in den Einstellungen'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
