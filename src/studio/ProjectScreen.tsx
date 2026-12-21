import { useCallback, useEffect, useRef, useState } from 'react';
import { microphoneProblem } from '../audio/mic';
import type { Sound } from '../audio/metronome';
import { Drawer } from '../Drawer';
import { addPractice } from '../heft/practice';
import { loadSettings, saveSettings } from '../settings';
import { Amsel } from '../takt/Amsel';
import { meterById, METERS } from '../takt/meters';
import { clampBpm } from '../takt/tempo';
import { StudioEngine, type Recording } from './engine';
import { DEFAULT_ROOM_AMOUNT, PRESETS, ROOMS, toneOf } from './stage';
import { StagePlan } from './StagePlan';
import { exportBackup, exportMix, exportSizes, exportStems } from './export';
import { InstrumentIcon, INSTRUMENTS } from './InstrumentIcon';
import { startJournal } from './journal';
import { activeTake, duration, isClipped, newId, newTrack, peaksOf, takeEnd, toInt16, type ClickMode, type Project, type Take, type Track } from './model';
import { loadAudio, saveAudio, saveProject } from './store';
import { barSeconds, formatTime, positionAtTime } from './transport';
import { Waveform } from './Waveform';

const MAX_TRACKS = 8;
const CLICK_MODES: { id: ClickMode; label: string }[] = [
  { id: 'aus', label: 'Aus' },
  { id: 'vorzaehler', label: 'Nur Vorzähler' },
  { id: 'immer', label: 'Immer' },
];
const DEVICE_DEFAULTS = { latencyMs: null as number | null };

type Mode = 'stopped' | 'playing' | 'countin' | 'recording' | 'measuring';
type Panel = { kind: 'piece' } | { kind: 'stage' } | { kind: 'export' } | { kind: 'loop' } | { kind: 'track'; id: string } | null;

const megabytes = (bytes: number) => `${Math.max(0.1, bytes / 1e6).toFixed(1).replace('.', ',')} MB`;
const pan = (value: number) => (Math.abs(value) < 0.05 ? 'Mitte' : `${value < 0 ? 'L' : 'R'} ${Math.round(Math.abs(value) * 100)}`);

interface Props {
  initial: Project;
  active: boolean;
  onBack: () => void;
  onDelete: (project: Project) => void;
  onDuplicate: (project: Project) => void;
}

export function ProjectScreen({ initial, active, onBack, onDelete, onDuplicate }: Props) {
  const [project, setProject] = useState(initial);
  /** Immer der neueste Stand, auch wenn React noch nicht neu gezeichnet hat. */
  const latest = useRef(initial);
  const [mode, setMode] = useState<Mode>('stopped');
  const [armed, setArmed] = useState<string | null>(() => (initial.tracks.find((t) => !activeTake(t)) ?? initial.tracks[0])?.id ?? null);
  const [cursor, setCursor] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');
  const [undo, setUndo] = useState<{ text: string; project: Project } | null>(null);
  const [loop, setLoop] = useState<{ on: boolean; from: number; to: number }>({ on: false, from: 1, to: 4 });
  const [device, setDevice] = useState(() => loadSettings('studio', DEVICE_DEFAULTS));
  const [bars, setBars] = useState(8);
  const [count, setCount] = useState(0);

  const engine = useRef<StudioEngine | null>(null);
  engine.current ??= new StudioEngine();
  const live = useRef({ project, mode, armed, cursor, active });
  live.current = { project, mode, armed, cursor, active };
  const recordFrom = useRef(0);
  const journal = useRef<ReturnType<typeof startJournal> | null>(null);

  const playhead = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const level = useRef<HTMLElement>(null);

  const bar = barSeconds(project.bpm, meterById(project.meter));
  const length = Math.max(8, bars, Math.ceil(duration(project) / bar - 1e-6)) * bar;
  const hasAudio = project.tracks.some((t) => activeTake(t));
  const loopRange = loop.on ? { from: (loop.from - 1) * bar, to: loop.to * bar } : undefined;

  /**
   * Jede Änderung wird sofort gespeichert. Nicht erst in React: Wer beim Aufnehmen auf
   * „Zurück“ tippt, schließt den Screen, bevor der neu gezeichnet würde.
   */
  const change = useCallback((next: (p: Project) => Project) => {
    const updated = { ...next(latest.current), updatedAt: Date.now() };
    latest.current = updated;
    setProject(updated);
    saveProject(updated).catch((e) => {
      console.error(e);
      setMessage('Speichern fehlgeschlagen. Ist der Speicher voll?');
    });
  }, []);

  const changeTrack = (id: string, part: Partial<Track>) =>
    change((p) => ({ ...p, tracks: p.tracks.map((t) => (t.id === id ? { ...t, ...part } : t)) }));

  /** Entfernen mit fünf Sekunden Bedenkzeit. Der Ton wird erst beim nächsten Start gelöscht. */
  const destroy = (text: string, next: (p: Project) => Project) => {
    setUndo({ text, project: latest.current });
    change(next);
  };

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(timer);
  }, [undo]);

  useEffect(() => engine.current!.setMix(project), [project]);
  useEffect(() => saveSettings('studio', device), [device]);

  const keepRecording = useCallback(
    async (recording: Recording, trackId: string) => {
      const samples = toInt16(recording.samples);
      // Unter einer halben Sekunde war es ein Versehen.
      if (samples.length < recording.sampleRate / 2) return;
      const take: Take = {
        id: newId(),
        createdAt: Date.now(),
        sampleRate: recording.sampleRate,
        frames: samples.length,
        start: recording.start,
        nudgeMs: 0,
        peaks: peaksOf(samples),
      };
      try {
        // Erst der Ton, dann der Verweis darauf.
        await saveAudio(take.id, { samples, sampleRate: take.sampleRate });
      } catch (e) {
        console.error(e);
        setMessage('Der Take ließ sich nicht speichern. Ist der Speicher voll?');
        return;
      }
      change((p) => ({ ...p, tracks: p.tracks.map((t) => (t.id === trackId ? { ...t, takes: [...t.takes, take], activeTake: take.id } : t)) }));
      if (isClipped(samples)) {
        setMessage('Der Take ist übersteuert. Spiel mit mehr Abstand, etwa einen bis anderthalb Meter, oder etwas am Mikrofon vorbei.');
      }
      const instrument = latest.current.tracks.find((t) => t.id === trackId)?.instrument;
      if (instrument) addPractice(instrument, 'studio', take.frames / take.sampleRate, 5);
    },
    [change],
  );

  const stop = useCallback(async () => {
    const { mode: was, armed: trackId } = live.current;
    const position = engine.current!.position();
    setMode('stopped');
    live.current.mode = 'stopped';
    const recording = await engine.current!.stop();
    if (level.current) level.current.style.width = '0';
    if (was === 'recording' || was === 'countin') {
      setCursor(recordFrom.current);
      const notes = journal.current;
      journal.current = null;
      if (recording && was === 'recording' && trackId) await keepRecording(recording, trackId);
      await notes?.discard();
    } else if (was === 'playing' && position !== null) {
      setCursor(Math.max(0, position));
    }
  }, [keepRecording]);

  const ensureLoaded = async (current: Project) => {
    for (const track of current.tracks) {
      const take = activeTake(track);
      if (take && !engine.current!.has(take.id)) {
        const audio = await loadAudio(take.id);
        if (audio) await engine.current!.load(take.id, audio);
      }
    }
  };

  const play = async (from: number) => {
    setMessage('');
    window.dispatchEvent(new Event('taktwerk:silence'));
    try {
      await ensureLoaded(live.current.project);
      setMode('playing');
      await engine.current!.play(live.current.project, from, { loop: loopRange });
    } catch (e) {
      console.error(e);
      setMode('stopped');
      setMessage('Die Wiedergabe ließ sich nicht starten.');
    }
  };

  const record = async () => {
    setMessage('');
    setPanel(null);
    const trackId = live.current.armed;
    if (!project.tracks.some((t) => t.id === trackId)) {
      setMessage('Wähle zuerst mit dem roten Punkt eine Stimme.');
      return;
    }
    const estimate = await navigator.storage?.estimate?.();
    if (estimate?.quota && estimate.quota - (estimate.usage ?? 0) < 150e6) {
      setMessage('Weniger als 150 MB frei. Lösche alte Takes, bevor du aufnimmst.');
      return;
    }
    // Der Takt aus dem anderen Bereich darf nicht in die Aufnahme klicken.
    window.dispatchEvent(new Event('taktwerk:silence'));
    try {
      await ensureLoaded(live.current.project);
      // Schon wieder in einem anderen Bereich? Dann nicht heimlich aufnehmen.
      if (!live.current.active) return;
      recordFrom.current = live.current.cursor;
      const settings = loadSettings('takt', { sound: 'holz' });
      setCount(0);
      journal.current = startJournal(project.id, trackId!, recordFrom.current);
      setMode(project.countInBars > 0 ? 'countin' : 'recording');
      await engine.current!.play(live.current.project, recordFrom.current, {
        record: { trackId: trackId!, latencyMs: device.latencyMs, sound: settings.sound as Sound },
      });
      const processing = engine.current!.processing;
      if (processing.length) setMessage(`Dein Gerät lässt sich ${processing.join(' und ')} nicht abstellen. Das kann lange Töne verfälschen.`);
    } catch (e) {
      console.error(e);
      setMode('stopped');
      await engine.current!.stop();
      setMessage(microphoneProblem(e));
    }
  };

  const seek = (seconds: number) => {
    const { mode: current } = live.current;
    if (current === 'countin' || current === 'recording') return;
    const target = Math.max(0, seconds);
    setCursor(target);
    if (current === 'playing') play(target);
  };

  useEffect(() => {
    const e = engine.current!;
    e.onLevel = (peak) => {
      if (!level.current) return;
      level.current.style.width = `${Math.min(100, Math.sqrt(peak) * 100)}%`;
      level.current.className = peak > 0.98 ? 'clip' : '';
    };
    e.onAudio = (chunk, rate) => journal.current?.add(chunk, rate);
    e.onInterrupted = () => stop();
    return () => void e.close();
  }, [stop]);

  // Wechsel in einen anderen Bereich oder eine andere App: anhalten und das Gespielte behalten.
  useEffect(() => {
    if (!active && live.current.mode !== 'stopped') stop();
  }, [active]);
  useEffect(() => {
    const hidden = () => document.visibilityState === 'hidden' && live.current.mode !== 'stopped' && stop();
    document.addEventListener('visibilitychange', hidden);
    return () => document.removeEventListener('visibilitychange', hidden);
  }, [stop]);

  // Bildschirm anlassen, solange gespielt wird.
  useEffect(() => {
    if (mode === 'stopped' || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let done = false;
    navigator.wakeLock.request('screen').then(
      (l) => {
        if (done) void l.release();
        else lock = l;
      },
      () => {},
    );
    return () => {
      done = true;
      lock?.release().catch(() => {});
    };
  }, [mode === 'stopped']);

  // Abspielmarke und Uhr laufen am SVG vorbei an React, direkt von der Audio-Uhr.
  useEffect(() => {
    let frame = 0;
    const draw = (seconds: number) => {
      if (playhead.current) playhead.current.style.left = `${Math.min(100, (Math.max(0, seconds) / length) * 100)}%`;
      if (clock.current) {
        const { bar: number, unit } = positionAtTime(Math.max(0, seconds), project.bpm, project.meter);
        clock.current.textContent = `${formatTime(seconds)} · Takt ${number + 1}.${(unit ?? 0) + 1}`;
      }
    };
    const loopDraw = () => {
      const position = engine.current!.position();
      if (position === null) draw(live.current.cursor);
      else {
        const current = live.current.mode;
        if (current === 'countin' && position >= recordFrom.current) {
          live.current.mode = 'recording';
          setMode('recording');
        }
        if (current === 'recording' && position > length - bar) setBars(Math.ceil(position / bar) + 4);
        if (current === 'playing' && !loop.on && position > duration(live.current.project) + 0.3) {
          stop().then(() => setCursor(0));
        }
        draw(current === 'countin' ? recordFrom.current : position);
      }
      frame = requestAnimationFrame(loopDraw);
    };
    loopDraw();
    return () => cancelAnimationFrame(frame);
  }, [length, project.bpm, project.meter, loop.on, stop]);

  const countInPosition = useCallback(() => {
    const position = engine.current!.position();
    if (position === null) return null;
    const { bpm, meter, countInBars } = live.current.project;
    const seconds = position - recordFrom.current;
    const early = -countInBars * barSeconds(bpm, meterById(meter)) - seconds;
    // Noch vor dem ersten Schlag: der stille Auftakt.
    if (early > 0) return { ...positionAtTime(0, bpm, meter), beat: -1, unit: -1, t: Math.max(0, 1 - early / engine.current!.upbeat) };
    return positionAtTime(seconds, bpm, meter);
  }, []);
  const onCount = useCallback((unit: number) => setCount(unit + 1), []);

  const measure = async () => {
    setMessage('');
    setMode('measuring');
    try {
      const result = await engine.current!.calibrate();
      if (result.ok) {
        setDevice({ latencyMs: result.ms });
        setMessage(`Gemessen: ${Math.round(result.ms)} ms. Neue Takes werden so weit nach vorn gerückt.`);
      } else {
        setMessage('Die Töne waren nicht sicher zu hören. Halte den Kopfhörer dicht ans Mikrofon, mach lauter und versuch es noch einmal.');
      }
    } catch (e) {
      console.error(e);
      setMessage(microphoneProblem(e));
    }
    setMode('stopped');
  };

  const run = async (label: string, action: () => Promise<void>) => {
    setBusy(label);
    setMessage('');
    try {
      await action();
    } catch (e) {
      console.error(e);
      setMessage('Der Export ist fehlgeschlagen.');
    }
    setBusy('');
  };

  const scrub = (event: React.PointerEvent<HTMLElement>) => {
    if (event.type === 'pointermove' && !event.buttons) return;
    const box = event.currentTarget.getBoundingClientRect();
    const seconds = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * length;
    // Auf ganze Schläge einrasten, so beginnt eine Aufnahme sauber.
    const beat = 60 / project.bpm;
    const snapped = Math.round(seconds / beat) * beat;
    if (event.type === 'pointerdown') event.currentTarget.setPointerCapture(event.pointerId);
    if (mode === 'playing' && event.type === 'pointermove') return;
    seek(snapped);
  };

  const recording = mode === 'countin' || mode === 'recording';
  const busyAudio = recording || mode === 'measuring';
  const barCount = Math.round(length / bar);
  const track = panel?.kind === 'track' ? project.tracks.find((t) => t.id === panel.id) : undefined;
  const sizes = panel?.kind === 'export' ? exportSizes(project) : null;

  return (
    <div className="arranger">
      <header>
        <button className="back" onClick={() => stop().then(onBack)} aria-label="Zurück zur Stückliste">
          ‹
        </button>
        <button className="piece" onClick={() => setPanel({ kind: 'piece' })} disabled={busyAudio}>
          <strong>{project.title}</strong>
          <span>
            {project.meter} · {project.bpm} bpm · Stimmen: {project.tracks.length}
          </span>
        </button>
        <button className="takeaway" onClick={() => setPanel({ kind: 'export' })} disabled={busyAudio}>
          Mitnehmen
        </button>
      </header>

      {message && (
        <p className="banner" role="alert">
          {message}
        </p>
      )}

      <div className="score">
        <div className="ruler">
          <span className="ruler-head">Takt</span>
          <div className="ruler-bars" onPointerDown={scrub} onPointerMove={scrub}>
            {Array.from({ length: barCount }, (_, i) =>
              i % (barCount > 40 ? 8 : 4) === 0 ? (
                <b key={i} style={{ left: `${(i / barCount) * 100}%` }}>
                  {i + 1}
                </b>
              ) : (
                <i key={i} style={{ left: `${(i / barCount) * 100}%` }} />
              ),
            )}
            {loopRange && (
              <span className="loop-range" style={{ left: `${(loopRange.from / length) * 100}%`, width: `${((loopRange.to - loopRange.from) / length) * 100}%` }} />
            )}
          </div>
        </div>

        <div className="tracks">
          {project.tracks.map((t) => {
            const take = activeTake(t);
            const isArmed = armed === t.id;
            return (
              <div key={t.id} className={`track${isArmed ? ' armed' : ''}${t.mute ? ' muted' : ''}`}>
                <div className="track-head">
                  <button className="name" onClick={() => setPanel({ kind: 'track', id: t.id })} disabled={busyAudio}>
                    <InstrumentIcon instrument={t.instrument} />
                    <span>{t.name}</span>
                  </button>
                  <div className="switches">
                    <button aria-pressed={isArmed} aria-label={`Auf ${t.name} aufnehmen`} className="arm" onClick={() => setArmed(t.id)} disabled={busyAudio}>
                      <i />
                    </button>
                    <button aria-pressed={t.mute} aria-label={`${t.name} stumm`} onClick={() => changeTrack(t.id, { mute: !t.mute })}>
                      M
                    </button>
                    <button aria-pressed={t.solo} aria-label={`${t.name} allein`} onClick={() => changeTrack(t.id, { solo: !t.solo })}>
                      S
                    </button>
                  </div>
                </div>
                <div className={`lane ${t.instrument}`} onPointerDown={scrub} onPointerMove={scrub}>
                  {recording && isArmed ? (
                    <span className="lane-note rec">{mode === 'countin' ? 'gleich …' : 'nimmt auf'}</span>
                  ) : take ? (
                    <Waveform take={take} length={length} />
                  ) : (
                    <span className="lane-note">tacet</span>
                  )}
                </div>
              </div>
            );
          })}
          <div className="playhead-box">
            <div className="playhead" ref={playhead} />
          </div>
        </div>

        {!busyAudio && (
          <div className="score-actions">
            {project.tracks.length < MAX_TRACKS && (
              <button
                onClick={() => {
                  const added = newTrack(`Stimme ${project.tracks.length + 1}`, 'andere');
                  change((p) => ({ ...p, tracks: [...p.tracks, added] }));
                  setArmed(added.id);
                  setPanel({ kind: 'track', id: added.id });
                }}
              >
                + Stimme
              </button>
            )}
            <button onClick={() => setPanel({ kind: 'stage' })}>Bühne und Raum</button>
          </div>
        )}
        {hasAudio && mode === 'stopped' && <p className="hint">Beim Aufnehmen Kopfhörer aufsetzen, sonst landen die anderen Stimmen mit im Take.</p>}
      </div>

      <div className="transport">
        <div className="meterbar" aria-hidden="true">
          <i ref={level} />
        </div>
        <div className="controls">
          <button className="rewind" aria-label="Zum Anfang" onClick={() => seek(0)} disabled={busyAudio}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 4h3v16H5zM20 4v16L9 12z" />
            </svg>
          </button>
          <button
            className="play"
            aria-label={mode === 'playing' ? 'Anhalten' : 'Abspielen'}
            onClick={() => (mode === 'playing' ? stop() : play(cursor >= duration(project) ? 0 : cursor))}
            disabled={busyAudio || !hasAudio}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={mode === 'playing' ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4l13 8-13 8z'} />
            </svg>
          </button>
          <button
            className={`record${recording ? ' on' : ''}`}
            aria-label={recording ? 'Aufnahme beenden' : 'Aufnehmen'}
            onClick={() => (recording ? stop() : record())}
            disabled={mode === 'playing' || mode === 'measuring'}
          >
            <i />
          </button>
          <button className="loop" aria-pressed={loop.on} onClick={() => setPanel({ kind: 'loop' })} disabled={busyAudio}>
            {loop.on ? `${loop.from}–${loop.to}` : 'A–B'}
          </button>
          <span className="clock" ref={clock} />
        </div>
      </div>

      {mode === 'countin' && (
        <div className="countin">
          <p aria-live="assertive">{count > 0 ? count : '\u00a0'}</p>
          <Amsel running getPosition={countInPosition} onUnit={onCount} />
          <button onClick={() => stop()}>Abbrechen</button>
        </div>
      )}

      {undo && (
        <div className="undo" role="status">
          <span>{undo.text}</span>
          <button
            onClick={() => {
              change(() => undo.project);
              setUndo(null);
            }}
          >
            Rückgängig
          </button>
        </div>
      )}

      {track && (
        <Drawer title={track.name} onClose={() => setPanel(null)}>
          <label className="field">
            <span>Name</span>
            <input value={track.name} maxLength={40} onChange={(e) => changeTrack(track.id, { name: e.target.value })} />
          </label>
          <div className="choices" role="group" aria-label="Instrument">
            {INSTRUMENTS.map((i) => (
              <button key={i.id} aria-pressed={track.instrument === i.id} onClick={() => changeTrack(track.id, { instrument: i.id })}>
                {i.label}
              </button>
            ))}
          </div>
          <label className="slider">
            <span>Lautstärke {Math.round(track.volume * 100)}</span>
            <input type="range" min={0} max={150} value={Math.round(track.volume * 100)} onChange={(e) => changeTrack(track.id, { volume: Number(e.target.value) / 100 })} />
          </label>
          <label className="slider">
            <span>Platz {pan(track.pan)}</span>
            <input type="range" min={-100} max={100} step={5} value={Math.round(track.pan * 100)} onChange={(e) => changeTrack(track.id, { pan: Number(e.target.value) / 100 })} />
          </label>

          <h3>Klang</h3>
          <div className="choices" role="group" aria-label="Klang">
            {PRESETS.map((preset) => (
              <button key={preset.id} aria-pressed={toneOf(track).preset === preset.id} onClick={() => changeTrack(track.id, { tone: preset.tone })}>
                {preset.label}
              </button>
            ))}
          </div>
          {(['low', 'mid', 'high'] as const).map((band) => (
            <label key={band} className="slider">
              <span>
                {band === 'low' ? 'Tiefen' : band === 'mid' ? 'Mitten' : 'Höhen'} {toneOf(track)[band] > 0 ? '+' : ''}
                {toneOf(track)[band]}
              </span>
              <input type="range" min={-12} max={12} value={toneOf(track)[band]} onChange={(e) => changeTrack(track.id, { tone: { ...toneOf(track), [band]: Number(e.target.value) } })} />
            </label>
          ))}
          <div className="choices">
            <button aria-pressed={toneOf(track).cut} onClick={() => changeTrack(track.id, { tone: { ...toneOf(track), cut: !toneOf(track).cut } })}>
              Rumpeln wegschneiden
            </button>
          </div>
          {project.effects === false && <p className="hint">Gerade klingt alles trocken. Umschalten unter „Bühne und Raum“.</p>}

          {track.takes.length > 0 && (
            <>
              <h3>Anläufe</h3>
              <ul className="takes">
                {track.takes.map((take, i) => (
                  <li key={take.id}>
                    <button className="choose" aria-pressed={track.activeTake === take.id} onClick={() => changeTrack(track.id, { activeTake: take.id })}>
                      {i + 1}. Anlauf · {formatTime(takeEnd(take) - take.start)} ·{' '}
                      {new Date(take.createdAt).toLocaleString('de', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </button>
                    <button
                      className="drop"
                      aria-label={`${i + 1}. Anlauf löschen`}
                      onClick={() =>
                        destroy(`${i + 1}. Anlauf gelöscht.`, (p) => ({
                          ...p,
                          tracks: p.tracks.map((t) => {
                            if (t.id !== track.id) return t;
                            const takes = t.takes.filter((x) => x.id !== take.id);
                            return { ...t, takes, activeTake: t.activeTake === take.id ? (takes.at(-1)?.id ?? null) : t.activeTake };
                          }),
                        }))
                      }
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
              {activeTake(track) && (
                <label className="slider">
                  <span>Versatz {activeTake(track)!.nudgeMs} ms</span>
                  <input
                    type="range"
                    min={-200}
                    max={200}
                    value={activeTake(track)!.nudgeMs}
                    onChange={(e) =>
                      changeTrack(track.id, { takes: track.takes.map((t) => (t.id === track.activeTake ? { ...t, nudgeMs: Number(e.target.value) } : t)) })
                    }
                  />
                </label>
              )}
            </>
          )}

          <button
            className="danger"
            disabled={project.tracks.length < 2}
            onClick={() => {
              setPanel(null);
              destroy(`${track.name} entfernt.`, (p) => ({ ...p, tracks: p.tracks.filter((t) => t.id !== track.id) }));
            }}
          >
            Stimme entfernen
          </button>
        </Drawer>
      )}

      {panel?.kind === 'stage' && (
        <Drawer title="Bühne und Raum" onClose={() => setPanel(null)}>
          <p className="hint">Zieh die Stimmen an ihren Platz. Wer hinten sitzt, klingt leiser und halliger.</p>
          <StagePlan tracks={project.tracks} onPlace={changeTrack} />
          <h3>Raum</h3>
          <div className="choices" role="group" aria-label="Raum">
            {ROOMS.map((room) => (
              <button key={room.id} aria-pressed={(project.room ?? 'ohne') === room.id} onClick={() => change((p) => ({ ...p, room: room.id, effects: undefined }))}>
                {room.label}
              </button>
            ))}
          </div>
          {(project.room ?? 'ohne') !== 'ohne' && (
            <label className="slider">
              <span>Hall {Math.round((project.roomAmount ?? DEFAULT_ROOM_AMOUNT) * 100)}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round((project.roomAmount ?? DEFAULT_ROOM_AMOUNT) * 100)}
                onChange={(e) => change((p) => ({ ...p, roomAmount: Number(e.target.value) / 100 }))}
              />
            </label>
          )}
          <div className="choices">
            <button aria-pressed={project.effects === false} onClick={() => change((p) => ({ ...p, effects: p.effects === false ? undefined : false }))}>
              Trocken anhören (ohne Klang und Raum)
            </button>
          </div>
          {hasAudio && (
            <div className="choices">
              <button onClick={() => (mode === 'playing' ? stop() : play(0))}>{mode === 'playing' ? 'Anhalten' : 'Probehören'}</button>
            </div>
          )}
        </Drawer>
      )}

      {panel?.kind === 'piece' && (
        <Drawer title="Stück" onClose={() => setPanel(null)}>
          <label className="field">
            <span>Titel</span>
            <input value={project.title} maxLength={80} onChange={(e) => change((p) => ({ ...p, title: e.target.value }))} />
          </label>
          <div className="pair">
            <label className="field">
              <span>Tempo</span>
              <input
                type="number"
                inputMode="numeric"
                defaultValue={project.bpm}
                disabled={hasAudio}
                onBlur={(e) => {
                  const bpm = clampBpm(Number(e.target.value) || project.bpm);
                  e.target.value = String(bpm);
                  change((p) => ({ ...p, bpm }));
                }}
              />
            </label>
            <label className="field">
              <span>Takt</span>
              <select value={project.meter} disabled={hasAudio} onChange={(e) => change((p) => ({ ...p, meter: e.target.value }))}>
                {METERS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {hasAudio && <p className="hint">Tempo und Takt stehen fest, sobald etwas aufgenommen ist.</p>}

          <h3>Vorzähler</h3>
          <div className="choices" role="group" aria-label="Vorzähler">
            {[0, 1, 2].map((n) => (
              <button key={n} aria-pressed={project.countInBars === n} onClick={() => change((p) => ({ ...p, countInBars: n }))}>
                {n === 0 ? 'Keiner' : n === 1 ? '1 Takt' : '2 Takte'}
              </button>
            ))}
          </div>
          <h3>Klick</h3>
          <div className="choices" role="group" aria-label="Klick">
            {CLICK_MODES.map((c) => (
              <button key={c.id} aria-pressed={project.click === c.id} onClick={() => change((p) => ({ ...p, click: c.id }))}>
                {c.label}
              </button>
            ))}
          </div>

          <h3>Einmessen</h3>
          <p className="hint">
            {device.latencyMs === null ? 'Noch nicht eingemessen, der Versatz wird geschätzt.' : `Gemessen: ${Math.round(device.latencyMs)} ms.`} Zum Messen den Kopfhörer
            ans Mikrofon halten und die Lautstärke hochdrehen. Mit Bluetooth ist der Versatz groß und schwankt, nimm lieber ein Kabel.
          </p>
          <div className="choices">
            <button onClick={measure} disabled={mode !== 'stopped'}>
              {mode === 'measuring' ? 'Hört zu …' : 'Messen'}
            </button>
            <button onClick={() => setDevice({ latencyMs: null })}>Schätzen</button>
          </div>
          <label className="slider">
            <span>Von Hand {device.latencyMs === null ? '–' : `${Math.round(device.latencyMs)} ms`}</span>
            <input type="range" min={0} max={500} value={device.latencyMs ?? 120} onChange={(e) => setDevice({ latencyMs: Number(e.target.value) })} />
          </label>
          {message && <p className="hint">{message}</p>}

          <label className="field">
            <span>Notiz</span>
            <textarea rows={3} maxLength={2000} value={project.note ?? ''} onChange={(e) => change((p) => ({ ...p, note: e.target.value }))} />
          </label>
        </Drawer>
      )}

      {panel?.kind === 'loop' && (
        <Drawer title="Schleife" onClose={() => setPanel(null)}>
          <p className="hint">Eine Stelle immer wieder hören, in ganzen Takten.</p>
          {(['from', 'to'] as const).map((edge) => (
            <div key={edge} className="stepper">
              <span>{edge === 'from' ? 'Von Takt' : 'Bis Takt'}</span>
              <button
                aria-label="Ein Takt früher"
                onClick={() => setLoop((l) => (edge === 'from' ? { ...l, from: Math.max(1, l.from - 1) } : { ...l, to: Math.max(l.from, l.to - 1) }))}
              >
                −
              </button>
              <strong>{loop[edge]}</strong>
              <button
                aria-label="Ein Takt später"
                onClick={() => setLoop((l) => (edge === 'from' ? { ...l, from: l.from + 1, to: Math.max(l.to, l.from + 1) } : { ...l, to: l.to + 1 }))}
              >
                +
              </button>
            </div>
          ))}
          <div className="choices">
            <button
              aria-pressed={loop.on}
              onClick={() => {
                if (mode === 'playing') stop();
                setLoop((l) => ({ ...l, on: !l.on }));
                setCursor((loop.from - 1) * bar);
                setPanel(null);
              }}
            >
              {loop.on ? 'Schleife aus' : 'Schleife an'}
            </button>
          </div>
        </Drawer>
      )}

      {sizes && (
        <Drawer title="Mitnehmen" onClose={() => setPanel(null)}>
          <ul className="exports">
            <li>
              <button onClick={() => run('mix', () => exportMix(project))} disabled={!hasAudio || !!busy}>
                <strong>Mischung als WAV</strong>
                <span>So wie du es gerade hörst · {megabytes(sizes.mix)}</span>
              </button>
            </li>
            <li>
              <button onClick={() => run('stems', () => exportStems(project))} disabled={!hasAudio || !!busy}>
                <strong>Stimmen einzeln</strong>
                <span>Eine WAV je Stimme ohne Klang und Raum, als ZIP · {megabytes(sizes.stems)}</span>
              </button>
            </li>
            <li>
              <button onClick={() => run('backup', () => exportBackup(project))} disabled={!!busy}>
                <strong>Sicherung</strong>
                <span>Alles mit allen Anläufen, zum Wiederöffnen · {megabytes(sizes.backup)}</span>
              </button>
            </li>
          </ul>
          {busy && <p className="hint">Wird gepackt …</p>}
          {message && <p className="hint">{message}</p>}
          <div className="choices">
            <button
              onClick={async () => {
                const copy = { ...latest.current, id: newId(), title: `${latest.current.title} (Kopie)`, updatedAt: Date.now() };
                setPanel(null);
                onDuplicate(copy);
              }}
            >
              Kopie anlegen
            </button>
            <button className="danger" onClick={() => stop().then(() => onDelete(latest.current))}>
              Stück löschen
            </button>
          </div>
        </Drawer>
      )}
    </div>
  );
}
