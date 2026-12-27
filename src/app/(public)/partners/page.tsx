import type {Metadata} from 'next';
import {ButtonLink} from '@/components/base/buttons/button';
import {getVerifiedPartnerOrgs, getPublicProjectRows} from '@/server/services/public';
import {isDisplayablePartnerName, resolvePartnerLogo} from '@/lib/partner-logos';
import {getPublicPartnerPortals} from '@/server/services/home-showcase';
import {Band} from '@/components/public/blocks';
import {Illustration, PageDecor} from '@/components/illustrations';
import {PartnersDirectory} from '@/components/public/partners-directory';
import {PartnershipPathInfographic} from '@/components/public/infographics';
import {PageHeader} from '@/components/ui/common';
import {getLocale, getT} from '@/lib/i18n/server';
import {staticPublicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  return staticPublicPageMetadata('partners', '/partners');
}

export default async function PartnersPage() {
  const [orgs, rows, partnerPortals, locale, t] = await Promise.all([
    getVerifiedPartnerOrgs(),
    getPublicProjectRows(),
    getPublicPartnerPortals(),
    getLocale(),
    getT(),
  ]);
  const logos = partnerPortals.map((item) => ({
    id: item.id,
    name: item.name,
    logoSrc: item.logoSrc,
    subtitleEn: item.subtitleEn,
    subtitleHi: item.subtitleHi,
    href: item.href,
    external: item.external,
  }));
  const c = t.pages.partners;
  const typeLabel = t.orgTypes as Record<string, string>;
  const projectsOf = (id: string) => rows.filter((r) => r.partnerOrgIds.includes(id));

  const cleanOrgs = orgs.filter((o) => isDisplayablePartnerName(o.name) || projectsOf(o.id).length > 0);
  const toCard = (o: (typeof cleanOrgs)[number]) => ({
    id: o.id,
    name: o.name,
    kind: o.kind,
    organizationType: o.organizationType,
    verifiedAt: o.verifiedAt ? new Date(o.verifiedAt).toISOString() : null,
    experienceSummary: o.experienceSummary,
    sectors: o.sectors ?? [],
    website: o.website,
    isDemo: o.isDemo,
    logoSrc: resolvePartnerLogo(o.name) ?? '/logo.png',
    projects: projectsOf(o.id).map((p) => ({id: p.id, slug: p.slug, title: p.title})),
  });
  const groups = [
    {title: c.csrPartners, kind: 'CORPORATE', items: cleanOrgs.filter((o) => o.kind === 'CORPORATE').map(toCard)},
    {title: c.agencies, kind: 'IMPLEMENTING_AGENCY', items: cleanOrgs.filter((o) => o.kind === 'IMPLEMENTING_AGENCY').map(toCard)},
  ];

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
            actions={
              <ButtonLink href="/contact" variant="primary" size="small">
                {t.footer.initiative.contact}
              </ButtonLink>
            }
          />
          <Illustration
            src="/illustrations/city/handshake.svg"
            alt=""
            aria-hidden
            width={96}
            height={96}
            className="mx-auto h-16 w-auto object-contain lg:h-20"
          />
        </div>
      </div>
      <PartnershipPathInfographic locale={locale} />
      <PartnersDirectory
        groups={groups}
        logos={logos}
        typeLabel={typeLabel}
        emptyTitle={c.emptyTitle}
        emptyText={c.emptyText}
        copy={{
          verifiedOn: c.verifiedOn,
          projectsCount: c.projectsCount,
          allProjects: c.allProjects,
          noPartnerships: c.noPartnerships,
          website: c.website,
          logosTitle: 'Major Regional CSR Corporates & Institutional Portals',
          logosSubtitle: `${logos.length} references`,
        }}
      />
    </Band>
  );
}
