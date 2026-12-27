import {cx} from '@/utils/cx';
import {Illustration} from '@/components/illustrations/illustration';

export const EMPTY_SCENE_SRC = {
  cityscape: '/illustrations/scenes/empty-board.svg',
  growth: '/illustrations/scenes/empty-sprout.svg',
} as const;

export type EmptyIllustrationScene = keyof typeof EMPTY_SCENE_SRC;

export type EmptyIllustrationProps = {
  scene?: EmptyIllustrationScene;
  src?: string;
  alt?: string;
  className?: string;
  width?: number;
  height?: number;
};

/** Empty-state artwork. Defaults to the empty board; pass `scene="growth"` for the sprout scene. */
export function EmptyIllustration({
  scene = 'cityscape',
  src,
  alt = '',
  className,
  width = 320,
  height = 200,
}: EmptyIllustrationProps) {
  const resolved = src ?? EMPTY_SCENE_SRC[scene];
  const decorative = alt === '';

  return (
    <Illustration
      src={resolved}
      alt={alt}
      width={width}
      height={height}
      aria-hidden={decorative ? true : undefined}
      className={cx('mx-auto h-auto w-full max-w-sm object-contain', className)}
    />
  );
}
