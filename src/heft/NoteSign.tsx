const NAMES = ['', 'Achtel', 'Viertel', 'Halbe', 'Ganze'];

/** Eine Note: je länger geübt, desto länger ihr Wert. */
export function NoteSign({ value }: { value: 1 | 2 | 3 | 4 }) {
  const open = value >= 3;
  return (
    <svg className="note-sign" viewBox="0 0 24 32" role="img" aria-label={`${NAMES[value]} Note`}>
      <ellipse
        cx={value === 4 ? 12 : 9}
        cy="25"
        rx={value === 4 ? 8 : 6.5}
        ry="4.8"
        transform={`rotate(-18 ${value === 4 ? 12 : 9} 25)`}
        fill={open ? 'none' : 'currentColor'}
        stroke="currentColor"
        strokeWidth={open ? 2.6 : 1}
      />
      {value < 4 && <path d="M14.8 23.5 L14.8 3" stroke="currentColor" strokeWidth="2" fill="none" />}
      {value === 1 && <path d="M14.8 3 C16 9 24 10 20 19 C21 12 17 11 14.8 10 Z" fill="currentColor" />}
    </svg>
  );
}
