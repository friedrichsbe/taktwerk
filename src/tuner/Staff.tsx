import { staffPosition } from './notes';

const BOTTOM = 62; // y der untersten Linie
const GAP = 11; // Abstand zweier Linien

/** Der gehörte Ton als Note im Violinschlüssel. */
export function Staff({ written, octaveBelow }: { written: number | null; octaveBelow: boolean }) {
  const note = written === null ? null : staffPosition(written);
  // Sehr hohe und tiefe Töne nicht aus dem Blatt laufen lassen.
  const step = note ? Math.max(-9, Math.min(17, note.step)) : 0;
  const y = BOTTOM - (step * GAP) / 2;
  const ledgers: number[] = [];
  for (let s = -2; s >= step; s -= 2) ledgers.push(s);
  for (let s = 10; s <= step; s += 2) ledgers.push(s);
  const stemUp = step < 4;

  return (
    <svg className="staff" viewBox="0 -28 200 128" role="img" aria-label={note ? 'Note im Violinschlüssel' : 'Leere Notenzeile'}>
      {[0, 1, 2, 3, 4].map((line) => (
        <path key={line} d={`M8 ${BOTTOM - line * GAP} L192 ${BOTTOM - line * GAP + (line % 2 ? 0.4 : -0.3)}`} stroke="currentColor" strokeWidth="1.1" opacity="0.55" />
      ))}
      {/* Violinschlüssel, die Schnecke sitzt auf der g'-Linie */}
      <path
        d="M22 79 C22 85 33 86 34 77 L25 10 C24 -1 33 -9 35 3 C37 15 17 24 14 42 C11 60 23 70 34 67 C46 64 45 46 33 45 C23 44 19 55 27 60"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="24" cy="79" r="3.6" fill="currentColor" />
      {octaveBelow && (
        <text x="29" y="98" fontSize="13" textAnchor="middle" fill="currentColor" fontFamily="var(--title)">
          8
        </text>
      )}

      {note && (
        <g className="note">
          {ledgers.map((s) => (
            <path key={s} d={`M98 ${BOTTOM - (s * GAP) / 2} h28`} stroke="currentColor" strokeWidth="1.4" />
          ))}
          {note.accidental && (
            <text x="90" y={y + (note.accidental === '♭' ? 5 : 7)} fontSize="24" textAnchor="middle" fill="currentColor">
              {note.accidental}
            </text>
          )}
          <ellipse cx="112" cy={y} rx="7.6" ry="5.4" transform={`rotate(-20 112 ${y})`} fill="currentColor" />
          <path d={stemUp ? `M119 ${y - 2} v-33` : `M105 ${y + 2} v33`} stroke="currentColor" strokeWidth="1.8" />
        </g>
      )}
    </svg>
  );
}
