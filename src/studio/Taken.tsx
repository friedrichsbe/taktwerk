import { useBack } from '../back';
import { Landing } from './Bird';
import type { Track } from './model';

export interface Kept {
  trackId: string;
  /** „Takt 1–16“ */
  bars: string;
  /** Nur eine Stelle in einem früheren Anlauf wurde ersetzt. */
  part: boolean;
  /** Das Mikrofon war übersteuert. */
  loud: boolean;
}

/** Direkt nach der Aufnahme: was da ist, und was man jetzt meistens will. */
export function Taken({ kept, tracks, onListen, onAgain, onClose }: { kept: Kept; tracks: Track[]; onListen: () => void; onAgain: () => void; onClose: () => void }) {
  useBack(true, onClose);
  const name = tracks.find((t) => t.id === kept.trackId)?.name;
  return (
    <section className="taken" aria-label="Nach der Aufnahme">
      <Landing tracks={tracks} trackId={kept.trackId} />
      <button className="put-away" onClick={onClose} aria-label="Schließen">
        ✕
      </button>
      <h2 role="status">{kept.loud ? 'Etwas zu laut.' : 'Im Kasten.'}</h2>
      <p>
        {name}, {kept.bars}
        {kept.part ? ' neu eingesetzt. Der alte Anlauf bleibt.' : '. Schon gespeichert.'}
      </p>
      {kept.loud && <p>Der Take ist übersteuert. Spiel mit mehr Abstand, etwa einen bis anderthalb Meter, oder etwas am Mikrofon vorbei.</p>}
      <div className="taken-actions">
        <button onClick={onListen}>Anhören</button>
        <button onClick={onAgain}>Noch einmal</button>
      </div>
    </section>
  );
}
