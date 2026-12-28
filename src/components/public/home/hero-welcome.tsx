import {RiArrowRightLine, RiMapPin2Line} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {Illustration} from '@/components/illustrations';
import type {Locale} from '@/lib/i18n/config';

const COPY = {
  en: {
    place: 'Ramgarh District, Jharkhand',
    headline: 'CSR work across six blocks, in one place.',
    projects: 'Explore projects',
    schemes: 'See schemes',
    map: 'Block map',
  },
  hi: {
    place: 'रामगढ़ ज़िला, झारखंड',
    headline: 'छह प्रखंडों का CSR कार्य, एक ही जगह।',
    projects: 'परियोजनाएँ देखें',
    schemes: 'योजनाएँ देखें',
    map: 'प्रखंड नक्शा',
  },
} as const;

/** Landing banner used until the CSR Cell adds hero photos in the gallery admin. */
export function HeroWelcome({locale, hasProjects}: {locale: Locale; hasProjects: boolean}) {
  const c = COPY[locale];
  return (
    <section
      aria-labelledby="hero-welcome-title"
      className="relative isolate w-full overflow-hidden border-b border-separator-border bg-portal-navy"
    >
      <Illustration
        src="/illustrations/scenes/hero-valley.svg"
        width={1440}
        height={560}
        className="h-52 w-full object-cover object-[72%_100%] sm:h-72 lg:absolute lg:inset-0 lg:-z-10 lg:h-full lg:object-[100%_100%]"
        fetchPriority="high"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 hidden bg-linear-to-r from-portal-navy from-25% via-portal-navy/75 via-45% to-transparent to-65% lg:block" />
      <div className="relative mx-auto flex w-full max-w-[1280px] flex-col justify-center gap-5 px-4 py-9 text-portal-navy-foreground sm:px-6 lg:min-h-[460px] lg:py-16">
        <p className="inline-flex items-center gap-1.5 text-body-2-medium text-portal-navy-foreground/90">
          <RiMapPin2Line className="size-4 shrink-0" aria-hidden />
          {c.place}
        </p>
        <p id="hero-welcome-title" className="max-w-xl font-display text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl lg:max-w-[46%] lg:text-5xl">
          {c.headline}
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={hasProjects ? '/projects' : '/schemes'} variant="secondary" size="medium" trailingIcon={RiArrowRightLine}>
            {hasProjects ? c.projects : c.schemes}
          </ButtonLink>
          <ButtonLink href="/map" variant="primary" size="medium">
            {c.map}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
