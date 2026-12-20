import Link from 'next/link';
import {
  RiArrowRightLine,
  RiBuilding2Line,
  RiCheckboxCircleLine,
  RiFileChartLine,
  RiFolder3Line,
  RiGovernmentLine,
  RiHistoryLine,
  RiLock2Line,
  RiSearchEyeLine,
  RiTeamLine,
  RiUser3Line,
} from '@remixicon/react';
import {PortalPanel} from '@/components/ui/common';
import type {Locale} from '@/lib/i18n/config';
import {HOME_LANDING_COPY} from './governance-copy';

const audienceIcons = [RiBuilding2Line, RiGovernmentLine, RiTeamLine, RiUser3Line];
const audienceHrefs = ['/projects', '/login', '/partners', '/reports'];
const trustIcons = [RiLock2Line, RiCheckboxCircleLine, RiHistoryLine, RiFolder3Line, RiSearchEyeLine, RiFileChartLine];

/**
 * Governance & process sections for /about rendered in crisp csr.gov.in PortalPanels.
 */
export function GovernanceSections({locale}: {locale: Locale}) {
  const c = HOME_LANDING_COPY[locale];

  return (
    <div className="flex flex-col gap-8">
      <PortalPanel id="stakeholders" tinted title={c.stakeholders.title} subtitle={c.stakeholders.description}>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {c.stakeholders.items.map((item, index) => (
            <li key={item.title}>
              <article className="flex h-full flex-col gap-1.5 border border-border-button-default bg-background-primary-default p-4 shadow-2xs">
                <span className="font-mono text-caption-1-semibold text-portal-active">0{index + 1}</span>
                <h3 className="text-body-medium font-semibold text-text-primary">{item.title}</h3>
                <p className="text-body-2-regular text-text-secondary">{item.text}</p>
              </article>
            </li>
          ))}
        </ol>
      </PortalPanel>

      <PortalPanel id="process" title={c.process.title} subtitle={c.process.description}>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {c.process.steps.map((step, index) => (
            <li key={step.title}>
              <article className="flex h-full flex-col gap-2 border border-border-button-default bg-background-secondary-default p-4">
                <span className="font-mono text-caption-1-semibold text-portal-active">0{index + 1}</span>
                <h3 className="text-headline-medium text-text-primary">{step.title}</h3>
                <p className="text-body-2-regular text-text-secondary">{step.text}</p>
              </article>
            </li>
          ))}
        </ol>
      </PortalPanel>

      <PortalPanel id="financial-transparency" tinted title={c.finance.title} subtitle={c.finance.description}>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {c.finance.stages.map((stage, index) => (
            <li key={stage.title}>
              <article className="flex h-full flex-col gap-2 border border-border-button-default bg-background-primary-default p-4 shadow-2xs">
                <span className="inline-flex size-8 items-center justify-center border border-border-button-default bg-background-secondary-default font-mono text-caption-1-semibold text-portal-active">
                  0{index + 1}
                </span>
                <h3 className="text-body-medium font-semibold uppercase tracking-wider text-text-primary">{stage.title}</h3>
                <p className="text-body-2-regular text-text-secondary">{stage.text}</p>
              </article>
            </li>
          ))}
        </ol>
      </PortalPanel>

      <PortalPanel id="who-it-serves" title={c.audiences.title}>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {c.audiences.cards.map((card, index) => {
            const Icon = audienceIcons[index];
            return (
              <li key={card.title}>
                <article className="flex h-full flex-col gap-3 border border-border-button-default bg-background-secondary-default p-4">
                  <div className="flex size-9 items-center justify-center border border-border-button-default bg-background-primary-default text-portal-active">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-headline-medium text-text-primary">{card.title}</h3>
                  <p className="flex-1 text-body-2-regular text-text-secondary">{card.text}</p>
                  <Link href={audienceHrefs[index]} className="inline-flex items-center gap-1.5 text-body-medium font-semibold text-portal-active hover:underline">
                    <span>{card.cta}</span>
                    <RiArrowRightLine className="size-4" aria-hidden="true" />
                  </Link>
                </article>
              </li>
            );
          })}
        </ul>
      </PortalPanel>

      <PortalPanel id="accountability" tinted title={c.trust.title} subtitle={c.trust.description}>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {c.trust.features.map((feature, index) => {
            const Icon = trustIcons[index];
            return (
              <li key={feature} className="flex items-center gap-3 border border-border-button-default bg-background-primary-default p-4">
                <Icon className="size-5 shrink-0 text-portal-active" aria-hidden="true" />
                <strong className="text-body-medium text-text-primary">{feature}</strong>
              </li>
            );
          })}
        </ul>
      </PortalPanel>
    </div>
  );
}
