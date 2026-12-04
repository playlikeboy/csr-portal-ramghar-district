import type {Metadata} from 'next';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {listPartnerships} from '@/server/services/partnerships';
import {SECTOR_META, formatDate, formatINRCompact} from '@/lib/format';
import type {Sector} from '@/server/db/schema';
import {DemoTag, KpiTile, PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {FilterBar} from '@/components/partners/filter-bar';
import {Paginator} from '@/components/partners/paginator';
import {facetCounts, getMany, getOne, getPage, matchesAny, overlaps, paginate, PAGE_SIZE, textMatch, withParams, type SearchParams} from '@/components/partners/params';
import {RankedBars} from '@/components/monitoring/charts';

export const metadata: Metadata = {title: 'Partnerships'};

const TONE = {DRAFT: 'neutral', ACTIVE: 'success', COMPLETED: 'info', TERMINATED: 'error'} as const;
const SCHEDULE: Record<string, string> = {MONTHLY: 'Monthly', QUARTERLY: 'Quarterly', HALF_YEARLY: 'Half-yearly', ANNUAL: 'Annual'};

export default async function PartnershipsPage({searchParams}: {searchParams: Promise<SearchParams>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'partnership.view_all'});
  const sp = await searchParams;
  const base = '/admin/partnerships';
  const all = await listPartnerships();
  const f = {q: getOne(sp, 'q'), status: getMany(sp, 'status'), sector: getMany(sp, 'sector'), block: getMany(sp, 'block'), org: getMany(sp, 'org'), schedule: getMany(sp, 'schedule')};
  const pass = (r: (typeof all)[number], skip?: keyof typeof f) =>
    (skip === 'q' || textMatch(f.q, r.agreementReference, r.projectTitle, r.projectRef, ...r.parties.map((p) => p.orgName))) &&
    (skip === 'status' || matchesAny(r.status, f.status)) &&
    (skip === 'sector' || matchesAny(r.sector, f.sector)) &&
    (skip === 'block' || matchesAny(r.blockName, f.block)) &&
    (skip === 'org' || overlaps(r.parties.map((p) => p.orgId), f.org)) &&
    (skip === 'schedule' || matchesAny(r.reportingSchedule, f.schedule));
  const rows = all.filter((r) => pass(r));
  const fc = (k: keyof typeof f, pick: (r: (typeof all)[number]) => string | string[] | null) => facetCounts(all.filter((r) => pass(r, k)), pick);
  const stC = fc('status', (r) => r.status);
  const secC = fc('sector', (r) => r.sector);
  const bC = fc('block', (r) => r.blockName);
  const oC = fc('org', (r) => r.parties.map((p) => p.orgId));
  const schC = fc('schedule', (r) => r.reportingSchedule);
  const orgs = [...new Map(all.flatMap((r) => r.parties.map((p) => [p.orgId, p.orgName] as const))).entries()];
  const blocks = [...new Set(all.map((r) => r.blockName))].sort();
  const {items, page, totalItems} = paginate(rows, getPage(sp));
  const active = rows.filter((r) => r.status === 'ACTIVE').length;
  const documented = rows.reduce((s, r) => s + r.documentedCommitment, 0);
  const funders = new Set(rows.flatMap((r) => r.parties.filter((p) => p.partyRole === 'CSR_FUNDER').map((p) => p.orgId))).size;
  const bySector = Object.entries(facetCounts(rows, (r) => r.sector))
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => ({label: SECTOR_META[k as Sector]?.label ?? k, value: v, href: withParams(base, sp, {sector: k})}));

  return (
    <VStack gap={5} padding={6}>
      <PageHeader
        title="Partnerships"
        description="Agreements recorded between CSR funders, implementing agencies and the district. These are records of arrangements made outside the portal — no funds move through it."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Partnerships'}]}
        actions={can(actor.role, 'partnership.manage') ? <Button label="Record partnership" variant="primary" href="/admin/partnerships/new" /> : undefined}
      />
      <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={3}>
        <KpiTile label="Partnership records" value={rows.length} definition="Matching the current filters." />
        <KpiTile label="Active" value={active} definition="Agreement signed and in force." />
        <KpiTile label="CSR funders" value={funders} definition="Distinct companies party to a matching partnership." />
        <KpiTile label="Documented CSR commitment" value={formatINRCompact(documented)} definition="Highest CSR commitment stated in each project's financial reports. Not verified expenditure." />
      </Grid>
      <FilterBar
        resultCount={rows.length}
        searchLabel="Search agreement, project or party"
        facets={[
          {key: 'status', label: 'Record status', options: Object.keys(TONE).map((s) => ({value: s, label: s.charAt(0) + s.slice(1).toLowerCase(), count: stC[s] ?? 0}))},
          {key: 'sector', label: 'Sector', options: Object.entries(SECTOR_META).map(([v, m]) => ({value: v, label: m.label, count: secC[v] ?? 0}))},
          {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b, label: b, count: bC[b] ?? 0}))},
          {key: 'org', label: 'Party', options: orgs.map(([id, n]) => ({value: id, label: n, count: oC[id] ?? 0}))},
          {key: 'schedule', label: 'Reporting', options: Object.entries(SCHEDULE).map(([v, l]) => ({value: v, label: l, count: schC[v] ?? 0}))},
        ]}
      />
      <Card padding={0}>
        {items.length === 0 ? (
          <EmptyState title="No partnership records match" description="Partnerships are recorded from a converted expression of interest or directly." />
        ) : (
          <Table density="balanced" hasHover>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Agreement</TableHeaderCell>
                <TableHeaderCell>Project</TableHeaderCell>
                <TableHeaderCell>Parties</TableHeaderCell>
                <TableHeaderCell>Period</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <VStack gap={0.5}>
                      <Link href={`${base}/${r.id}`}>{r.agreementReference}</Link>
                      <Text type="supporting" size="sm">
                        Reports {SCHEDULE[r.reportingSchedule ?? ''] ?? '—'}
                      </Text>
                      {r.isDemo ? <DemoTag compact /> : null}
                    </VStack>
                  </TableCell>
                  <TableCell>
                    <VStack gap={0.5}>
                      <Link href={`/admin/projects/${r.projectId}`}>{r.projectRef}</Link>
                      <Text size="sm">{r.projectTitle}</Text>
                      <HStack gap={1} wrap="wrap">
                        <ProjectStatusBadge status={r.projectStatus} />
                        <Link href={withParams(base, sp, {block: r.blockName})}>{r.blockName}</Link>
                      </HStack>
                    </VStack>
                  </TableCell>
                  <TableCell>
                    <VStack gap={0.5}>
                      {r.parties.map((p) => (
                        <Text key={p.orgId + p.partyRole} size="sm">
                          <Link href={`/admin/organizations/${p.orgId}`}>{p.orgName}</Link> · {p.partyRole === 'CSR_FUNDER' ? 'Funder' : 'Agency'}
                        </Text>
                      ))}
                    </VStack>
                  </TableCell>
                  <TableCell>
                    <Text size="sm" hasTabularNumbers>
                      {formatDate(r.effectiveDate)} – {r.endDate ? formatDate(r.endDate) : 'open'}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Badge variant={TONE[r.status]} label={r.status.toLowerCase()} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      <Paginator page={page} totalItems={totalItems} pageSize={PAGE_SIZE} />
      <Card>
        <VStack gap={2}>
          <Heading level={3}>Partnerships by sector</Heading>
          <Text type="supporting" size="sm">
            Click a bar to filter.
          </Text>
          <RankedBars data={bySector} />
        </VStack>
      </Card>
    </VStack>
  );
}
