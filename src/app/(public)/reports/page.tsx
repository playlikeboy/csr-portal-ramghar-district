import type {Metadata} from 'next';
import {RiBracesLine, RiMapPin2Line} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {Band} from '@/components/public/blocks';
import {Illustration, PageDecor} from '@/components/illustrations';
import {ReportDownloadButton} from '@/components/public/report-download-button';
import {PageHeader, PortalPanel} from '@/components/ui/common';
import {FinanceTrailInfographic} from '@/components/public/infographics';
import {DEFAULT_LOCALE} from '@/lib/i18n/config';
import {getStaticT} from '@/lib/i18n/server';
import {staticPublicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export const revalidate = 300;

export function generateMetadata(): Metadata {
  return staticPublicPageMetadata('reports', '/reports');
}

const FORMATS = [
  {key: 'pdf', label: 'PDF'},
  {key: 'xlsx', label: 'Excel'},
  {key: 'csv', label: 'CSV'},
] as const;

export default function ReportsPage() {
  const locale = DEFAULT_LOCALE;
  const t = getStaticT(locale);
  const c = t.pages.reports;
  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title={c.title}
            description={c.description}
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
            className="min-w-0 flex-1"
          />
          <Illustration
            src="/illustrations/scenes/reports-files.svg"
            alt=""
            aria-hidden
            width={240}
            height={158}
            className="mx-auto hidden h-24 w-auto object-contain lg:block"
          />
        </div>
      </div>
      <FinanceTrailInfographic locale={locale} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {c.list.map((r) => (
          <PortalPanel key={r.key} title={r.title}>
            <div className="flex flex-col gap-3">
              <p className="text-body-regular text-text-secondary">{r.description}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {FORMATS.map((f) => (
                  <ReportDownloadButton
                    key={f.key}
                    href={`/api/reports/public?report=${r.key}&format=${f.key}`}
                    variant={f.key === 'pdf' ? 'primary' : 'secondary'}
                    label={f.label}
                  />
                ))}
              </div>
            </div>
          </PortalPanel>
        ))}
      </div>
      <PortalPanel title={c.openData.title}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-body-regular text-text-secondary">{c.openData.text}</p>
          <div className="flex shrink-0 flex-wrap gap-2">
            <ButtonLink href="/api/open-data/projects" target="_blank" rel="noopener" variant="secondary" size="small" leadingIcon={RiBracesLine}>
              JSON
            </ButtonLink>
            <ButtonLink href="/api/open-data/projects?format=geojson" target="_blank" rel="noopener" variant="secondary" size="small" leadingIcon={RiMapPin2Line}>
              GeoJSON
            </ButtonLink>
          </div>
        </div>
      </PortalPanel>
      <PortalPanel tinted title={c.includedTitle}>
        <div className="flex flex-col gap-3">
          <ul className="flex flex-col gap-2 border-s-2 border-separator-border ps-4">
            <li>
              <div className="text-body-medium text-text-primary">{c.included}</div>
              <div className="text-body-2-regular text-text-secondary">{c.includedText}</div>
            </li>
            <li>
              <div className="text-body-medium text-text-primary">{c.notIncluded}</div>
              <div className="text-body-2-regular text-text-secondary">{c.notIncludedText}</div>
            </li>
            <li>
              <div className="text-body-medium text-text-primary">{c.filtered}</div>
              <div className="text-body-2-regular text-text-secondary">{c.filteredText}</div>
            </li>
          </ul>
          <p className="text-caption-1-regular text-text-tertiary">{c.nationalNote}</p>
        </div>
      </PortalPanel>
    </Band>
  );
}
