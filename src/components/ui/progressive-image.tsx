'use client';

import {useState, type ImgHTMLAttributes} from 'react';
import {Skeleton} from '@/components/base/skeleton/skeleton';
import {cx} from '@/utils/cx';

export interface ProgressiveImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
}

/**
 * Image with a BoardUI shimmer skeleton behind it until load completes, preventing blank flashes.
 */
export function ProgressiveImage({
  wrapperClassName,
  className,
  onLoad,
  onError,
  alt = '',
  ...props
}: ProgressiveImageProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <span className={cx('relative block size-full overflow-hidden', wrapperClassName)}>
      {!loaded ? <Skeleton className="pointer-events-none absolute inset-0 size-full rounded-none" /> : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        {...props}
        alt={alt}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        onError={(e) => {
          setLoaded(true);
          onError?.(e);
        }}
        className={cx(
          'transition-opacity duration-300',
          loaded ? 'opacity-100' : 'opacity-0',
          className,
        )}
      />
    </span>
  );
}
