import {cx} from '@/utils/cx';
import {Illustration} from '@/components/illustrations/illustration';

const DEFAULT_CORNERS = {
  topLeft: '/illustrations/city/paper-plane.svg',
  topRight: '/illustrations/city/lightbulb.svg',
  bottomLeft: '/illustrations/nature/trees.svg',
  bottomRight: '/illustrations/city/gear.svg',
} as const;

/** Tall hills for the foot of a whole page, and a low strip for a page heading. */
const PAGE_WASH = '/illustrations/city/background-wash.svg';
const HEADER_STRIP = '/illustrations/city/header-strip.svg';

export type PageDecorCorners = {
  topLeft?: string | false;
  topRight?: string | false;
  bottomLeft?: string | false;
  bottomRight?: string | false;
};

export type PageDecorProps = {
  className?: string;
  washSrc?: string;
  corners?: boolean | PageDecorCorners;
};

/**
 * Decorative page backdrop. Hidden from assistive tech and click-through.
 * Parent should be `relative` so this layer can fill the section.
 */
export function PageDecor({
  className,
  washSrc,
  corners = true,
}: PageDecorProps) {
  const cornerSrcs: PageDecorCorners | null =
    corners === false ? null : corners === true ? DEFAULT_CORNERS : {...DEFAULT_CORNERS, ...corners};

  if (cornerSrcs === null) {
    return (
      <div aria-hidden="true" className={cx('pointer-events-none absolute inset-0 overflow-hidden', className)}>
        <Illustration src={washSrc ?? HEADER_STRIP} width={1440} height={160} className="absolute inset-x-0 bottom-0 h-full w-full object-cover object-bottom" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cx('pointer-events-none absolute inset-0 overflow-hidden', className)}
    >
      <Illustration
        src={washSrc ?? PAGE_WASH}
        alt=""
        aria-hidden
        width={1440}
        height={480}
        className="absolute inset-x-0 bottom-0 h-56 w-full object-cover object-bottom sm:h-72"
      />
      {cornerSrcs?.topLeft ? (
        <Illustration
          src={cornerSrcs.topLeft}
          alt=""
          aria-hidden
          width={56}
          height={56}
          className="absolute left-4 top-4 h-12 w-12 opacity-70 sm:left-6 sm:top-6 sm:h-14 sm:w-14"
        />
      ) : null}
      {cornerSrcs?.topRight ? (
        <Illustration
          src={cornerSrcs.topRight}
          alt=""
          aria-hidden
          width={56}
          height={56}
          className="absolute right-4 top-4 h-12 w-12 opacity-70 sm:right-6 sm:top-6 sm:h-14 sm:w-14"
        />
      ) : null}
      {cornerSrcs?.bottomLeft ? (
        <Illustration
          src={cornerSrcs.bottomLeft}
          alt=""
          aria-hidden
          width={56}
          height={56}
          className="absolute bottom-4 left-4 h-12 w-12 opacity-70 sm:bottom-6 sm:left-6 sm:h-14 sm:w-14"
        />
      ) : null}
      {cornerSrcs?.bottomRight ? (
        <Illustration
          src={cornerSrcs.bottomRight}
          alt=""
          aria-hidden
          width={56}
          height={56}
          className="absolute bottom-4 right-4 h-12 w-12 opacity-70 sm:bottom-6 sm:right-6 sm:h-14 sm:w-14"
        />
      ) : null}
    </div>
  );
}
