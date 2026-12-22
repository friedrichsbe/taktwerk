import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Metronome, type Beat, type Sound } from '../audio/metronome';
import { useBack } from '../back';
import { currentInstrument, sitWhile } from '../heft/practice';
import { loadSettings, saveSettings } from '../settings';
import { Amsel } from './Amsel';
import { buildPattern, DEFAULT_METER, defaultLevels, meterById, METERS, unitCount, type Level } from './meters';
import { clampBpm, tapTempo, tempoTerm } from './tempo';
import { Trainer } from './Trainer';

const metronome = new Metronome();

const SOUNDS: { id: Sound; label: string }[] = [
  { id: 'holz', label: 'Holz' },
  { id: 'rand', label: 'Rand' },
  { id: 'hell', label: 'Hell' },
  { id: 'piep', label: 'Piep' },
  { id: 'stumm', label: 'Stumm' },
];
const SUBDIVISIONS = [
  { value: 0, label: 'wie Takt' },
  { value: 2, label: 'in 2' },
  { value: 3, label: 'in 3' },
  { value: 4, label: 'in 4' },
];
const LEVEL_NAMES = ['stumm', 'leise', 'normal', 'betont'];

const DEFAULTS = {
  bpm: 92,
  meter: DEFAULT_METER,
  levels: {} as Record<string, Level[]>,
  subdivision: 0,
  swing: 50,
  sound: 'holz' as Sound,
  haptic: false,
  trainer: { on: false, step: 4, every: 4, target: 120, gap: false },
};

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

export function TaktScreen({ onRunning }: { onRunning?: (running: boolean, bpm: number) => void }) {
  const [settings, setSettings] = useState(() => loadSettings('takt', DEFAULTS));
  const [running, setRunning] = useState(false);
  const [unit, setUnit] = useState(-1);
  const [failed, setFailed] = useState(false);
  const [drawer, setDrawer] = useState<'meter' | 'sound' | 'trainer' | null>(null);
  /** Das Tempo, das die Treppe gerade erreicht hat. */
  const [climbed, setClimbed] = useState<number | null>(null);
  // Notenständer: Nur noch die Amsel und die Zählzeiten, für den Blick aus der Entfernung.
  const [stand, setStand] = useState(false);
  const taps = useRef<number[]>([]);

  const bpm = clampBpm(settings.bpm);
  const meter = meterById(settings.meter);
  const count = unitCount(meter);
  const levels = settings.levels[meter.id]?.length === count ? settings.levels[meter.id] : defaultLevels(meter);
  const change = (part: Partial<typeof DEFAULTS>) => setSettings((s) => ({ ...s, ...part }));

  const trainer = { ...DEFAULTS.trainer, ...settings.trainer };
  const shown = running && climbed !== null ? climbed : bpm;

  const beat: Beat = useMemo(
    () => ({
      bpm,
      pattern: buildPattern(meter, levels, settings.subdivision, settings.subdivision === 2 ? settings.swing : 50),
      sound: settings.sound,
      trainer: trainer.on ? { step: trainer.step, every: trainer.every, target: clampBpm(trainer.target) } : null,
      gap: trainer.gap ? 4 : 0,
    }),
    [bpm, meter, levels.join(), settings.subdivision, settings.swing, settings.sound, trainer.on, trainer.step, trainer.every, trainer.target, trainer.gap],
  );

  useEffect(() => saveSettings('takt', settings), [settings]);
  useEffect(() => metronome.set(beat), [beat]);

  useEffect(() => {
    metronome.onInterrupted = () => setRunning(false);
    metronome.onTempo = setClimbed;
    // Nimmt das Studio auf oder spielt ab, hat der Takt hier zu schweigen.
    const silence = () => {
      metronome.stop();
      setRunning(false);
    };
    window.addEventListener('taktwerk:silence', silence);
    return () => {
      window.removeEventListener('taktwerk:silence', silence);
      metronome.stop();
    };
  }, []);

  useWakeLock(running);
  useEffect(() => (running ? sitWhile(currentInstrument(), 'takt') : undefined), [running]);
  useEffect(() => onRunning?.(running, shown), [running, shown]);

  // Vibrieren im Takt, passend zur Betonung.
  useEffect(() => {
    if (!running || !settings.haptic || unit < 0 || !navigator.vibrate) return;
    const length = [0, 10, 18, 35][levels[unit] ?? 0];
    if (length) navigator.vibrate(length);
  }, [unit]);

  const getPosition = useCallback(() => metronome.position(), []);
  const setBpm = (next: (old: number) => number) => setSettings((s) => ({ ...s, bpm: clampBpm(next(s.bpm)) }));
  /** Ein von Hand gewähltes Tempo. Auf der Treppe gilt es nur ab hier, der Anfang bleibt gemerkt. */
  const choose = (next: number) => {
    const value = clampBpm(next);
    if (running) metronome.tempo(value);
    if (running && trainer.on) return setClimbed(value);
    setClimbed(null);
    setBpm(() => value);
  };
  const slower = useHoldRepeat(() => choose(shown - 1));
  const faster = useHoldRepeat(() => choose(shown + 1));
  useBack(drawer !== null, () => setDrawer(null));
  useBack(stand, () => setStand(false), 0);

  const tap = () => {
    const measured = tapTempo(taps.current, performance.now());
    if (measured) choose(measured);
  };

  const toggle = async () => {
    setDrawer(null);
    if (running) {
      metronome.stop();
      setRunning(false);
      return;
    }
    setFailed(false);
    setClimbed(null);
    setRunning(true);
    try {
      await metronome.start(beat);
    } catch (error) {
      console.error(error);
      setRunning(false);
      setFailed(true);
    }
  };

  const cycleLevel = (index: number) => {
    const next = [...levels];
    next[index] = ((next[index] + 3) % 4) as Level;
    change({ levels: { ...settings.levels, [meter.id]: next } });
  };

  const groupStarts = new Set(meter.beats.map((_, i) => meter.beats.slice(0, i).reduce((a, b) => a + b, 0)));
  const grouped = meter.beats.some((n) => n > 1);
  // Womit das Tempo zählt: Viertel, Achtel oder punktierte Viertel.
  const noteValue = meter.sub === 3 ? '♩.' : meter.bottom === 8 ? '♪' : '♩';

  const remark = failed
    ? 'Der Ton ließ sich nicht starten. Lade die App neu.'
    : !running
      ? 'Die Amsel wartet auf dich.'
      : settings.sound === 'stumm'
        ? 'Sie zählt ganz leise. Schau ihr zu.'
        : trainer.on && shown !== clampBpm(trainer.target)
          ? `Die Treppe führt bis ${clampBpm(trainer.target)}.`
          : shown > 150
            ? 'Die Amsel kommt ins Schwitzen.'
            : 'Sie zählt mit.';

  return (
    <div className={stand ? 'takt stand' : 'takt'}>
      <header>
        <div>
          <h1>Takt</h1>
          <p aria-live="polite">{remark}</p>
        </div>
        <button
          className="meter"
          onClick={() => setDrawer(drawer === 'meter' ? null : 'meter')}
          aria-expanded={drawer === 'meter'}
          aria-label={`Taktart ${meter.id}, antippen zum Wählen`}
        >
          <span>{meter.top}</span>
          <span>{meter.bottom}</span>
          {meter.note && <small>{meter.note}</small>}
        </button>
      </header>

      <div className="scene" onClick={() => (drawer ? setDrawer(null) : setStand(!stand))}>
        <Amsel running={running} getPosition={getPosition} onUnit={setUnit} />
      </div>

      <ol className={count > 8 ? 'beats many' : count > 5 ? 'beats several' : 'beats'}>
        {levels.map((level, i) => (
          <li key={i} className={grouped && i > 0 && groupStarts.has(i) ? 'group' : undefined}>
            <button
              className={`level-${level}${running && unit === i ? ' on' : ''}`}
              onClick={() => cycleLevel(i)}
              aria-label={`Zählzeit ${i + 1}: ${LEVEL_NAMES[level]}, antippen zum Ändern`}
            >
              {i + 1}
            </button>
          </li>
        ))}
      </ol>
      {stand && (
        <button className="leave-stand" onClick={() => setStand(false)}>
          {shown} {noteValue} · zurück
        </button>
      )}

      <div className="sheet">
        <div className="tempo">
          <button className="step minus" aria-label="Langsamer" {...slower}>
            −
          </button>
          <button className="bpm" onPointerDown={tap} onClick={(e) => e.detail === 0 && tap()} aria-label={`${shown} Schläge pro Minute, antippen um das Tempo vorzugeben`}>
            <strong>{shown}</strong>
            <span>
              {noteValue} · {tempoTerm(shown)} · antippen
            </span>
          </button>
          <button className="step plus" aria-label="Schneller" {...faster}>
            +
          </button>
        </div>
        <div className="actions">
          <button className="go" onClick={toggle}>
            {running ? 'Abwinken' : 'Einsatz'}
          </button>
          <button className={trainer.on ? 'more climbing' : 'more'} onClick={() => setDrawer(drawer === 'trainer' ? null : 'trainer')} aria-expanded={drawer === 'trainer'}>
            Treppe
          </button>
          <button className="more" onClick={() => setDrawer(drawer === 'sound' ? null : 'sound')} aria-expanded={drawer === 'sound'}>
            Klang
          </button>
        </div>
      </div>

      {drawer && (
        <div className="drawer" role="dialog" aria-label={drawer === 'meter' ? 'Taktart wählen' : drawer === 'sound' ? 'Klang und Unterteilung' : 'Tempo-Treppe'}>
          <div className="drawer-head">
            <h2>{drawer === 'meter' ? 'Taktart' : drawer === 'sound' ? 'Klang' : 'Tempo-Treppe'}</h2>
            <button className="close" onClick={() => setDrawer(null)}>
              Fertig
            </button>
          </div>

          {drawer === 'meter' ? (
            <div className="meters">
              {METERS.map((m) => (
                <button
                  key={m.id}
                  aria-pressed={m.id === meter.id}
                  onClick={() => {
                    change({ meter: m.id });
                    setDrawer(null);
                  }}
                >
                  <strong>
                    {m.top}/{m.bottom}
                  </strong>
                  {m.note && <small>{m.note}</small>}
                </button>
              ))}
            </div>
          ) : drawer === 'trainer' ? (
            <Trainer from={bpm} current={shown} value={trainer} onChange={(part) => change({ trainer: { ...trainer, ...part } })} />
          ) : (
            <>
              <div className="choices" role="group" aria-label="Klang">
                {SOUNDS.map((s) => (
                  <button key={s.id} aria-pressed={settings.sound === s.id} onClick={() => change({ sound: s.id })}>
                    {s.label}
                  </button>
                ))}
              </div>
              <h3>Unterteilung</h3>
              <div className="choices" role="group" aria-label="Unterteilung">
                {SUBDIVISIONS.map((s) => (
                  <button key={s.value} aria-pressed={settings.subdivision === s.value} onClick={() => change({ subdivision: s.value })}>
                    {s.label}
                  </button>
                ))}
              </div>
              {settings.subdivision === 2 && (
                <label className="slider">
                  <span>Swing {settings.swing > 50 ? `${settings.swing} %` : 'aus'}</span>
                  <input type="range" min={50} max={75} value={settings.swing} onChange={(e) => change({ swing: Number(e.target.value) })} />
                </label>
              )}
              <div className="choices">
                {'vibrate' in navigator && (
                  <button aria-pressed={settings.haptic} onClick={() => change({ haptic: !settings.haptic })}>
                    Vibrieren
                  </button>
                )}
                <button onClick={() => change({ levels: { ...settings.levels, [meter.id]: defaultLevels(meter) } })}>Betonung zurücksetzen</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
