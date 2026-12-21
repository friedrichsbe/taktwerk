import { useCallback, useEffect, useRef, useState } from 'react';
import { Metronome } from '../audio/metronome';
import { Amsel } from './Amsel';
import { clampBpm, tapTempo, tempoTerm } from './tempo';

const metronome = new Metronome();
const METERS = [2, 3, 4];

function stored(): { bpm: number; beats: number } {
  try {
    const value = JSON.parse(localStorage.getItem('takt') ?? '{}');
    return {
      bpm: typeof value.bpm === 'number' ? clampBpm(value.bpm) : 92,
      beats: METERS.includes(value.beats) ? value.beats : 4,
    };
  } catch {
    return { bpm: 92, beats: 4 };
  }
}

/** Antippen ändert um eins, Halten läuft weiter. */
function useHoldRepeat(step: () => void) {
  const action = useRef(step);
  action.current = step;
  const timer = useRef(0);
  const stop = useCallback(() => clearTimeout(timer.current), []);
  useEffect(() => stop, [stop]);
  return {
    onPointerDown: () => {
      action.current();
      const repeat = (wait: number) => {
        timer.current = window.setTimeout(() => {
          action.current();
          repeat(70);
        }, wait);
      };
      repeat(400);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    // Tastatur: ein „click“ ohne Zeiger.
    onClick: (event: React.MouseEvent) => event.detail === 0 && action.current(),
  };
}

/** Verhindert, dass der Bildschirm während des Übens ausgeht. */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let done = false;
    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (done) await lock.release();
      } catch {
        // Zum Beispiel im Energiesparmodus. Der Takt läuft trotzdem.
      }
    };
    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      done = true;
      document.removeEventListener('visibilitychange', request);
      lock?.release().catch(() => {});
    };
  }, [active]);
}

export function TaktScreen() {
  const [{ bpm, beats }, setSettings] = useState(stored);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [failed, setFailed] = useState(false);
  const taps = useRef<number[]>([]);

  useEffect(() => {
    localStorage.setItem('takt', JSON.stringify({ bpm, beats }));
    metronome.set(bpm, beats);
  }, [bpm, beats]);

  useEffect(() => {
    metronome.onInterrupted = () => setRunning(false);
    return () => metronome.stop();
  }, []);

  useWakeLock(running);

  const getPosition = useCallback(() => metronome.position(), []);
  const setBpm = (next: (old: number) => number) => setSettings((s) => ({ ...s, bpm: clampBpm(next(s.bpm)) }));
  const slower = useHoldRepeat(() => setBpm((v) => v - 1));
  const faster = useHoldRepeat(() => setBpm((v) => v + 1));

  const tap = () => {
    const measured = tapTempo(taps.current, performance.now());
    if (measured) setBpm(() => measured);
  };

  const toggle = async () => {
    if (running) {
      metronome.stop();
      setRunning(false);
      return;
    }
    setFailed(false);
    setRunning(true);
    try {
      await metronome.start(bpm, beats);
    } catch (error) {
      console.error(error);
      setRunning(false);
      setFailed(true);
    }
  };

  const remark = failed
    ? 'Der Ton ließ sich nicht starten. Lade die App neu.'
    : !running
      ? 'Die Amsel wartet auf dich.'
      : bpm > 150
        ? 'Die Amsel kommt ins Schwitzen.'
        : 'Sie zählt mit.';

  return (
    <div className="takt">
      <header>
        <div>
          <h1>Takt</h1>
          <p aria-live="polite">{remark}</p>
        </div>
        <button
          className="meter"
          onClick={() => setSettings((s) => ({ ...s, beats: METERS[(METERS.indexOf(s.beats) + 1) % METERS.length] }))}
          aria-label={`Taktart ${beats} Viertel, antippen zum Wechseln`}
        >
          <span>{beats}</span>
          <span>4</span>
        </button>
      </header>

      <div className="scene">
        <Amsel running={running} getPosition={getPosition} onBeat={setBeat} />
      </div>

      <ol className="beats" aria-hidden="true">
        {Array.from({ length: beats }, (_, i) => (
          <li key={i} className={running && beat === i ? 'on' : undefined}>
            {i + 1}
          </li>
        ))}
      </ol>

      <div className="sheet">
        <div className="tempo">
          <button className="step minus" aria-label="Langsamer" {...slower}>
            −
          </button>
          <button className="bpm" onPointerDown={tap} onClick={(e) => e.detail === 0 && tap()} aria-label={`${bpm} Schläge pro Minute, antippen um das Tempo vorzugeben`}>
            <strong>{bpm}</strong>
            <span>{tempoTerm(bpm)} · antippen</span>
          </button>
          <button className="step plus" aria-label="Schneller" {...faster}>
            +
          </button>
        </div>
        <button className="go" onClick={toggle}>
          {running ? 'Abwinken' : 'Einsatz'}
        </button>
      </div>
    </div>
  );
}
