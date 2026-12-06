import type {Metadata} from 'next';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Badge} from '@astryxdesign/core/Badge';
import {Link} from '@astryxdesign/core/Link';
import {Button} from '@astryxdesign/core/Button';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {getVerifiedPartnerOrgs, getPublicProjectRows} from '@/server/services/public';
import {SECTOR_META, formatDate} from '@/lib/format';
import type {Sector} from '@/server/db/schema';
import {Band} from '@/components/public/blocks';
import {PageHeader, DemoTag} from '@/components/ui/common';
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
  const sectorLabel = (s: Sector) => (locale === 'hi' ? SECTOR_META[s].hi : SECTOR_META[s].label);
  const projectsOf = (id: string) => rows.filter((r) => r.partnerOrgIds.includes(id));
  const groups = [
    {title: c.csrPartners, kind: 'CORPORATE', items: orgs.filter((o) => o.kind === 'CORPORATE')},
    {title: c.agencies, kind: 'IMPLEMENTING_AGENCY', items: orgs.filter((o) => o.kind === 'IMPLEMENTING_AGENCY')},
  ];

  return (
    <Band padding={6}>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
      <PageHeader
        title={c.title}
        description={c.description}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
        actions={<Button label={c.register} variant="primary" href="/register" />}
      />
      {groups.map((g) => (
        <VStack key={g.kind} gap={3}>
          <Heading level={2}>{g.title}</Heading>
          {g.items.length === 0 ? (
            <Card>
              <EmptyState title={fmt(c.emptyTitle, {group: locale === 'en' ? g.title.toLowerCase() : g.title})} description={c.emptyText} />
            </Card>
          ) : (
            <Grid columns={{minWidth: 320, repeat: 'fill'}} gap={4}>
              {g.items.map((o) => {
                const ps = projectsOf(o.id);
                return (
                  <Card key={o.id} padding={5}>
                    <VStack gap={3}>
                      <HStack hAlign="between" vAlign="start" gap={2}>
                        <VStack gap={0.5}>
                          <Heading level={3}>{o.name}</Heading>
                          <Text type="supporting" size="sm">
                            {typeLabel[o.organizationType] ?? o.organizationType}
                            {o.verifiedAt ? ` · ${fmt(c.verifiedOn, {date: formatDate(o.verifiedAt)})}` : ''}
                          </Text>
                        </VStack>
                        <DemoTag isDemo={o.isDemo} compact />
                      </HStack>
                      {o.experienceSummary ? (
                        <Text as="p" color="secondary" size="sm">
                          {o.experienceSummary}
                        </Text>
                      ) : null}
                      {o.sectors.length > 0 ? (
                        <HStack gap={1} wrap="wrap">
                          {o.sectors.map((s) => (SECTOR_META[s as Sector] ? <Badge key={s} variant={SECTOR_META[s as Sector].color} label={sectorLabel(s as Sector)} /> : null))}
                        </HStack>
                      ) : null}
                      {ps.length > 0 ? (
                        <VStack gap={1}>
                          <Text weight="semibold" size="sm">
                            {fmt(c.projectsCount, {n: ps.length})}
                          </Text>
                          {ps.slice(0, 4).map((p) => (
                            <Link key={p.id} href={`/projects/${p.slug}`}>
                              {p.title}
                            </Link>
                          ))}
                          {ps.length > 4 ? <Link href={`/projects?org=${o.id}`}>{fmt(c.allProjects, {n: ps.length})}</Link> : null}
                        </VStack>
                      ) : (
                        <Text type="supporting" size="sm">
                          {c.noPartnerships}
                        </Text>
                      )}
                      {o.website ? (
                        <Link href={o.website} target="_blank">
                          {c.website}
                        </Link>
                      ) : null}
                    </VStack>
                  </Card>
                );
              })}
            </Grid>
          )}
        </VStack>
      ))}
    </Band>
  );
}
