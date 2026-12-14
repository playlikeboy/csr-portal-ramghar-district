import Image from 'next/image';
import Link from 'next/link';
import {
  RiArrowRightLine,
  RiFileList3Line,
  RiLineChartLine,
  RiMapPin2Line,
  RiSearchEyeLine,
  RiShakeHandsLine,
} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {Chip} from '@/components/base/badges/chip';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {SECTORS} from '@/server/db/schema';
import type {PublicProjectRow, getPublicStats} from '@/server/services/public';
import type {Dict} from '@/lib/i18n/dictionaries';
import type {Locale} from '@/lib/i18n/config';
import {localizePoints} from '@/app/(public)/projects/facets';
import {HeroSlider} from './hero-slider';
import {CsrExpenditureSummary} from './csr-expenditure-summary';
import {PartnerLogosStrip, type VerifiedPartnerOrg} from './partner-logos-strip';
import {HOME_LANDING_COPY} from './home-landing-copy';
import {GALLERY_SLIDES} from './gallery-slides';

type HomeStats = Awaited<ReturnType<typeof getPublicStats>>;

const opportunityIcons = [RiFileList3Line, RiShakeHandsLine, RiLineChartLine];

export function HomeLanding({
  rows,
  stats,
  partners = [],
  partnerProjectCounts = {},
  t,
  locale,
}: {
  rows: PublicProjectRow[];
  stats: HomeStats;
  partners?: VerifiedPartnerOrg[];
  partnerProjectCounts?: Record<string, number>;
  t: Dict;
  locale: Locale;
}) {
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
      {/* Hero + Full-Width Image Slider (csr.gov.in style) */}
      <section aria-labelledby="home-title" className="px-4 pt-8 pb-10 sm:px-6 sm:pt-10 sm:pb-12">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-7">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <header className="flex max-w-2xl flex-col gap-3">
              <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.eyebrow}</p>
              <h1 id="home-title" className="text-3xl font-semibold tracking-tight text-text-primary sm:text-5xl">
                {c.headline}
              </h1>
              <p className="text-body-regular leading-relaxed text-text-secondary sm:text-headline-regular">
                {c.intro}
              </p>
            </header>

            <div className="flex flex-col items-start gap-3 lg:items-end">
              <nav aria-label="Primary actions" className="flex flex-wrap items-center gap-2.5">
                <ButtonLink href="/projects" variant="primary">
                  <span className="inline-flex items-center gap-1.5">
                    <span>{c.explore}</span>
                    <RiArrowRightLine className="size-4 shrink-0" aria-hidden="true" />
                  </span>
                </ButtonLink>
                <ButtonLink href="/about#process" variant="secondary">
                  {c.how}
                </ButtonLink>
                <ButtonLink href="/register" variant="secondary">
                  {t.header.becomePartner}
                </ButtonLink>
              </nav>
              <p className="inline-flex items-center gap-2 text-body-2-medium text-text-tertiary">
                <RiMapPin2Line className="size-4 shrink-0 text-accent-600" aria-hidden="true" />
                <span>{isHi ? 'छह प्रखंड · नौ क्षेत्र · एक जुड़ा हुआ मंच' : 'Six blocks · nine focus sectors · one connected platform'}</span>
              </p>
            </div>
          </div>

          <HeroSlider slides={GALLERY_SLIDES} />
        </div>
      </section>

      {/* CSR Expenditure : Summary */}
      <CsrExpenditureSummary rows={rows} stats={stats} t={t} locale={locale} />

      {/* CSR Partners & Implementing Agencies Logos */}
      <PartnerLogosStrip partners={partners} projectCounts={partnerProjectCounts} t={t} locale={locale} />

      {/* Scope */}
      <section aria-labelledby="scope-title" className="border-t border-separator-border bg-background-secondary-default px-4 py-12 sm:px-6">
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
      <section aria-labelledby="opportunity-title" className="border-t border-separator-border bg-background-primary-default px-4 py-12 sm:px-6">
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
            <ButtonLink href="/projects" variant="secondary">
              <span className="inline-flex items-center gap-1.5">
                <span>{c.projects.all}</span>
                <RiArrowRightLine className="size-4 shrink-0" aria-hidden="true" />
              </span>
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

      {/* FAQ */}
      <section aria-labelledby="faq-title" className="border-t border-separator-border bg-background-primary-default px-4 py-12 sm:px-6">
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
            <ButtonLink href="https://ramgarh.tokrie.in/" target="_blank" rel="noreferrer" variant="secondary">
              <span className="inline-flex items-center gap-1.5">
                <span>{c.tokrie.cta}</span>
                <RiArrowRightLine className="size-4 shrink-0" aria-hidden="true" />
              </span>
            </ButtonLink>
          </article>
        </div>
      </section>

      <section aria-labelledby="home-final-title" className="border-t border-separator-border bg-background-primary-default px-4 py-14 text-center sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4">
          <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.close.eyebrow}</p>
          <h2 id="home-final-title" className="text-title-1-semibold text-text-primary">{c.close.title}</h2>
          <p className="text-body-regular text-text-secondary">{c.close.description}</p>
          <nav aria-label={isHi ? 'अंतिम कार्य' : 'Next steps'} className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <ButtonLink href="/concept" variant="secondary">
              {c.close.concept}
            </ButtonLink>
            <ButtonLink href="/contact" variant="primary">
              <span className="inline-flex items-center gap-1.5">
                <span>{c.close.pilot}</span>
                <RiArrowRightLine className="size-4 shrink-0" aria-hidden="true" />
              </span>
            </ButtonLink>
          </nav>
        </div>
      </section>
    </article>
  );
}
