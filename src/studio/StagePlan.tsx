import { InstrumentIcon } from './InstrumentIcon';
import type { Track } from './model';
import { depthOf, placeAt, seatOf, STAGE } from './stage';

const percent = (value: number, of: number) => `${(value / of) * 100}%`;

const where = (pan: number, depth: number) =>
  `${Math.abs(pan) < 0.1 ? 'Mitte' : pan < 0 ? 'links' : 'rechts'}, ${depth < 0.2 ? 'ganz vorn' : depth > 0.65 ? 'hinten' : 'vorn'}`;

/** Die Stimmen auf der Bühne, vom Pult aus gesehen. Ziehen oder mit den Pfeiltasten setzen. */
export function StagePlan({ tracks, onPlace }: { tracks: Track[]; onPlace: (id: string, place: { pan: number; depth: number }) => void }) {
  const drag = (track: Track) => (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.type === 'pointerdown') event.currentTarget.setPointerCapture(event.pointerId);
    else if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = event.currentTarget.parentElement!.getBoundingClientRect();
    onPlace(track.id, placeAt(((event.clientX - box.left) / box.width) * STAGE.width, ((event.clientY - box.top) / box.height) * STAGE.height));
  };

  const keys = (track: Track) => (event: React.KeyboardEvent) => {
    const step: Record<string, [number, number]> = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] };
    const move = step[event.key];
    if (!move) return;
    event.preventDefault();
    const clamp = (v: number, min: number) => Math.round(Math.min(1, Math.max(min, v)) * 100) / 100;
    onPlace(track.id, { pan: clamp(track.pan + move[0], -1), depth: clamp(depthOf(track) + move[1], 0) });
  };

  return (
    <div className="stage-plan">
      <svg viewBox={`0 0 ${STAGE.width} ${STAGE.height}`} aria-hidden="true">
        <path className="floor" d="M6 198 C2 92 70 8 161 7 C255 9 317 95 314 199 C240 206 90 204 6 198 Z" />
        {/* Zwei Stuhlreihen, wie im Sitzplan eines Orchesters */}
        <path className="row" d="M25 152 C60 122 110 107 160 107 C210 107 260 122 295 152" />
        <path className="row" d="M25 119 C60 66 110 42 160 42 C210 42 260 66 295 119" />
        {/* Das Dirigentenpult */}
        <path className="podium" d="M137 190 L184 189 L187 205 L134 206 Z" />
        <path className="stick" d="M150 197 L174 193" />
      </svg>
      {tracks.map((track) => {
        const [x, y] = seatOf(track.pan, depthOf(track));
        return (
          <button
            key={track.id}
            className="seat"
            style={{ left: percent(x, STAGE.width), top: percent(y, STAGE.height) }}
            aria-label={`${track.name}: ${where(track.pan, depthOf(track))}. Ziehen oder Pfeiltasten.`}
            onPointerDown={drag(track)}
            onPointerMove={drag(track)}
            onKeyDown={keys(track)}
          >
            <i>
              <InstrumentIcon instrument={track.instrument} />
            </i>
            <span>{track.name}</span>
          </button>
        );
      })}
    </div>
  );
}
