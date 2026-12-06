export function PropertyIcon({ index }: { index: number }) {
  const paths = [
    "M4 21V5l10-2v18M14 9h6v12M2 21h20M8 8h2m-2 4h2m-2 4h2m7-3h1m-1 4h1",
    "M3 11l9-8 9 8M5 10v11h14V10M10 21v-7h4v7",
    "M3 21V9h6V4h6v5h6v12M1 21h22M6 13v1m0 3v1m6-10v1m0 3v1m0 3v5m6-8v1m0 3v1",
  ];
  return (
    <svg className="property-icon" width="32" height="32" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[index]} />
    </svg>
  );
}
