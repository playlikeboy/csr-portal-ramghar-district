import type {ImgHTMLAttributes} from 'react';
import {artworkSrc} from '@/lib/cover-art';
import {cx} from '@/utils/cx';

export type IllustrationProps = {
  src: string;
  alt?: string;
  width?: number | string;
  height?: number | string;
  className?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
} & Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt' | 'width' | 'height' | 'className' | 'aria-hidden'>;

/**
 * Presentational image helper for public illustration SVGs.
 * Use public URLs such as `/illustrations/badges/nature.svg`.
 */
export function Illustration({
  src,
  alt = '',
  width,
  height,
  className,
  'aria-hidden': ariaHidden,
  ...rest
}: IllustrationProps) {
  const hidden = ariaHidden === true || ariaHidden === 'true' || (ariaHidden !== false && ariaHidden !== 'false' && alt === '');

  return (
    <img
      src={artworkSrc(src)}
      alt={hidden ? '' : alt}
      width={width}
      height={height}
      className={cx('inline-block max-w-full', className)}
      aria-hidden={hidden ? true : undefined}
      draggable={false}
      {...rest}
    />
  );
}
