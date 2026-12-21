/** Die kleine Amsel, die zuhört. Sitzt der Ton, macht sie zufrieden die Augen zu. */
export function ListeningBird({ happy }: { happy: boolean }) {
  return (
    <svg className={happy ? 'listener happy' : 'listener'} viewBox="0 0 80 70" aria-hidden="true">
      <path d="M18 66 C16 50 24 40 38 39 C54 38 62 50 60 66 Z" fill="#16141a" />
      <path d="M22 52 C12 56 6 62 2 68 L22 64 Z" fill="#16141a" />
      <g className="listener-head">
        <path d="M24 30 C23 15 34 7 46 8 C59 9 66 20 64 32 C62 44 52 50 42 49 C31 48 25 41 24 30 Z" fill="#16141a" />
        <path d="M40 9 C38 3 41 0 45 -2 C44 3 46 6 48 8 Z" fill="#16141a" />
        <path d="M61 25 L79 30 L62 37 C59 33 59 29 61 25 Z" fill="#f5b81f" />
        <circle cx="50" cy="24" r="6" fill="#f5b81f" />
        <g className="eye-open">
          <circle cx="50.5" cy="24" r="3.1" fill="#16141a" />
          <circle cx="51.6" cy="22.5" r="1.1" fill="#f8f6ef" />
        </g>
        <path className="eye-happy" d="M46.5 25 Q50 20.5 53.5 25" stroke="#16141a" strokeWidth="1.9" strokeLinecap="round" fill="none" />
      </g>
    </svg>
  );
}
