import type {Metadata} from 'next';
import Link from 'next/link';
import {Band, ProjectCards, SectorBadge} from '@/components/public/blocks';
import {Illustration, PageDecor} from '@/components/illustrations';
import {EmptyStateCard, PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {UrlPagination} from '@/components/public/url-pagination';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {getLocale, getT} from '@/lib/i18n/server';
import {buildPageMetadata} from '@/lib/seo';
import {parsePublicFilters, searchPublicProjects, PAGE_SIZE} from '@/server/services/public';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/schemes',
    title: locale === 'hi' ? 'CSR योजनाएँ' : 'CSR schemes',
    description: locale === 'hi' ? 'रामगढ़ ज़िले की प्रकाशित CSR योजनाएँ।' : 'Published CSR schemes in Ramgarh district.',
    locale,
  });
}

export default async function SchemesPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const sp = await searchParams;
  const f = parsePublicFilters(sp);
  const [res, t, locale] = await Promise.all([searchPublicProjects(f), getT(), getLocale()]);
  const isHi = locale === 'hi';

  return (
    <Band>
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title={isHi ? 'CSR योजनाएँ' : 'CSR schemes'}
            description={isHi ? 'ज़िले की प्रकाशित योजनाएँ।' : 'Published district schemes.'}
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: isHi ? 'योजनाएँ' : 'Schemes'}]}
            className="min-w-0 flex-1"
          />
          <Illustration
            src="/illustrations/nature/growth-scene.svg"
            alt=""
            aria-hidden
            width={240}
            height={150}
            className="mx-auto hidden h-24 w-auto object-contain lg:block"
          />
        </div>
      </div>

      {res.total === 0 ? (
        <EmptyStateCard
          title={isHi ? 'कोई योजना सूची में नहीं है' : 'No schemes listed'}
          description={isHi ? 'स्वीकृत योजनाएँ यहाँ दिखेंगी।' : 'Approved schemes will appear here.'}
          illustration="growth"
        />
      ) : (
        <>
          <div className="hidden md:block">
            <SimpleTable
              headers={
                isHi
                  ? ['योजना', 'क्षेत्र', 'प्रखंड', 'स्थिति', 'लागत', 'लोग']
                  : ['Scheme', 'Sector', 'Block', 'Status', 'Cost', 'People']
              }
            >
              {res.items.map((p) => (
                <SimpleRow key={p.id}>
                  <SimpleCell>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <Link href={`/projects/${p.slug}`} className="font-medium text-accent-600 hover:underline">
                        {p.title}
                      </Link>
                      <span className="text-caption-1-regular text-text-tertiary">
                        {p.referenceNumber} · {p.departmentName}
                      </span>
                    </div>
                  </SimpleCell>
                  <SimpleCell>
                    <SectorBadge sector={p.sector} t={t} />
                  </SimpleCell>
                  <SimpleCell>{p.blockName}</SimpleCell>
                  <SimpleCell>
                    <ProjectStatusBadge status={p.status} label={t.tax.status[p.status]} />
                  </SimpleCell>
                  <SimpleCell align="end">
                    <span className="font-mono tabular-nums">{formatINRCompact(p.estimatedBudget)}</span>
                  </SimpleCell>
                  <SimpleCell align="end">
                    <span className="font-mono tabular-nums">{formatNumber(p.targetBeneficiaries)}</span>
                  </SimpleCell>
                </SimpleRow>
              ))}
            </SimpleTable>
          </div>
          <div className="md:hidden">
            <ProjectCards projects={res.items} t={t} />
          </div>
          <UrlPagination page={res.page} totalPages={res.totalPages} totalItems={res.total} pageSize={PAGE_SIZE} />
        </>
      )}
    </Band>
  );
}
