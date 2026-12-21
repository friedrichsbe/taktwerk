import { noteName, octave, type Notation } from './notes';
import { tendencies, worst, type Stats } from './tendency';

interface Props {
  stats: Stats;
  /** Von klingend zu geschrieben, in Halbtönen. */
  shift: number;
  notation: Notation;
  on: boolean;
  onToggle: () => void;
  onForget: () => void;
}

const RANGE = 30; // Cent bis zum Rand der Zeichnung

export function Tendencies({ stats, shift, notation, on, onToggle, onForget }: Props) {
  const list = tendencies(stats);
  const name = (midi: number) => `${noteName(midi + shift, notation)}${octave(midi + shift)}`;
  const width = Math.max(300, list.length * 26);
  return (
    <>
      <div className="choices">
        <button aria-pressed={on} onClick={onToggle}>
          {on ? 'Wird mitgeschrieben' : 'Beim Stimmen mitschreiben'}
        </button>
      </div>

      {list.length === 0 ? (
        <p className="hint">
          Halte Töne beim Stimmen ruhig aus. Nach und nach zeigt sich hier, welche bei dir gern zu hoch oder zu tief geraten. Alles bleibt auf
          diesem Gerät.
        </p>
      ) : (
        <>
          <ul className="worst">
            {worst(list).map((t) => (
              <li key={t.midi}>
                Dein <strong>{name(t.midi)}</strong> ist meist {Math.round(Math.abs(t.cents))} ct zu {t.cents > 0 ? 'hoch' : 'tief'}.
              </li>
            ))}
            {worst(list).length === 0 && <li>Bisher liegt kein Ton auffällig daneben.</li>}
          </ul>
          <div className="tendency-plot">
            <svg width={width} height="150" viewBox={`0 0 ${width} 150`} role="img" aria-label="Abweichung je Ton in Cent">
              <line x1="0" x2={width} y1="65" y2="65" />
              {list.map((t, i) => {
                const x = i * 26 + 13;
                const y = 65 - (Math.max(-RANGE, Math.min(RANGE, t.cents)) / RANGE) * 55;
                return (
                  <g key={t.midi} className={Math.abs(t.cents) < 5 ? 'fine' : t.cents > 0 ? 'sharp' : 'flat'}>
                    <path d={`M${x} 65 L${x} ${y}`} />
                    {/* Notenkopf an der Spitze */}
                    <ellipse cx={x} cy={y} rx="6.5" ry="5" transform={`rotate(-20 ${x} ${y})`} />
                    <text x={x} y="142" textAnchor="middle">
                      {name(t.midi)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <p className="hint">Oben zu hoch, unten zu tief.</p>
          <div className="choices">
            <button className="danger" onClick={onForget}>
              Alles vergessen
            </button>
          </div>
        </>
      )}
    </>
  );
}
