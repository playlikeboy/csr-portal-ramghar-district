import Link from 'next/link';
import {
  RiArrowRightLine,
  RiBuilding2Line,
  RiCheckboxCircleLine,
  RiCoinsLine,
  RiFileChartLine,
  RiFolder3Line,
  RiGovernmentLine,
  RiHistoryLine,
  RiLock2Line,
  RiSearchEyeLine,
  RiTeamLine,
  RiUser3Line,
} from '@remixicon/react';
import {HOME_LANDING_COPY} from '@/components/public/home/home-landing-copy';
import type {Locale} from '@/lib/i18n/config';

const audienceIcons = [RiBuilding2Line, RiGovernmentLine, RiTeamLine, RiUser3Line];
const audienceHrefs = ['/projects', '/login', '/register', '/reports'];
const trustIcons = [RiLock2Line, RiCheckboxCircleLine, RiHistoryLine, RiFolder3Line, RiSearchEyeLine, RiFileChartLine];

/**
 * Governance & process sections moved from the home landing page to /about:
 * A Clear Process, Financial Transparency, Who It Serves, and Accountability By Design.
 */
export function GovernanceSections({locale}: {locale: Locale}) {
  const c = HOME_LANDING_COPY[locale];

  return (
    <div className="flex flex-col gap-10">
      {/* A Clear Process */}
      <section id="process" aria-labelledby="process-title" className="scroll-mt-20 flex flex-col gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-6 sm:p-8">
        <header className="flex max-w-2xl flex-col gap-2">
          <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.process.eyebrow}</p>
          <h2 id="process-title" className="text-title-1-semibold text-text-primary">
            {c.process.title}
          </h2>
          <p className="text-body-regular text-text-secondary">{c.process.description}</p>
        </header>
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {c.process.steps.map((step, index) => (
            <li key={step.title}>
              <article className="flex h-full flex-col gap-2 rounded-3xl border border-border-button-default bg-background-secondary-default p-5">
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
      </section>

      {/* Financial Transparency */}
      <section
        id="financial-transparency"
        aria-labelledby="finance-title"
        className="scroll-mt-20 flex flex-col gap-6 rounded-3xl border border-border-button-default bg-background-secondary-default p-6 sm:p-8"
      >
        <header className="flex max-w-2xl flex-col gap-2">
          <p className="text-caption-1-semibold uppercase tracking-widest text-status-orange-text">{c.finance.eyebrow}</p>
          <h2 id="finance-title" className="text-title-1-semibold text-text-primary">
            {c.finance.title}
          </h2>
          <p className="text-body-regular text-text-secondary">{c.finance.description}</p>
        </header>
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {c.finance.stages.map((stage, index) => (
            <li key={stage.title}>
              <article className="flex h-full flex-col gap-2.5 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-2xs">
                <span className="inline-flex size-10 items-center justify-center rounded-full border border-border-button-default bg-background-secondary-default font-mono text-caption-1-semibold text-accent-600">
                  0{index + 1}
                </span>
                <h3 className="text-body-medium font-semibold uppercase tracking-wider text-text-primary">{stage.title}</h3>
                <p className="text-body-2-regular text-text-secondary">{stage.text}</p>
              </article>
            </li>
          ))}
        </ol>
        <aside className="flex items-start gap-2.5 rounded-2xl border border-border-button-default bg-background-primary-default px-4 py-3 text-body-2-regular text-text-secondary">
          <RiCoinsLine className="mt-0.5 size-4.5 shrink-0 text-status-orange-text" aria-hidden="true" />
          <p>{c.finance.note}</p>
        </aside>
      </section>

      {/* Who It Serves */}
      <section id="who-it-serves" aria-labelledby="audience-title" className="scroll-mt-20 flex flex-col gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-6 sm:p-8">
        <header className="flex flex-col gap-2">
          <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.audiences.eyebrow}</p>
          <h2 id="audience-title" className="text-title-1-semibold text-text-primary">
            {c.audiences.title}
          </h2>
        </header>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {c.audiences.cards.map((card, index) => {
            const Icon = audienceIcons[index];
            return (
              <li key={card.title}>
                <article className="flex h-full flex-col gap-3 rounded-3xl border border-border-button-default bg-background-secondary-default p-5">
                  <div className="flex size-10 items-center justify-center rounded-2xl bg-background-primary-default text-accent-600">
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
      </section>

      {/* Accountability By Design */}
      <section
        id="accountability"
        aria-labelledby="trust-title"
        className="scroll-mt-20 flex flex-col gap-6 rounded-3xl border border-border-button-default bg-background-secondary-default p-6 sm:p-8"
      >
        <header className="flex max-w-2xl flex-col gap-2">
          <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.trust.eyebrow}</p>
          <h2 id="trust-title" className="text-title-1-semibold text-text-primary">
            {c.trust.title}
          </h2>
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
      </section>
    </div>
  );
}
