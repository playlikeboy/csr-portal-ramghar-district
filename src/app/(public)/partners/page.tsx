import type {Metadata} from 'next';
import Link from 'next/link';
import {RiExternalLinkLine} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {getVerifiedPartnerOrgs, getPublicProjectRows} from '@/server/services/public';
import {SECTOR_META, formatDate} from '@/lib/format';
import {isDisplayablePartnerName, resolvePartnerLogo, SCRAPED_PARTNER_LOGOS} from '@/lib/partner-logos';
import type {Sector} from '@/server/db/schema';
import {Band, SectorBadge} from '@/components/public/blocks';
import {DemoTag, EmptyStateCard, PageHeader, PortalPanel} from '@/components/ui/common';
import {DEFAULT_LOCALE, fmt} from '@/lib/i18n/config';
import {getStaticT} from '@/lib/i18n/server';
import {staticPublicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  return staticPublicPageMetadata('partners', '/partners');
}

export default async function PartnersPage() {
  const [orgs, rows] = await Promise.all([getVerifiedPartnerOrgs(), getPublicProjectRows()]);
  const locale = DEFAULT_LOCALE;
  const t = getStaticT(locale);
  const c = t.pages.partners;
  const typeLabel = t.orgTypes as Record<string, string>;
  const projectsOf = (id: string) => rows.filter((r) => r.partnerOrgIds.includes(id));

  const cleanOrgs = orgs.filter((o) => isDisplayablePartnerName(o.name) || projectsOf(o.id).length > 0);
  const groups = [
    {title: c.csrPartners, kind: 'CORPORATE', items: cleanOrgs.filter((o) => o.kind === 'CORPORATE')},
    {title: c.agencies, kind: 'IMPLEMENTING_AGENCY', items: cleanOrgs.filter((o) => o.kind === 'IMPLEMENTING_AGENCY')},
  ];

  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
      <PageHeader
        title={c.title}
        description={c.description}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
        actions={
          <ButtonLink href="/contact" variant="primary" size="small">
            {t.footer.initiative.contact}
          </ButtonLink>
        }
      />

      {groups.map((g) => (
        <PortalPanel
          key={g.kind}
          tinted
          title={g.title}
          subtitle={`${g.items.length} ${g.items.length === 1 ? 'organization' : 'organizations'}`}
        >
          {g.items.length === 0 ? (
            <EmptyStateCard
              title={fmt(c.emptyTitle, {group: g.title.toLowerCase()})}
              description={c.emptyText}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {g.items.map((o) => {
                const ps = projectsOf(o.id);
                const matchedLogo = resolvePartnerLogo(o.name) ?? '/logo.png';
                return (
                  <article key={o.id} className="flex h-full flex-col gap-3 border border-border-button-default bg-background-primary-default p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-14 shrink-0 items-center justify-center border border-separator-border bg-portal-logo-surface p-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={matchedLogo} alt={o.name} className="max-h-8 max-w-full object-contain" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-headline-medium text-text-primary">{o.name}</h3>
                          <p className="text-caption-1-regular text-text-tertiary">
                            {typeLabel[o.organizationType] ?? o.organizationType}
                            {o.verifiedAt ? ` · ${fmt(c.verifiedOn, {date: formatDate(o.verifiedAt)})}` : ''}
                          </p>
                        </div>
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
                          <Link key={p.id} href={`/projects/${p.slug}`} className="text-body-2-medium text-portal-active hover:underline">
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
                      <a href={o.website} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1 text-body-2-medium text-portal-active hover:underline">
                        <span>{c.website}</span>
                        <RiExternalLinkLine className="size-3.5" aria-hidden />
                      </a>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </PortalPanel>
      ))}

      <PortalPanel
        title="Major Regional CSR Corporates & Institutional Portals"
        subtitle={`${SCRAPED_PARTNER_LOGOS.length} references`}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SCRAPED_PARTNER_LOGOS.map((item) => {
            const card = (
              <div className="flex h-full items-center gap-3 border border-border-button-default bg-background-secondary-default p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-xs">
                <div className="flex h-11 w-14 shrink-0 items-center justify-center border border-separator-border bg-portal-logo-surface p-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.logoSrc} alt={item.name} className="max-h-8 max-w-full object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-body-2-semibold text-text-primary">{item.name}</div>
                  <div className="truncate text-caption-1-regular text-text-tertiary">
                    {item.subtitleEn}
                  </div>
                </div>
              </div>
            );
            return item.external ? (
              <a key={item.id} href={item.href} target="_blank" rel="noopener noreferrer">
                {card}
              </a>
            ) : (
              <Link key={item.id} href={item.href}>
                {card}
              </Link>
            );
          })}
        </div>
      </PortalPanel>
    </Band>
  );
}
