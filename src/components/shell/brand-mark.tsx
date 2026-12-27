import {cx} from '@/utils/cx';

/**
 * Ramgarh CSR Connect emblem: PNG institutional logo mark generated for header and favicon parity.
 */
export function BrandMark({size = 28, className, decorative = false}: {size?: number; className?: string; decorative?: boolean}) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src="/logo.png"
      alt={decorative ? '' : 'Ramgarh CSR Connect'}
      width={size}
      height={size}
      aria-hidden={decorative ? true : undefined}
      className={cx('block shrink-0 object-contain', className)}
    />
  );
}
