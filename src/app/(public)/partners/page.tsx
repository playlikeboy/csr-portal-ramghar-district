import type {Metadata} from 'next';
import Link from 'next/link';
import {RiExternalLinkLine} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {getVerifiedPartnerOrgs, getPublicProjectRows} from '@/server/services/public';
import {SECTOR_META, formatDate} from '@/lib/format';
import type {Sector} from '@/server/db/schema';
import {Band, SectorBadge} from '@/components/public/blocks';
import {DemoTag, EmptyStateCard, PageHeader, SurfaceCard} from '@/components/ui/common';
import {fmt, getLocale, getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('partners', '/partners');
}
export const dynamic = 'force-dynamic';

export default async function PartnersPage() {
  const [orgs, rows, t, locale] = await Promise.all([getVerifiedPartnerOrgs(), getPublicProjectRows(), getT(), getLocale()]);
  const c = t.pages.partners;
  const typeLabel = t.orgTypes as Record<string, string>;
  const projectsOf = (id: string) => rows.filter((r) => r.partnerOrgIds.includes(id));
  const groups = [
    {title: c.csrPartners, kind: 'CORPORATE', items: orgs.filter((o) => o.kind === 'CORPORATE')},
    {title: c.agencies, kind: 'IMPLEMENTING_AGENCY', items: orgs.filter((o) => o.kind === 'IMPLEMENTING_AGENCY')},
  ];

  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
      <PageHeader
        title={c.title}
        description={c.description}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
        actions={
          <ButtonLink href="/register" variant="primary" size="small">
            {c.register}
          </ButtonLink>
        }
      />

      {groups.map((g) => (
        <section key={g.kind} className="flex flex-col gap-3">
          <h2 className="text-title-2-semibold text-text-primary">{g.title}</h2>
          {g.items.length === 0 ? (
            <EmptyStateCard
              title={fmt(c.emptyTitle, {group: locale === 'en' ? g.title.toLowerCase() : g.title})}
              description={c.emptyText}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {g.items.map((o) => {
                const ps = projectsOf(o.id);
                return (
                  <SurfaceCard key={o.id}>
                    <div className="flex h-full flex-col gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-headline-medium text-text-primary">{o.name}</h3>
                          <p className="text-caption-1-regular text-text-tertiary">
                            {typeLabel[o.organizationType] ?? o.organizationType}
                            {o.verifiedAt ? ` · ${fmt(c.verifiedOn, {date: formatDate(o.verifiedAt)})}` : ''}
                          </p>
                        </div>
                        <DemoTag isDemo={o.isDemo} compact />
                      </div>
                      {o.experienceSummary ? <p className="text-body-2-regular text-text-secondary">{o.experienceSummary}</p> : null}
                      {o.sectors.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {o.sectors.map((s) => (SECTOR_META[s as Sector] ? <SectorBadge key={s} sector={s as Sector} t={t} /> : null))}
                        </div>
                      ) : null}
                      {ps.length > 0 ? (
                        <div className="flex flex-col gap-1 border-t border-separator-border pt-3">
                          <span className="text-caption-1-semibold text-text-secondary">{fmt(c.projectsCount, {n: ps.length})}</span>
                          {ps.slice(0, 4).map((p) => (
                            <Link key={p.id} href={`/projects/${p.slug}`} className="text-body-2-medium text-accent-600 hover:underline">
                              {p.title}
                            </Link>
                          ))}
                          {ps.length > 4 ? (
                            <Link href={`/projects?org=${o.id}`} className="text-caption-1-medium text-text-secondary hover:underline">
                              {fmt(c.allProjects, {n: ps.length})}
                            </Link>
                          ) : null}
                        </div>
                      ) : (
                        <p className="text-caption-1-regular text-text-tertiary">{c.noPartnerships}</p>
                      )}
                      {o.website ? (
                        <a href={o.website} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1 text-body-2-medium text-accent-600 hover:underline">
                          <span>{c.website}</span>
                          <RiExternalLinkLine className="size-3.5" aria-hidden />
                        </a>
                      ) : null}
                    </div>
                  </SurfaceCard>
                );
              })}
            </div>
          )}
        </section>
      ))}
    </Band>
  );
}
