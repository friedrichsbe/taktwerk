import { clampBpm, stairs } from './tempo';

interface Settings {
  on: boolean;
  step: number;
  every: number;
  target: number;
  gap: boolean;
}

function Stepper({ label, value, by = 1, min, max, onChange }: { label: string; value: number; by?: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="stepper">
      <span>{label}</span>
      <button aria-label={`${label} weniger`} onClick={() => onChange(Math.max(min, value - by))}>
        −
      </button>
      <strong>{value}</strong>
      <button aria-label={`${label} mehr`} onClick={() => onChange(Math.min(max, value + by))}>
        +
      </button>
    </div>
  );
}

/** Die Treppe als Zeichnung: je Stufe ein Absatz, die erreichten sind ausgefüllt. */
function Steps({ from, to, step, current }: { from: number; to: number; step: number; current: number }) {
  const all = stairs(from, to, step);
  const low = Math.min(from, to);
  const span = Math.max(1, Math.abs(to - from));
  const width = 300 / all.length;
  return (
    <svg className="stairs" viewBox="0 0 300 96" role="img" aria-label={`${all.length} Stufen von ${from} bis ${to}`}>
      {all.map((bpm, i) => {
        const height = 14 + ((bpm - low) / span) * 56;
        const reached = to >= from ? bpm <= current : bpm >= current;
        return <rect key={i} className={reached ? 'reached' : undefined} x={i * width} y={80 - height} width={Math.max(1, width - Math.min(2, width / 5))} height={height} />;
      })}
      <text x="0" y="95">
        {from}
      </text>
      <text x="300" y="95" textAnchor="end">
        {to}
      </text>
    </svg>
  );
}

/** Schneller werden, ohne hinzufassen: alle paar Takte eine Stufe. */
export function Trainer({ from, current, value, onChange }: { from: number; current: number; value: Settings; onChange: (part: Partial<Settings>) => void }) {
  const target = clampBpm(value.target);
  return (
    <>
      <div className="choices">
        <button aria-pressed={value.on} onClick={() => onChange({ on: !value.on, target: !value.on && target === from ? clampBpm(from + 24) : target })}>
          {value.on ? 'Treppe ist an' : 'Treppe einschalten'}
        </button>
      </div>
      {value.on && (
        <>
          <Steps from={from} to={target} step={value.step} current={current} />
          <Stepper label="Ziel" value={target} by={4} min={20} max={300} onChange={(target) => onChange({ target })} />
          <Stepper label="Stufe" value={value.step} min={1} max={20} onChange={(step) => onChange({ step })} />
          <Stepper label="Alle … Takte" value={value.every} min={1} max={32} onChange={(every) => onChange({ every })} />
        </>
      )}
      <div className="choices">
        <button aria-pressed={value.gap} onClick={() => onChange({ gap: !value.gap })}>
          Jeder 4. Takt schweigt
        </button>
      </div>
      <p className="hint">
        {value.gap ? 'Im stillen Takt zählst du selbst. Kommst du zur nächsten Eins richtig an?' : 'Die Treppe beginnt bei dem Tempo, das im Takt eingestellt ist.'}
      </p>
    </>
  );
}
