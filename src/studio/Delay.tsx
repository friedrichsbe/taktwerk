import { microphoneProblem } from '../audio/mic';
import { changeShared, useShared } from '../settings';
import type { StudioEngine } from './engine';

/** Bluetooth braucht viel länger als ein Kabel, deshalb merkt sich die App beides getrennt. */
const DELAYS = { latencyMs: null as number | null, bluetoothMs: null as number | null };
export type Way = keyof typeof DELAYS;

export const useDelays = () => useShared('studio', DELAYS);
export const setDelay = (way: Way, ms: number | null) => changeShared('studio', DELAYS, { [way]: ms });

/** Misst und merkt sich das Ergebnis. Die Rückgabe sagt in Worten, wie es ausging. */
export async function measureDelay(engine: StudioEngine, way: Way): Promise<{ ok: boolean; text: string }> {
  window.dispatchEvent(new Event('taktwerk:silence'));
  try {
    const result = await engine.calibrate();
    if (!result.ok) return { ok: false, text: 'Die Töne waren nicht sicher zu hören. Halte den Kopfhörer dicht ans Mikrofon, mach lauter und versuch es noch einmal.' };
    setDelay(way, result.ms);
    return { ok: true, text: `Gemessen: ${Math.round(result.ms)} ms. Neue Takes werden so weit nach vorn gerückt.` };
  } catch (e) {
    console.error(e);
    return { ok: false, text: microphoneProblem(e) };
  }
}

/** Messen, schätzen lassen oder von Hand einstellen. */
export function DelayPanel({ way, measuring, disabled, onMeasure }: { way: Way; measuring: boolean; disabled: boolean; onMeasure: () => void }) {
  const ms = useDelays()[way];
  return (
    <>
      <p className="hint">
        {way === 'bluetoothMs' && 'Gilt für Bluetooth, das Kabel hat einen eigenen Wert. '}
        {ms === null ? 'Noch nicht eingemessen, der Versatz wird geschätzt.' : `Gemessen: ${Math.round(ms)} ms.`} Zum Messen den Kopfhörer ans Mikrofon halten und die
        Lautstärke hochdrehen.{way === 'bluetoothMs' && ' Mit Bluetooth ist der Versatz groß und schwankt, nimm lieber ein Kabel.'}
      </p>
      <div className="choices">
        <button onClick={onMeasure} disabled={disabled}>
          {measuring ? 'Hört zu …' : 'Messen'}
        </button>
        <button onClick={() => setDelay(way, null)}>Schätzen</button>
      </div>
      <label className="slider">
        <span>Von Hand {ms === null ? '–' : `${Math.round(ms)} ms`}</span>
        <input type="range" min={0} max={500} value={ms ?? 120} onChange={(e) => setDelay(way, Number(e.target.value))} />
      </label>
    </>
  );
}
