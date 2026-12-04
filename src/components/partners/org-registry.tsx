import 'server-only';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Heading} from '@astryxdesign/core/Heading';
import {listOrganizationsWithStats, type OrgKind} from '@/server/services/org-admin';
import {SECTOR_META, VERIFICATION_LABEL, formatDate} from '@/lib/format';
import type {Sector} from '@/server/db/schema';
import {DemoTag, KpiTile, PageHeader} from '@/components/ui/common';
import {FilterBar} from './filter-bar';
import {Paginator} from './paginator';
import {facetCounts, getMany, getOne, getPage, matchesAny, overlaps, paginate, PAGE_SIZE, textMatch, withParams, type SearchParams} from './params';
import {RankedBars} from '@/components/monitoring/charts';

const BLOCKS = ['Ramgarh', 'Patratu', 'Gola', 'Mandu', 'Chitarpur', 'Dulmi'];
const ORG_TYPE_LABEL: Record<string, string> = {
  CORPORATE: 'Company',
  PSU: 'Public sector undertaking',
  FOUNDATION: 'Corporate foundation',
  NGO: 'NGO / society',
  TRUST: 'Trust',
  SECTION_8_COMPANY: 'Section 8 company',
  OTHER: 'Other',
};

/** Organization registry with deep URL filters, facet counts, KPIs and drill-down. Shared by corporates and agencies. */
export async function OrgRegistry({kind, sp}: {kind: OrgKind; sp: SearchParams}) {
  const base = kind === 'CORPORATE' ? '/admin/corporates' : '/admin/implementing-agencies';
  const all = await listOrganizationsWithStats(kind);
  const f = {
    q: getOne(sp, 'q'),
    verification: getMany(sp, 'verification'),
    type: getMany(sp, 'type'),
    sector: getMany(sp, 'sector'),
    block: getMany(sp, 'block'),
    engagement: getMany(sp, 'engagement'),
  };
  const engagementOf = (o: (typeof all)[number]) => [o.activePartnershipCount > 0 ? 'ACTIVE_PARTNER' : o.partnershipCount > 0 ? 'PAST_PARTNER' : null, o.openInterestCount > 0 ? 'OPEN_INTEREST' : null, o.interestCount === 0 && o.partnershipCount === 0 ? 'NOT_ENGAGED' : null].filter(Boolean) as string[];
  const pass = (o: (typeof all)[number], skip?: keyof typeof f) =>
    (skip === 'q' || textMatch(f.q, o.legalName, o.displayName, o.cin, o.crn, o.csrContactName)) &&
    (skip === 'verification' || matchesAny(o.verificationStatus, f.verification)) &&
    (skip === 'type' || matchesAny(o.organizationType, f.type)) &&
    (skip === 'sector' || overlaps(o.sectorsOfInterest, f.sector)) &&
    (skip === 'block' || overlaps(o.blockPreferences, f.block)) &&
    (skip === 'engagement' || overlaps(engagementOf(o), f.engagement));
  const rows = all.filter((o) => pass(o));
  // Facet counts reflect all other active filters (standard faceted search behaviour).
  const fc = (key: keyof typeof f, pick: (o: (typeof all)[number]) => string | string[] | null) => facetCounts(all.filter((o) => pass(o, key)), pick);
  const vCounts = fc('verification', (o) => o.verificationStatus);
  const tCounts = fc('type', (o) => o.organizationType);
  const sCounts = fc('sector', (o) => o.sectorsOfInterest);
  const bCounts = fc('block', (o) => o.blockPreferences);
  const eCounts = fc('engagement', engagementOf);
  const {items, page, totalItems} = paginate(rows, getPage(sp));

  const verified = rows.filter((o) => o.verificationStatus === 'VERIFIED').length;
  const pending = rows.filter((o) => o.verificationStatus === 'PENDING' || o.verificationStatus === 'IN_REVIEW').length;
  const engaged = rows.filter((o) => o.interestCount + o.partnershipCount > 0).length;
  const sectorDemand = Object.entries(facetCounts(rows, (o) => o.sectorsOfInterest))
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => ({label: SECTOR_META[k as Sector]?.label ?? k, value: v, href: withParams(base, sp, {sector: k})}));

  const noun = kind === 'CORPORATE' ? 'companies' : 'implementing agencies';
  return (
    <VStack gap={5} padding={6}>
      <PageHeader
        title={kind === 'CORPORATE' ? 'Corporate partners' : 'Implementing agencies'}
        description={
          kind === 'CORPORATE'
            ? 'Companies, PSUs and corporate foundations registered on the portal. Registration does not mean verification — due diligence is recorded by the District CSR Cell.'
            : 'NGOs, trusts and Section 8 companies that may implement CSR projects. Portal registration never certifies an agency; check CSR-1 registration and track record.'
        }
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: kind === 'CORPORATE' ? 'Corporates' : 'Implementing agencies'}]}
      />
      <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={3}>
        <KpiTile label={`Registered ${noun}`} value={rows.length} definition="Matching the current filters." />
        <KpiTile label="Verified" value={verified} definition="Due diligence recorded with a source by the district team." />
        <KpiTile label="Pending / under review" value={pending} definition="Awaiting a verification decision." />
        <KpiTile label="Engaged" value={engaged} definition="With at least one expression of interest or partnership." />
      </Grid>
      <FilterBar
        resultCount={rows.length}
        searchLabel="Search name, CIN, CRN or contact"
        facets={[
          {key: 'verification', label: 'Verification', options: Object.entries(VERIFICATION_LABEL).map(([value, m]) => ({value, label: m.label, count: vCounts[value] ?? 0}))},
          {key: 'type', label: 'Organization type', options: Object.entries(ORG_TYPE_LABEL).filter(([k]) => (kind === 'CORPORATE' ? ['CORPORATE', 'PSU', 'FOUNDATION', 'OTHER'] : ['NGO', 'TRUST', 'SECTION_8_COMPANY', 'OTHER']).includes(k)).map(([value, label]) => ({value, label, count: tCounts[value] ?? 0}))},
          {key: 'sector', label: 'Sector interest', options: Object.entries(SECTOR_META).map(([value, m]) => ({value, label: m.label, count: sCounts[value] ?? 0}))},
          {key: 'block', label: 'Block preference', options: BLOCKS.map((b) => ({value: b, label: b, count: bCounts[b] ?? 0}))},
          {
            key: 'engagement',
            label: 'Engagement',
            options: [
              {value: 'ACTIVE_PARTNER', label: 'Active partner', count: eCounts.ACTIVE_PARTNER ?? 0},
              {value: 'PAST_PARTNER', label: 'Past partner', count: eCounts.PAST_PARTNER ?? 0},
              {value: 'OPEN_INTEREST', label: 'Open interest', count: eCounts.OPEN_INTEREST ?? 0},
              {value: 'NOT_ENGAGED', label: 'Not yet engaged', count: eCounts.NOT_ENGAGED ?? 0},
            ],
          },
        ]}
      />
      <VStack gap={4}>
        <Card padding={0}>
          {items.length === 0 ? (
            <EmptyState title={`No ${noun} match these filters`} description="Remove a filter chip or clear all filters." />
          ) : (
            <Table density="balanced" hasHover>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Organization</TableHeaderCell>
                  <TableHeaderCell>Verification</TableHeaderCell>
                  <TableHeaderCell>Sectors</TableHeaderCell>
                  <TableHeaderCell>Interests</TableHeaderCell>
                  <TableHeaderCell>Partnerships</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((o) => {
                  const v = VERIFICATION_LABEL[o.verificationStatus];
                  return (
                    <TableRow key={o.id}>
                      <TableCell>
                        <VStack gap={0.5}>
                          <Link href={`${base}/${o.id}`}>{o.legalName}</Link>
                          <Text type="supporting" size="sm">
                            {ORG_TYPE_LABEL[o.organizationType]}
                            {o.cin ? ` · CIN ${o.cin}` : ''}
                            {o.crn ? ` · CRN ${o.crn}` : ''}
                          </Text>
                          {o.isDemo ? <DemoTag compact /> : null}
                        </VStack>
                      </TableCell>
                      <TableCell>
                        <VStack gap={0.5}>
                          <Badge variant={v.tone} label={v.label} />
                          {o.verifiedAt ? (
                            <Text type="supporting" size="sm">
                              {formatDate(o.verifiedAt)}
                            </Text>
                          ) : null}
                        </VStack>
                      </TableCell>
                      <TableCell>
                        <HStack gap={0.5} wrap="wrap">
                          {o.sectorsOfInterest.slice(0, 3).map((s) => (
                            <Badge key={s} variant={SECTOR_META[s as Sector]?.color ?? 'neutral'} label={SECTOR_META[s as Sector]?.label ?? s} />
                          ))}
                          {o.sectorsOfInterest.length > 3 ? <Text type="supporting">+{o.sectorsOfInterest.length - 3}</Text> : null}
                        </HStack>
                      </TableCell>
                      <TableCell>
                        <Link href={`/admin/partner-interests?org=${o.id}`}>
                          {o.interestCount} ({o.openInterestCount} open)
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Link href={`/admin/partnerships?org=${o.id}`}>
                          {o.partnershipCount} ({o.activePartnershipCount} active)
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>Sector interest</Heading>
            <Text type="supporting" size="sm">
              Count of matching {noun} interested in each sector. Click a bar to filter.
            </Text>
            <RankedBars data={sectorDemand} />
          </VStack>
        </Card>
      </VStack>
      <Paginator page={page} totalItems={totalItems} pageSize={PAGE_SIZE} />
    </VStack>
  );
}
