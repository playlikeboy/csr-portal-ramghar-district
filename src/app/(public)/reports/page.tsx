import type {Metadata} from 'next';
import {ButtonLink} from '@/components/base/buttons/button';
import {Band} from '@/components/public/blocks';
import {PageHeader, PortalPanel} from '@/components/ui/common';
import {getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('reports', '/reports');
}
export const dynamic = 'force-dynamic';

const FORMATS = [
  {key: 'pdf', label: 'PDF'},
  {key: 'xlsx', label: 'Excel'},
  {key: 'csv', label: 'CSV'},
] as const;

export default async function ReportsPage() {
  const t = await getT();
  const c = t.pages.reports;
  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
      <PageHeader title={c.title} description={c.description} breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {c.list.map((r) => (
          <PortalPanel key={r.key} title={r.title}>
            <div className="flex flex-col gap-3">
              <p className="text-body-regular text-text-secondary">{r.description}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {FORMATS.map((f) => (
                  <ButtonLink
                    key={f.key}
                    href={`/api/reports/public?report=${r.key}&format=${f.key}`}
                    variant={f.key === 'pdf' ? 'primary' : 'secondary'}
                    size="small"
                  >
                    {f.label}
                  </ButtonLink>
                ))}
              </div>
            </div>
          </PortalPanel>
        ))}
      </div>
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
