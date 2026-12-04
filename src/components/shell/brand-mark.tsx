/**
 * Ramgarh CSR Connect product mark: an original abstract emblem (hills over a river, joined by a link ring).
 * Deliberately NOT a government seal or logo — official branding requires written permission.
 */
export function BrandMark({size = 20}: {size?: number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role="img" aria-label="Ramgarh CSR Connect">
      <rect width="32" height="32" rx="8" fill="var(--color-accent)" />
      <path d="M5 21 L12 12 L16 17 L20 11 L27 21 Z" fill="var(--color-on-accent)" opacity="0.95" />
      <path d="M5 24.5 C10 22.5, 14 26.5, 19 24.5 S 25 23, 27 24" stroke="var(--color-on-accent)" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.8" />
      <circle cx="20" cy="8" r="2.4" fill="var(--color-icon-warning, var(--color-accent))" />
    </svg>
  );
}
