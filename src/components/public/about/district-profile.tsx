import {RiArrowRightLine, RiExternalLinkLine} from '@remixicon/react';
import {DistrictOutlineMap} from '@/components/map/district-outline-map';
import {PortalPanel} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {
  BLOCK_OFFICERS,
  DC_ROLES,
  DISTRICT_HISTORY,
  DISTRICT_OFFICERS,
  DISTRICT_SOURCES,
  PROFILE_CHECKED_ON,
} from '@/lib/district-profile';
import type {Locale} from '@/lib/i18n/config';

const COPY = {
  en: {
    history: 'History of Ramgarh',
    map: 'District map',
    mapLabel: 'Map of Ramgarh district and its six blocks',
    setup: 'How the district is run',
    setupText: 'The Deputy Commissioner heads the district, and acts as:',
    chain: ['Collectorate', 'Subdivision', 'Six blocks'],
    officers: 'Who’s who',
    block: 'Block',
    bdo: 'Block Development Officer',
    co: 'Circle Officer',
    source: 'Source',
    asOn: 'As listed on the district website on',
    contact: 'Phone and email',
  },
  hi: {
    history: 'रामगढ़ का इतिहास',
    map: 'ज़िले का नक्शा',
    mapLabel: 'रामगढ़ ज़िला और उसके छह प्रखंडों का नक्शा',
    setup: 'ज़िला प्रशासन',
    setupText: 'उपायुक्त ज़िला प्रशासन के प्रमुख हैं। वे इन भूमिकाओं में काम करते हैं:',
    chain: ['समाहरणालय', 'अनुमंडल', 'छह प्रखंड'],
    officers: 'कौन क्या है',
    block: 'प्रखंड',
    bdo: 'प्रखंड विकास पदाधिकारी',
    co: 'अंचल अधिकारी',
    source: 'स्रोत',
    asOn: 'ज़िला वेबसाइट के अनुसार, दिनांक',
    contact: 'फ़ोन और ईमेल',
  },
} as const;

function SourceLink({href, label}: {href: string; label: string}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-caption-1-medium text-portal-panel-header-text underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      {label}
      <RiExternalLinkLine className="size-3.5" aria-hidden />
    </a>
  );
}

function History({locale}: {locale: Locale}) {
  const c = COPY[locale];
  return (
    <PortalPanel title={c.history} action={<SourceLink href={DISTRICT_SOURCES.history} label="ramgarh.nic.in" />} className="h-full">
      <ol className="relative flex flex-col gap-5 before:absolute before:inset-y-2 before:start-[5px] before:w-0.5 before:bg-portal-active/30">
        {DISTRICT_HISTORY.map((event) => (
          <li key={event.year.en} className="relative flex flex-col gap-0.5 ps-7">
            <span aria-hidden className="absolute start-0 top-1.5 size-3 border-2 border-portal-active bg-background-primary-default" />
            <span className="font-display text-title-3-semibold text-portal-kpi-accent">{event.year[locale]}</span>
            <span className="text-body-regular text-text-secondary">{event.text[locale]}</span>
          </li>
        ))}
      </ol>
    </PortalPanel>
  );
}

function Setup({locale}: {locale: Locale}) {
  const c = COPY[locale];
  return (
    <PortalPanel tinted title={c.setup} action={<SourceLink href={DISTRICT_SOURCES.setup} label="ramgarh.nic.in" />}>
      <div className="flex flex-col gap-4">
        <p className="text-body-regular text-text-secondary">{c.setupText}</p>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DC_ROLES.map((role) => (
            <li key={role.post.en} className="flex flex-col gap-1 border border-border-button-default border-t-2 border-t-portal-panel-header bg-background-primary-default p-4">
              <span className="text-caption-1-medium text-portal-kpi-accent">{role.work[locale]}</span>
              <span className="text-body-medium text-text-primary">{role.post[locale]}</span>
            </li>
          ))}
        </ul>
        <ol className="flex flex-wrap items-center gap-2">
          {c.chain.map((step, i) => (
            <li key={step} className="inline-flex items-center gap-2">
              {i > 0 ? <RiArrowRightLine className="size-4 text-portal-active rtl:rotate-180" aria-hidden /> : null}
              <span className="bg-portal-navy px-3 py-1.5 text-body-2-medium text-portal-navy-foreground">{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </PortalPanel>
  );
}

function Officers({locale}: {locale: Locale}) {
  const c = COPY[locale];
  const checkedOn = new Date(`${PROFILE_CHECKED_ON}T00:00:00Z`).toLocaleDateString(locale === 'hi' ? 'hi-IN' : 'en-IN', {dateStyle: 'long', timeZone: 'UTC'});
  return (
    <PortalPanel title={c.officers} subtitle={`${c.asOn} ${checkedOn}`} action={<SourceLink href={DISTRICT_SOURCES.officers} label={c.contact} />}>
      <div className="flex flex-col gap-5">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DISTRICT_OFFICERS.map((officer) => (
            <li key={officer.name} className="flex flex-col gap-0.5 border-s-2 border-portal-active bg-portal-surface-tint px-4 py-3">
              <span lang="en" className="text-body-medium text-text-primary">
                {officer.name}
              </span>
              <span className="text-body-2-regular text-text-secondary">{officer.post[locale]}</span>
            </li>
          ))}
        </ul>
        <SimpleTable headers={[c.block, c.bdo, c.co]}>
          {BLOCK_OFFICERS.map((row) => (
            <SimpleRow key={row.block}>
              <SimpleCell>
                <span className="text-body-medium text-text-primary">{locale === 'hi' ? row.blockHi : row.block}</span>
              </SimpleCell>
              <SimpleCell>
                <span lang="en">{row.developmentOfficer}</span>
              </SimpleCell>
              <SimpleCell>
                <span lang="en">{row.circleOfficer}</span>
              </SimpleCell>
            </SimpleRow>
          ))}
        </SimpleTable>
      </div>
    </PortalPanel>
  );
}

/** History, map, administration and officers of the district, from the official district website. */
export function DistrictProfile({locale}: {locale: Locale}) {
  const c = COPY[locale];
  const names = Object.fromEntries(BLOCK_OFFICERS.map((row) => [row.block, locale === 'hi' ? row.blockHi : row.block]));
  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <History locale={locale} />
        <PortalPanel title={c.map} action={<SourceLink href={DISTRICT_SOURCES.map} label="ramgarh.nic.in" />} className="h-full">
          <DistrictOutlineMap label={c.mapLabel} names={names} />
          <p className="pt-3 text-end text-caption-1-regular text-text-tertiary">{locale === 'hi' ? 'सीमाएँ: © OpenStreetMap योगदानकर्ता' : 'Boundaries: © OpenStreetMap contributors'}</p>
        </PortalPanel>
      </div>
      <Setup locale={locale} />
      <Officers locale={locale} />
    </>
  );
}
