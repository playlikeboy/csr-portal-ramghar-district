'use client';

import Image from 'next/image';
import Link from 'next/link';
import {Carousel, CarouselItem} from '@/components/base/carousel/carousel';
import type {GallerySlide} from './gallery-slides';

export function HomeCarousel({slides, isHi}: {slides: readonly GallerySlide[]; isHi: boolean}) {
  return (
    <Carousel
      aria-label={isHi ? 'रामगढ़ ज़िले के स्थान' : 'Places in Ramgarh district'}
      controlLabels={{
        previous: isHi ? 'पिछली तस्वीर' : 'Previous photo',
        next: isHi ? 'अगली तस्वीर' : 'Next photo',
        goToSlide: (position) => (isHi ? `तस्वीर ${position} पर जाएँ` : `Go to photo ${position}`),
        slidePosition: (position, total) => (isHi ? `${total} में से तस्वीर ${position}` : `Photo ${position} of ${total}`),
      }}
    >
      {slides.map((slide, index) => (
        <CarouselItem key={slide.src}>
          <figure className="relative aspect-[1.12] w-full overflow-hidden bg-background-secondary-default">
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              priority={index === 0}
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center"
            />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-black/75 to-transparent" />
            <figcaption className="absolute inset-x-5 bottom-11 z-10 flex flex-col gap-0.5 text-white">
              <strong className="text-body-medium font-semibold">{slide.place}</strong>
              <span className="text-caption-1-regular text-white/80">
                <Link href={slide.sourceUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                  {isHi ? `फ़ोटो ${slide.author}` : `Photo ${slide.author}`}
                </Link>
                {' · '}
                <Link href={slide.licenseUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                  {slide.license}
                </Link>
              </span>
            </figcaption>
          </figure>
        </CarouselItem>
      ))}
    </Carousel>
  );
}
