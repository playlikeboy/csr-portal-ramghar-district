import Image from 'next/image';
import Link from 'next/link';
import {
  RiArrowRightLine,
  RiBuilding2Line,
  RiCheckboxCircleLine,
  RiCoinsLine,
  RiFileChartLine,
  RiFileList3Line,
  RiFolder3Line,
  RiGovernmentLine,
  RiHistoryLine,
  RiLeafLine,
  RiLineChartLine,
  RiLock2Line,
  RiMapPin2Line,
  RiSearchEyeLine,
  RiShakeHandsLine,
  RiTeamLine,
  RiUser3Line,
} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {Chip} from '@/components/base/badges/chip';
import {Carousel, CarouselItem} from '@/components/base/carousel/carousel';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {SECTORS} from '@/server/db/schema';
import type {PublicProjectRow, getPublicStats} from '@/server/services/public';
import type {Dict} from '@/lib/i18n/dictionaries';
import type {Locale} from '@/lib/i18n/config';
import {localizePoints} from '@/app/(public)/projects/facets';
import {HOME_LANDING_COPY} from './home-landing-copy';
import {GALLERY_SLIDES} from './gallery-slides';

type HomeStats = Awaited<ReturnType<typeof getPublicStats>>;

const opportunityIcons = [RiFileList3Line, RiShakeHandsLine, RiLineChartLine];
const audienceIcons = [RiBuilding2Line, RiGovernmentLine, RiTeamLine, RiUser3Line];
const trustIcons = [RiLock2Line, RiCheckboxCircleLine, RiHistoryLine, RiFolder3Line, RiSearchEyeLine, RiFileChartLine];
const audienceHrefs = ['/projects', '/login', '/register', '/reports'];

export function HomeLanding({rows, stats, t, locale}: {rows: PublicProjectRow[]; stats: HomeStats; t: Dict; locale: Locale}) {
  const c = HOME_LANDING_COPY[locale];
  const isHi = locale === 'hi';
  const projects = [...rows]
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
    .slice(0, 3);
  const mapPoints = localizePoints(
    toMapPoints(rows.map((project) => ({...project, meta: project.isDemo ? c.projects.demoTitle : undefined}))),
    t,
  );

  return (
    <article className="flex flex-col">
      {/* Hero */}
      <section aria-labelledby="home-title" className="px-4 py-10 sm:px-6 sm:py-16">
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <header className="flex flex-col gap-5 lg:col-span-6">
            <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.eyebrow}</p>
            <h1 id="home-title" className="text-4xl font-semibold tracking-tight text-text-primary sm:text-5xl">
              {c.headline}
            </h1>
            <p className="max-w-xl text-body-regular leading-relaxed text-text-secondary sm:text-headline-regular">
              {c.intro}
            </p>
            <nav aria-label="Primary actions" className="flex flex-wrap items-center gap-3 pt-1">
              <ButtonLink href="/projects" variant="primary" trailingIcon={RiArrowRightLine}>
                {c.explore}
              </ButtonLink>
              <ButtonLink href="/#process" variant="secondary">
                {c.how}
              </ButtonLink>
            </nav>
            <p className="inline-flex items-center gap-2 text-body-2-medium text-text-tertiary">
              <RiMapPin2Line className="size-4 shrink-0 text-accent-600" aria-hidden="true" />
              <span>{isHi ? 'छह प्रखंड · नौ क्षेत्र · एक जुड़ा हुआ मंच' : 'Six blocks · nine focus sectors · one connected platform'}</span>
            </p>
          </header>

          <section aria-label={isHi ? 'रामगढ़ ज़िले के दृश्यों की तस्वीरें' : 'Ramgarh district photo gallery'} className="relative lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-sm">
              <Carousel
                aria-label={isHi ? 'रामगढ़ ज़िले के स्थान' : 'Places in Ramgarh district'}
                controlLabels={{
                  previous: isHi ? 'पिछली तस्वीर' : 'Previous photo',
                  next: isHi ? 'अगली तस्वीर' : 'Next photo',
                  goToSlide: (position) => (isHi ? `तस्वीर ${position} पर जाएँ` : `Go to photo ${position}`),
                  slidePosition: (position, total) => (isHi ? `${total} में से तस्वीर ${position}` : `Photo ${position} of ${total}`),
                }}
              >
                {GALLERY_SLIDES.map((slide, index) => (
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
            </div>
            <aside
              aria-label={isHi ? 'प्रस्तावित ज़िला मंच' : 'Proposed district platform'}
              className="mt-3 flex items-center gap-3 rounded-2xl border border-border-button-default bg-background-primary-default px-4 py-3 shadow-sm sm:absolute sm:start-4 sm:top-4 sm:z-10 sm:mt-0"
            >
              <RiLeafLine className="size-5 shrink-0 text-accent-600" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="text-caption-1-regular text-text-tertiary">{isHi ? 'रामगढ़ के लिए' : 'Built around'}</span>
                <strong className="text-body-medium font-semibold text-text-primary">{isHi ? 'रामगढ़' : 'Ramgarh'}</strong>
              </div>
            </aside>
          </section>
        </div>
      </section>

      {/* Scope */}
      <section aria-labelledby="scope-title" className="border-y border-separator-border bg-background-secondary-default px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
          <header className="flex max-w-2xl flex-col gap-2">
            <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.scope.eyebrow}</p>
            <h2 id="scope-title" className="text-title-1-semibold text-text-primary">{c.scope.title}</h2>
            <p className="text-body-regular text-text-secondary">{c.scope.description}</p>
          </header>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <li className="flex flex-col gap-1.5 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <strong className="font-mono text-title-1-semibold text-text-primary tabular-nums">{formatNumber(stats.byBlock.length)}</strong>
              <h3 className="text-headline-medium text-text-primary">{c.scope.blocks}</h3>
              <p className="text-body-2-regular text-text-secondary">{c.scope.blocksDetail}</p>
            </li>
            <li className="flex flex-col gap-1.5 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <strong className="font-mono text-title-1-semibold text-text-primary tabular-nums">{formatNumber(stats.bySector.length)}</strong>
              <h3 className="text-headline-medium text-text-primary">{c.scope.sectors}</h3>
              <p className="text-body-2-regular text-text-secondary">{c.scope.sectorsDetail}</p>
            </li>
            <li className="flex flex-col gap-1.5 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <strong className="font-mono text-title-1-semibold text-text-primary">HI / EN</strong>
              <h3 className="text-headline-medium text-text-primary">{c.scope.languages}</h3>
              <p className="text-body-2-regular text-text-secondary">{c.scope.languagesDetail}</p>
            </li>
            <li className="flex flex-col gap-1.5 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <strong className="font-mono text-title-1-semibold text-text-primary">01 → 06</strong>
              <h3 className="text-headline-medium text-text-primary">{c.scope.tracking}</h3>
              <p className="text-body-2-regular text-text-secondary">{c.scope.trackingDetail}</p>
            </li>
          </ul>
          <p className="text-caption-1-regular text-text-tertiary">{c.scope.note}</p>
        </div>
      </section>

      {/* Opportunity */}
      <section aria-labelledby="opportunity-title" className="px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
          <header className="flex max-w-2xl flex-col gap-2">
            <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.opportunity.eyebrow}</p>
            <h2 id="opportunity-title" className="text-title-1-semibold text-text-primary">{c.opportunity.title}</h2>
            <p className="text-body-regular text-text-secondary">{c.opportunity.description}</p>
          </header>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {c.opportunity.cards.map((card, index) => {
              const Icon = opportunityIcons[index];
              return (
                <li key={card.title}>
                  <article className="flex h-full flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
                    <div className="flex size-10 items-center justify-center rounded-2xl bg-background-secondary-default text-accent-600">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-headline-medium text-text-primary">{card.title}</h3>
                    <p className="text-body-regular text-text-secondary">{card.text}</p>
                  </article>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Projects + Map */}
      <section id="projects" aria-labelledby="projects-title" className="border-t border-separator-border bg-background-secondary-default px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6">
          <header className="flex max-w-2xl flex-col gap-2">
            <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.projects.eyebrow}</p>
            <h2 id="projects-title" className="text-title-1-semibold text-text-primary">{c.projects.title}</h2>
            <p className="text-body-regular text-text-secondary">{c.projects.description}</p>
          </header>

          <aside className="flex items-start gap-2.5 rounded-2xl border border-border-button-default bg-background-primary-default px-4 py-3 text-body-2-regular text-text-secondary">
            <RiSearchEyeLine className="mt-0.5 size-4.5 shrink-0 text-status-orange-text" aria-hidden="true" />
            <p>{c.projects.illustrative}</p>
          </aside>

          <div className="flex flex-col gap-4">
            <nav aria-label={c.projects.blockFilters} className="flex flex-col gap-2">
              <h3 className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">{c.projects.blockFilters}</h3>
              <ul className="flex flex-wrap gap-2">
                {stats.byBlock.map((block) => (
                  <li key={block.id}>
                    <Link href={`/projects?block=${encodeURIComponent(block.name)}`}>
                      <Chip color="soft" variant="caption">{isHi ? block.nameHi ?? block.name : block.name}</Chip>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label={c.projects.sectorFilters} className="flex flex-col gap-2">
              <h3 className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">{c.projects.sectorFilters}</h3>
              <ul className="flex flex-wrap gap-2">
                {SECTORS.map((sector) => (
                  <li key={sector}>
                    <Link href={`/projects?sector=${sector}`}>
                      <Chip color="soft" variant="caption">{t.tax.sectors[sector].label}</Chip>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {projects.length > 0 ? (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {projects.map((project) => (
                <li key={project.id} className="min-w-0">
                  <article className="flex h-full flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
                    <header className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-caption-1-semibold uppercase tracking-wide text-accent-600">
                          {t.tax.sectors[project.sector].label}
                        </span>
                        {project.isDemo ? (
                          <Chip color="orange" variant="caption" title={c.projects.demoTitle}>
                            {c.projects.demo}
                          </Chip>
                        ) : null}
                      </div>
                      <h3 className="text-headline-medium text-text-primary">
                        <Link href={`/projects/${project.slug}`} className="hover:text-accent-600 hover:underline">
                          {project.title}
                        </Link>
                      </h3>
                      {project.isDemo ? <p className="text-caption-1-regular text-text-tertiary">{c.projects.demoTitle}</p> : null}
                    </header>
                    <p className="line-clamp-3 text-body-2-regular text-text-secondary">{project.needStatement}</p>
                    <div>
                      <Chip color="blue" variant="caption">{t.tax.status[project.status]}</Chip>
                    </div>
                    <dl className="mt-auto grid gap-2 border-y border-separator-border py-3 text-body-2-regular">
                      <div className="flex justify-between gap-2">
                        <dt className="text-text-tertiary">{c.projects.location}</dt>
                        <dd className="font-medium text-text-primary">{isHi ? project.blockNameHi ?? project.blockName : project.blockName}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-text-tertiary">{c.projects.cost}</dt>
                        <dd className="font-mono font-semibold text-text-primary tabular-nums">{formatINRCompact(project.estimatedBudget)}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-text-tertiary">{c.projects.people}</dt>
                        <dd className="font-mono font-semibold text-text-primary tabular-nums">{formatNumber(project.targetBeneficiaries)}</dd>
                      </div>
                    </dl>
                    <Link
                      href={`/projects/${project.slug}`}
                      className="inline-flex items-center gap-1.5 text-body-medium font-semibold text-accent-600 hover:underline"
                    >
                      <span>{c.projects.details}</span>
                      <RiArrowRightLine className="size-4" aria-hidden="true" />
                    </Link>
                  </article>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body-regular text-text-secondary">{c.projects.empty}</p>
          )}

          <div>
            <ButtonLink href="/projects" variant="secondary" trailingIcon={RiArrowRightLine}>
              {c.projects.all}
            </ButtonLink>
          </div>

          <section aria-labelledby="map-title" className="mt-4 flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
            <header className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{isHi ? 'स्थान और संदर्भ' : 'LOCATION & CONTEXT'}</p>
                <h3 id="map-title" className="text-title-3-semibold text-text-primary">{c.projects.mapTitle}</h3>
              </div>
              <Link href="/map" className="inline-flex items-center gap-1.5 text-body-medium font-semibold text-accent-600 hover:underline">
                <span>{isHi ? 'पूरा नक्शा खोलें' : 'Open district map'}</span>
                <RiArrowRightLine className="size-4" aria-hidden="true" />
              </Link>
            </header>
            <DistrictMap
              points={mapPoints}
              blocks={stats.byBlock.map((block) => ({name: block.name, nameHi: block.nameHi, lat: block.lat, lng: block.lng, count: block.projects}))}
              height={420}
            />
            <p className="text-caption-1-regular text-text-tertiary">{c.projects.mapNote}</p>
          </section>
        </div>
      </section>

      {/* Process */}
      <section id="process" aria-labelledby="process-title" className="px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
          <header className="flex max-w-2xl flex-col gap-2">
            <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.process.eyebrow}</p>
            <h2 id="process-title" className="text-title-1-semibold text-text-primary">{c.process.title}</h2>
            <p className="text-body-regular text-text-secondary">{c.process.description}</p>
          </header>
          <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {c.process.steps.map((step, index) => (
              <li key={step.title}>
                <article className="flex h-full flex-col gap-2 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
                  <span className="font-mono text-caption-1-semibold text-accent-600">0{index + 1}</span>
                  <h3 className="text-headline-medium text-text-primary">{step.title}</h3>
                  <p className="text-body-2-regular text-text-secondary">{step.text}</p>
                </article>
              </li>
            ))}
          </ol>
          <aside className="flex items-start gap-2.5 rounded-2xl border border-border-button-default bg-background-secondary-default px-4 py-3 text-body-2-regular text-text-secondary">
            <RiCheckboxCircleLine className="mt-0.5 size-4.5 shrink-0 text-status-lime-text" aria-hidden="true" />
            <p>{c.process.note}</p>
          </aside>
        </div>
      </section>

      {/* Finance Governance */}
      <section aria-labelledby="finance-title" className="border-y border-separator-border bg-neutral-950 px-4 py-12 text-white sm:px-6">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
          <header className="flex max-w-2xl flex-col gap-2">
            <p className="text-caption-1-semibold uppercase tracking-widest text-orange-300">{c.finance.eyebrow}</p>
            <h2 id="finance-title" className="text-title-1-semibold text-white">{c.finance.title}</h2>
            <p className="text-body-regular text-white/75">{c.finance.description}</p>
          </header>
          <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {c.finance.stages.map((stage, index) => (
              <li key={stage.title}>
                <article className="flex h-full flex-col gap-2 rounded-3xl border border-white/15 bg-white/5 p-5">
                  <span className="inline-flex size-10 items-center justify-center rounded-full border border-white/25 font-mono text-caption-1-semibold text-orange-300">
                    0{index + 1}
                  </span>
                  <h3 className="text-body-medium font-semibold uppercase tracking-wider text-white">{stage.title}</h3>
                  <p className="text-body-2-regular text-white/75">{stage.text}</p>
                </article>
              </li>
            ))}
          </ol>
          <aside className="flex items-start gap-2.5 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-body-2-regular text-white">
            <RiCoinsLine className="mt-0.5 size-4.5 shrink-0 text-orange-300" aria-hidden="true" />
            <p>{c.finance.note}</p>
          </aside>
        </div>
      </section>

      {/* Audiences */}
      <section aria-labelledby="audience-title" className="px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
          <header className="flex flex-col gap-2">
            <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.audiences.eyebrow}</p>
            <h2 id="audience-title" className="text-title-1-semibold text-text-primary">{c.audiences.title}</h2>
          </header>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {c.audiences.cards.map((card, index) => {
              const Icon = audienceIcons[index];
              return (
                <li key={card.title}>
                  <article className="flex h-full flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
                    <div className="flex size-10 items-center justify-center rounded-2xl bg-background-secondary-default text-accent-600">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-headline-medium text-text-primary">{card.title}</h3>
                    <p className="flex-1 text-body-2-regular text-text-secondary">{card.text}</p>
                    <Link href={audienceHrefs[index]} className="inline-flex items-center gap-1.5 text-body-medium font-semibold text-accent-600 hover:underline">
                      <span>{card.cta}</span>
                      <RiArrowRightLine className="size-4" aria-hidden="true" />
                    </Link>
                  </article>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Trust */}
      <section aria-labelledby="trust-title" className="border-y border-separator-border bg-background-secondary-default px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
          <header className="flex max-w-2xl flex-col gap-2">
            <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.trust.eyebrow}</p>
            <h2 id="trust-title" className="text-title-1-semibold text-text-primary">{c.trust.title}</h2>
            <p className="text-body-regular text-text-secondary">{c.trust.description}</p>
          </header>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {c.trust.features.map((feature, index) => {
              const Icon = trustIcons[index];
              return (
                <li key={feature} className="flex items-center gap-3 rounded-2xl border border-border-button-default bg-background-primary-default p-4">
                  <Icon className="size-5 shrink-0 text-accent-600" aria-hidden="true" />
                  <strong className="text-body-medium text-text-primary">{feature}</strong>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-title" className="px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-[900px] flex-col gap-6">
          <header className="flex flex-col gap-2">
            <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.faq.eyebrow}</p>
            <h2 id="faq-title" className="text-title-1-semibold text-text-primary">{c.faq.title}</h2>
          </header>
          <Accordion variant="separated">
            {c.faq.items.map((item) => (
              <AccordionItem key={item.question} id={item.question} title={item.question}>
                <p className="text-body-regular text-text-secondary">{item.answer}</p>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Tokrie & Close */}
      <section aria-labelledby="tokrie-title" className="border-t border-separator-border bg-background-secondary-default px-4 py-12 sm:px-6">
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <figure className="relative aspect-[1.4] overflow-hidden rounded-3xl border border-border-button-default lg:col-span-5">
            <Link href="https://ramgarh.tokrie.in/" target="_blank" rel="noreferrer" aria-label={c.tokrie.cta}>
              <Image
                src="/gallery/ramgarh-hills.webp"
                alt={c.tokrie.photoAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
            </Link>
            <figcaption className="absolute inset-x-3 bottom-2 z-10 rounded-lg bg-black/60 px-2.5 py-1 text-caption-1-regular text-white">
              <Link href="https://commons.wikimedia.org/wiki/File:A_View_of_Vally_between_Ramgarh_and_Chutupallu.jpg" target="_blank" rel="noreferrer" className="underline">
                {c.tokrie.photoCredit}
              </Link>
            </figcaption>
          </figure>
          <article className="flex flex-col items-start gap-4 lg:col-span-7">
            <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.tokrie.eyebrow}</p>
            <h2 id="tokrie-title" className="text-title-1-semibold text-text-primary">{c.tokrie.title}</h2>
            <p className="text-body-regular text-text-secondary">{c.tokrie.description}</p>
            <ButtonLink href="https://ramgarh.tokrie.in/" target="_blank" rel="noreferrer" variant="secondary" trailingIcon={RiArrowRightLine}>
              {c.tokrie.cta}
            </ButtonLink>
          </article>
        </div>
      </section>

      <section aria-labelledby="home-final-title" className="px-4 py-14 text-center sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4">
          <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.close.eyebrow}</p>
          <h2 id="home-final-title" className="text-title-1-semibold text-text-primary">{c.close.title}</h2>
          <p className="text-body-regular text-text-secondary">{c.close.description}</p>
          <nav aria-label={isHi ? 'अंतिम कार्य' : 'Next steps'} className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <ButtonLink href="/concept" variant="secondary">
              {c.close.concept}
            </ButtonLink>
            <ButtonLink href="/contact" variant="primary" trailingIcon={RiArrowRightLine}>
              {c.close.pilot}
            </ButtonLink>
          </nav>
        </div>
      </section>
    </article>
  );
}
