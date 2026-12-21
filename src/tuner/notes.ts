export type Notation = 'de' | 'int';

const NAMES: Record<Notation, string[]> = {
  de: ['C', 'Cis', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'],
  int: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'],
};

export const REFERENCES = [440, 442, 443];
export const MIN_A4 = 432;
export const MAX_A4 = 448;

export const PROFILES = [
  // `shift`: Halbtöne vom klingenden zum gegriffenen/notierten Ton.
  { id: 'trompete', label: 'Trompete', hint: 'in B', shift: 2 },
  { id: 'gitarre', label: 'Gitarre', hint: 'Saiten', shift: 0 },
  { id: 'c', label: 'Konzert', hint: 'in C', shift: 0 },
  { id: 'es', label: 'Es', hint: 'in Es', shift: -3 },
  { id: 'f', label: 'Horn', hint: 'in F', shift: 7 },
] as const;

export type ProfileId = (typeof PROFILES)[number]['id'];

export const TUNINGS = [
  { id: 'standard', label: 'Standard', strings: [40, 45, 50, 55, 59, 64] },
  { id: 'halbton', label: 'Halbton tiefer', strings: [39, 44, 49, 54, 58, 63] },
  { id: 'dropd', label: 'Drop D', strings: [38, 45, 50, 55, 59, 64] },
  { id: 'dadgad', label: 'DADGAD', strings: [38, 45, 50, 55, 57, 62] },
  { id: 'openg', label: 'Open G', strings: [38, 43, 50, 55, 59, 62] },
];

/** MIDI-Nummer mit Nachkommastellen; 69 ist der Stimmton a'. */
export const hzToMidi = (hz: number, a4: number) => 69 + 12 * Math.log2(hz / a4);
export const midiToHz = (midi: number, a4: number) => a4 * 2 ** ((midi - 69) / 12);

export const noteName = (midi: number, notation: Notation) => NAMES[notation][((midi % 12) + 12) % 12];
/** Wissenschaftliche Oktavzahl: c' ist C4. */
export const octave = (midi: number) => Math.floor(midi / 12) - 1;

export interface Target {
  /** Klingender Zielton. */
  midi: number;
  /** Abweichung vom Zielton in Cent. */
  cents: number;
}

/** Nächster Halbton. */
export function nearestNote(hz: number, a4: number): Target {
  const exact = hzToMidi(hz, a4);
  const midi = Math.round(exact);
  return { midi, cents: (exact - midi) * 100 };
}

/** Nächste Saite, oder die festgehaltene. */
export function nearestString(hz: number, a4: number, strings: number[], locked: number | null) {
  const exact = hzToMidi(hz, a4);
  let index = locked ?? 0;
  if (locked === null) {
    for (let i = 1; i < strings.length; i++) {
      if (Math.abs(exact - strings[i]) < Math.abs(exact - strings[index])) index = i;
    }
  }
  return { index, midi: strings[index], cents: (exact - strings[index]) * 100 };
}

/**
 * Platz im Violinschlüssel: Stufen über der untersten Linie (e'), dazu das Vorzeichen.
 * Gerade Zahlen liegen auf Linien, ungerade dazwischen.
 */
export function staffPosition(writtenMidi: number): { step: number; accidental: '♯' | '♭' | null } {
  const pitchClass = ((writtenMidi % 12) + 12) % 12;
  const letter = [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6][pitchClass];
  const accidental = ({ 1: '♯', 3: '♭', 6: '♯', 8: '♭', 10: '♭' } as const)[pitchClass as 1 | 3 | 6 | 8 | 10] ?? null;
  return { step: octave(writtenMidi) * 7 + letter - 30, accidental };
}
