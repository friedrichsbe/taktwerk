import type { Instrument } from './model';

export const INSTRUMENTS: { id: Instrument; label: string }[] = [
  { id: 'trompete', label: 'Trompete' },
  { id: 'gitarre', label: 'Gitarre' },
  { id: 'andere', label: 'Andere' },
];

/** Kleine Scherenschnitte: Trompete, Gitarre, Note. */
export function InstrumentIcon({ instrument }: { instrument: Instrument }) {
  return (
    <svg className={`instrument ${instrument}`} viewBox="0 0 32 32" aria-hidden="true">
      {instrument === 'trompete' && (
        <>
          <path d="M3 14 L19 13.5 L29 7 L30 25 L19 18.5 L3 18 Z" />
          <path d="M8 9 h3 v5 h-3 Z M13 9 h3 v5 h-3 Z M8 18 L19 18 L18 23 L9 23 Z M10 20 L17 20 L16.5 21 L10.5 21 Z" fillRule="evenodd" />
        </>
      )}
      {instrument === 'gitarre' && (
        <>
          <path d="M12 14 C16 12 17 17 21 17 C27 18 27 29 18 30 C10 31 2 27 3 21 C4 16 9 16 12 14 Z M13 21 a3 3 0 1 0 0.1 0 Z" fillRule="evenodd" />
          <path d="M15 16 L27 3 L30 6 L18 19 Z" />
        </>
      )}
      {instrument === 'andere' && <path d="M12 5 L27 2 L27 22 C27 28 18 29 18 25 C18 22 22 21 24 22 L24 9 L15 11 L15 26 C15 31 5 32 5 28 C5 25 9 24 12 25 Z" />}
    </svg>
  );
}
