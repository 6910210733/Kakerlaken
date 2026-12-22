/** Wax seals as avatars. Symbols on purpose, not creatures: those would be mistaken for a claim. */
const SEALS: { color: string; path: string }[] = [
  { color: '#8c2f2f', path: 'M12 5a3.4 3.4 0 0 0-1.2 6.6V19h2.6v-1.6h2v-2h-2v-3.8A3.4 3.4 0 0 0 12 5Zm0 2.1a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6Z' },
  { color: '#2f5d6b', path: 'M5.5 16.5 4.6 8l4 3L12 6l3.4 5 4-3-.9 8.5ZM6 18h12v1.6H6Z' },
  { color: '#5b3f7a', path: 'M15.8 4.8A7.6 7.6 0 1 0 19.4 15 6.4 6.4 0 0 1 15.8 4.8Z' },
  { color: '#7a5a1f', path: 'M12 3.6c1.8 2 2.2 3 2.2 4a2.2 2.2 0 0 1-4.4 0c0-1 .4-2 2.2-4ZM9.6 11h4.8v7H9.6ZM7.6 18.6h8.8v1.6H7.6Z' },
  { color: '#3f6340', path: 'M6.5 5h11c0 4.5-1.7 7.3-4.6 7.9V17h2.6v2h-7v-2h2.6v-4.1C8.2 12.3 6.5 9.5 6.5 5Z' },
  { color: '#66404d', path: 'M12 3.8 13.7 13h2.8v1.7h-3.4V17a1.9 1.9 0 1 1-2.2 0v-2.3H7.5V13h2.8Z' },
  { color: '#4c5a7d', path: 'M12 6.5c4 0 7 3 8.5 5.5C19 14.5 16 17.5 12 17.5S5 14.5 3.5 12C5 9.5 8 6.5 12 6.5Zm0 2.2a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6Zm0 1.8a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z' },
  { color: '#8a4a24', path: 'M8 4.5h8v3l-3 4.5 3 4.5v3H8v-3l3-4.5-3-4.5Zm1.8 1.6v.9L12 10.3 14.2 7v-.9Z' },
];

export function Seal({ index, className = '' }: { index: number; className?: string }) {
  const seal = SEALS[index % SEALS.length]!;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path fill={seal.color} d="M12 .8c1.7 0 2.2 1.2 3.7 1.5 1.5.4 2.8-.2 3.9 1 1.2 1.3.4 2.5 1 4 .5 1.4 1.8 2 2 3.7.2 1.8-1 2.5-1.4 4-.4 1.4.2 2.8-1.1 4-1.3 1.1-2.5.5-4 1.1-1.4.6-2.2 2.2-4 2.2s-2.5-1.3-4-1.7c-1.5-.4-2.8.1-4-1.1C2.9 18.3 3.5 17 3 15.6 2.5 14.2 1.2 13.5 1.2 12c0-1.7 1.2-2.4 1.7-3.8.5-1.5 0-2.9 1.2-4.1C5.3 3 6.6 3.3 8 2.7 9.5 2.2 10.3.8 12 .8Z" />
      <circle cx="12" cy="12" r="8.9" fill="#0003" stroke="#fff3" strokeWidth=".5" />
      <path fill="#f0dcb4" fillRule="evenodd" d={seal.path} transform="translate(1.8 1.8) scale(.85)" />
    </svg>
  );
}
