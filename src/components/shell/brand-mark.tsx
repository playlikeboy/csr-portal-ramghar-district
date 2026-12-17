/**
 * Ramgarh CSR Connect emblem: PNG institutional logo mark generated for header and favicon parity.
 */
export function BrandMark({size = 28}: {size?: number}) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src="/logo.png"
      alt="Ramgarh CSR Connect"
      width={size}
      height={size}
      className="block shrink-0 object-contain"
    />
  );
}
