import type {Metadata} from 'next';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {ViewTabs} from '@/components/admin/view-tabs';
import {requirePageActor} from '@/server/authz';
import {listInterests} from '@/server/services/partnerships';
import {INTEREST_LABEL, SECTOR_META, formatDate, formatINR, formatINRCompact} from '@/lib/format';
import type {Sector} from '@/server/db/schema';
import {DemoTag, KpiTile, PageHeader} from '@/components/ui/common';
import {FilterBar} from '@/components/partners/filter-bar';
import {Paginator} from '@/components/partners/paginator';
import {facetCounts, getMany, getOne, getPage, matchesAny, paginate, PAGE_SIZE, textMatch, withParams, type SearchParams} from '@/components/partners/params';

export const metadata: Metadata = {title: 'Partner interests'};

const STAGES = ['NEW', 'ACKNOWLEDGED', 'MEETING_SCHEDULED', 'DUE_DILIGENCE', 'CONVERTED', 'CLOSED'] as const;
const STAGE_TONE = {NEW: 'blue', ACKNOWLEDGED: 'cyan', MEETING_SCHEDULED: 'purple', DUE_DILIGENCE: 'orange', CONVERTED: 'success', CLOSED: 'neutral'} as const;
const today = () => new Date().toISOString().slice(0, 10);

export default async function PartnerInterestsPage({searchParams}: {searchParams: Promise<SearchParams>}) {
  await requirePageActor({workspace: 'admin', permission: 'interest.view_all'});
  const sp = await searchParams;
  const base = '/admin/partner-interests';
  const view = getOne(sp, 'view') === 'board' ? 'board' : 'table';
  const all = await listInterests();
  const f = {
    q: getOne(sp, 'q'),
    status: getMany(sp, 'status'),
    sector: getMany(sp, 'sector'),
    block: getMany(sp, 'block'),
    org: getMany(sp, 'org'),
    owner: getMany(sp, 'owner'),
    due: getMany(sp, 'due'),
  };
  const dueOf = (r: (typeof all)[number]) => (!r.nextActionDue ? 'NONE' : r.nextActionDue < today() ? 'OVERDUE' : 'SCHEDULED');
  const pass = (r: (typeof all)[number], skip?: keyof typeof f) =>
    (skip === 'q' || textMatch(f.q, r.projectTitle, r.projectRef, r.organizationName, r.nextAction)) &&
    (skip === 'status' || matchesAny(r.status, f.status)) &&
    (skip === 'sector' || matchesAny(r.sector, f.sector)) &&
    (skip === 'block' || matchesAny(r.blockName, f.block)) &&
    (skip === 'org' || matchesAny(r.organizationId, f.org)) &&
    (skip === 'owner' || matchesAny(r.assignedUserId ?? 'UNASSIGNED', f.owner)) &&
    (skip === 'due' || matchesAny(dueOf(r), f.due));
  const rows = all.filter((r) => pass(r));
  const fc = (key: keyof typeof f, pick: (r: (typeof all)[number]) => string | null) => facetCounts(all.filter((r) => pass(r, key)), pick);
  const sC = fc('status', (r) => r.status);
  const secC = fc('sector', (r) => r.sector);
  const bC = fc('block', (r) => r.blockName);
  const oC = fc('org', (r) => r.organizationId);
  const owC = fc('owner', (r) => r.assignedUserId ?? 'UNASSIGNED');
  const dC = fc('due', dueOf);
  const orgs = [...new Map(all.map((r) => [r.organizationId, r.organizationName])).entries()];
  const owners = [...new Map(all.filter((r) => r.assignedUserId).map((r) => [r.assignedUserId!, r.assignedName ?? 'Officer'])).entries()];
  const blocks = [...new Set(all.map((r) => r.blockName))].sort();

  const open = rows.filter((r) => r.status !== 'CONVERTED' && r.status !== 'CLOSED');
  const unassigned = open.filter((r) => !r.assignedUserId).length;
  const overdue = open.filter((r) => dueOf(r) === 'OVERDUE').length;
  const converted = rows.filter((r) => r.status === 'CONVERTED').length;
  const conversionRate = rows.length ? Math.round((converted / rows.length) * 100) : 0;
  const indicative = open.reduce((s, r) => s + Number(r.indicativeAmount ?? 0), 0);
  const {items, page, totalItems} = paginate(rows, getPage(sp));

  return (
    <VStack gap={5} padding={6}>
      <PageHeader
        title="Partner interests"
        description="Expressions of interest from companies against published projects. An interest is an intention to explore — it is not a CSR commitment. Convert only once an agreement is reached."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Partner interests'}]}
      />
      <Grid columns={{minWidth: 180, repeat: 'fit'}} gap={3}>
        <KpiTile label="Open interests" value={open.length} definition="Not yet converted or closed." />
        <KpiTile label="Unassigned" value={unassigned} definition="Open interests without a district follow-up officer." />
        <KpiTile label="Follow-ups overdue" value={overdue} definition="Next action date has passed." />
        <KpiTile label="Converted" value={`${converted} (${conversionRate}%)`} definition="Interests that became partnership records, of all matching." />
        <KpiTile label="Indicative interest (open)" value={formatINRCompact(indicative)} definition="Sum of amounts companies indicated voluntarily. Not committed funds." />
      </Grid>
      <FilterBar
        resultCount={rows.length}
        searchLabel="Search project, reference, company or next action"
        facets={[
          {key: 'status', label: 'Stage', options: STAGES.map((s) => ({value: s, label: INTEREST_LABEL[s], count: sC[s] ?? 0}))},
          {key: 'sector', label: 'Sector', options: Object.entries(SECTOR_META).map(([v, m]) => ({value: v, label: m.label, count: secC[v] ?? 0}))},
          {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b, label: b, count: bC[b] ?? 0}))},
          {key: 'org', label: 'Company', options: orgs.map(([id, n]) => ({value: id, label: n, count: oC[id] ?? 0}))},
          {key: 'owner', label: 'Follow-up officer', options: [{value: 'UNASSIGNED', label: 'Unassigned', count: owC.UNASSIGNED ?? 0}, ...owners.map(([id, n]) => ({value: id, label: n, count: owC[id] ?? 0}))]},
          {
            key: 'due',
            label: 'Next action',
            options: [
              {value: 'OVERDUE', label: 'Overdue', count: dC.OVERDUE ?? 0},
              {value: 'SCHEDULED', label: 'Scheduled', count: dC.SCHEDULED ?? 0},
              {value: 'NONE', label: 'Not set', count: dC.NONE ?? 0},
            ],
          },
        ]}
      />
      <ViewTabs
        current={view}
        views={[
          {value: 'table', label: 'Table', href: withParams(base, sp, {view: undefined})},
          {value: 'board', label: 'Pipeline board', href: withParams(base, sp, {view: 'board'})},
        ]}
      />
      {view === 'board' ? (
        <Grid columns={{minWidth: 220, repeat: 'fit'}} gap={3} align="start">
          {STAGES.map((s) => {
            const col = rows.filter((r) => r.status === s);
            return (
              <Card key={s} variant="muted">
                <VStack gap={2}>
                  <HStack gap={1} vAlign="center">
                    <Badge variant={STAGE_TONE[s]} label={INTEREST_LABEL[s]} />
                    <Text type="supporting">{col.length}</Text>
                  </HStack>
                  {col.length === 0 ? <Text type="supporting" size="sm">None</Text> : null}
                  {col.map((r) => (
                    <Card key={r.id} padding={3}>
                      <VStack gap={0.5}>
                        <Link href={`${base}/${r.id}`}>{r.organizationName}</Link>
                        <Text size="sm">{r.projectTitle}</Text>
                        <Text type="supporting" size="sm">
                          {r.projectRef} · {r.blockName}
                        </Text>
                        {r.nextActionDue ? (
                          <Text type="supporting" size="sm">
                            {dueOf(r) === 'OVERDUE' ? 'Overdue · ' : 'Next: '}
                            {formatDate(r.nextActionDue)}
                          </Text>
                        ) : null}
                        {r.isDemo ? <DemoTag compact /> : null}
                      </VStack>
                    </Card>
                  ))}
                </VStack>
              </Card>
            );
          })}
        </Grid>
      ) : (
        <Card padding={0}>
          {items.length === 0 ? (
            <EmptyState title="No interests match these filters" description="Remove a filter chip or clear all filters." />
          ) : (
            <Table density="balanced" hasHover>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Company</TableHeaderCell>
                  <TableHeaderCell>Project</TableHeaderCell>
                  <TableHeaderCell>Stage</TableHeaderCell>
                  <TableHeaderCell>Follow-up</TableHeaderCell>
                  <TableHeaderCell>Next action</TableHeaderCell>
                  <TableHeaderCell>Indicative</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Link href={`${base}/${r.id}`}>{r.organizationName}</Link>
                        <Text type="supporting" size="sm">
                          Received {formatDate(r.createdAt)}
                        </Text>
                        {r.isDemo ? <DemoTag compact /> : null}
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Link href={`/admin/projects/${r.projectId}`}>{r.projectRef}</Link>
                        <Text size="sm">{r.projectTitle}</Text>
                        <HStack gap={1}>
                          <Badge variant={SECTOR_META[r.sector as Sector]?.color ?? 'neutral'} label={SECTOR_META[r.sector as Sector]?.label ?? r.sector} />
                          <Link href={withParams(base, sp, {block: r.blockName})}>{r.blockName}</Link>
                        </HStack>
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <Badge variant={STAGE_TONE[r.status]} label={INTEREST_LABEL[r.status]} />
                    </TableCell>
                    <TableCell>{r.assignedName ?? <Badge variant="warning" label="Unassigned" />}</TableCell>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Text size="sm">{r.nextAction ?? '—'}</Text>
                        {r.nextActionDue ? (
                          <HStack gap={1} vAlign="center">
                            {dueOf(r) === 'OVERDUE' ? <Badge variant="error" label="Overdue" /> : null}
                            <Text size="sm" type="supporting">
                              {formatDate(r.nextActionDue)}
                            </Text>
                          </HStack>
                        ) : null}
                      </VStack>
                    </TableCell>
                    <TableCell>{formatINR(r.indicativeAmount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}
      {view === 'table' ? <Paginator page={page} totalItems={totalItems} pageSize={PAGE_SIZE} /> : null}
      <Banner status="info" title="Indicative amounts are not commitments" description="Companies decide CSR spending through their own boards. Figures here are what a company chose to indicate and are shown only for planning follow-up." />
    </VStack>
  );
}
