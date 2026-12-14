/**
 * Ramgarh CSR Connect emblem: Patratu hills, Damodar river wave, and sunrise beacon
 * framed in an architectural rounded squircle using BoardUI accent tokens.
 */
export function BrandMark({size = 28}: {size?: number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" role="img" aria-label="Ramgarh CSR Connect">
      <rect width="36" height="36" rx="10" fill="var(--color-accent-600)" />
      <rect x="2.25" y="2.25" width="31.5" height="31.5" rx="8.25" stroke="white" strokeOpacity="0.22" strokeWidth="1" />
      <circle cx="24.5" cy="10.5" r="3" fill="#FDB022" />
      <path d="M6.5 23.5 L14 13.5 L18.5 19 L22.5 14 L29.5 23.5 Z" fill="white" fillOpacity="0.96" />
      <path
        d="M6.5 27 C10.8 24.8, 14.5 29, 18.5 27 C22.5 25, 25.8 28.4, 29.5 26.5"
        stroke="white"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
    </svg>
  );
}
