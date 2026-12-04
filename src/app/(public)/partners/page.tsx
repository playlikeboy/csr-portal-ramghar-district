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

export const metadata: Metadata = {title: 'Partners'};
export const dynamic = 'force-dynamic';

const TYPE_LABEL: Record<string, string> = {
  CORPORATE: 'Company',
  PSU: 'Public sector undertaking',
  FOUNDATION: 'Corporate foundation',
  NGO: 'NGO',
  TRUST: 'Trust',
  SECTION_8_COMPANY: 'Section 8 company',
  OTHER: 'Organization',
};

export default async function PartnersPage() {
  const [orgs, rows] = await Promise.all([getVerifiedPartnerOrgs(), getPublicProjectRows()]);
  const projectsOf = (id: string) => rows.filter((r) => r.partnerOrgIds.includes(id));
  const groups = [
    {title: 'CSR partners', kind: 'CORPORATE', items: orgs.filter((o) => o.kind === 'CORPORATE')},
    {title: 'Implementing agencies', kind: 'IMPLEMENTING_AGENCY', items: orgs.filter((o) => o.kind === 'IMPLEMENTING_AGENCY')},
  ];

  return (
    <Band padding={6}>
      <PageHeader
        title="Partners"
        description="Organizations verified by the District CSR Cell. Verification confirms identity and registration documents; it is not an endorsement or a rating."
        breadcrumbs={[{label: 'Home', href: '/'}, {label: 'Partners'}]}
        actions={<Button label="Register your organization" variant="primary" href="/register" />}
      />
      {groups.map((g) => (
        <VStack key={g.kind} gap={3}>
          <Heading level={2}>{g.title}</Heading>
          {g.items.length === 0 ? (
            <Card>
              <EmptyState title={`No verified ${g.title.toLowerCase()} yet`} description="Verified organizations appear here after the District CSR Cell completes its checks." />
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
                            {TYPE_LABEL[o.organizationType] ?? o.organizationType}
                            {o.verifiedAt ? ` · verified ${formatDate(o.verifiedAt)}` : ''}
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
                          {o.sectors.map((s) => (SECTOR_META[s as Sector] ? <Badge key={s} variant={SECTOR_META[s as Sector].color} label={SECTOR_META[s as Sector].label} /> : null))}
                        </HStack>
                      ) : null}
                      {ps.length > 0 ? (
                        <VStack gap={1}>
                          <Text weight="semibold" size="sm">
                            Projects ({ps.length})
                          </Text>
                          {ps.slice(0, 4).map((p) => (
                            <Link key={p.id} href={`/projects/${p.slug}`}>
                              {p.title}
                            </Link>
                          ))}
                          {ps.length > 4 ? <Link href={`/projects?org=${o.id}`}>All {ps.length} projects →</Link> : null}
                        </VStack>
                      ) : (
                        <Text type="supporting" size="sm">
                          No recorded partnerships yet.
                        </Text>
                      )}
                      {o.website ? (
                        <Link href={o.website} target="_blank">
                          Website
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
