import type {Metadata} from 'next';
import Link from 'next/link';
import {ButtonLink} from '@/components/base/buttons/button';
import {RankedBars} from '@/components/monitoring/charts';
import {FilterBar} from '@/components/partners/filter-bar';
import {Paginator} from '@/components/partners/paginator';
import {facetCounts, getMany, getOne, getPage, matchesAny, overlaps, paginate, PAGE_SIZE, textMatch, withParams, type SearchParams} from '@/components/partners/params';
import {DemoTag, EmptyStateCard, KpiTile, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SECTOR_META, formatDate, formatINRCompact} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import type {Sector} from '@/server/db/schema';
import {can} from '@/server/rbac';
import {listPartnerships} from '@/server/services/partnerships';

export const metadata: Metadata = {title: 'Partnerships'};

const TONE = {DRAFT: 'neutral', ACTIVE: 'success', COMPLETED: 'info', TERMINATED: 'danger'} as const;
const SCHEDULE: Record<string, string> = {MONTHLY: 'Monthly', QUARTERLY: 'Quarterly', HALF_YEARLY: 'Half-yearly', ANNUAL: 'Annual'};

export default async function PartnershipsPage({searchParams}: {searchParams: Promise<SearchParams>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'partnership.view_all'});
  const sp = await searchParams;
  const base = '/admin/partnerships';
  const all = await listPartnerships();
  const f = {
    q: getOne(sp, 'q'),
    status: getMany(sp, 'status'),
    sector: getMany(sp, 'sector'),
    block: getMany(sp, 'block'),
    org: getMany(sp, 'org'),
    schedule: getMany(sp, 'schedule'),
  };
  const pass = (r: (typeof all)[number], skip?: keyof typeof f) =>
    (skip === 'q' || textMatch(f.q, r.agreementReference, r.projectTitle, r.projectRef, ...r.parties.map((p) => p.orgName))) &&
    (skip === 'status' || matchesAny(r.status, f.status)) &&
    (skip === 'sector' || matchesAny(r.sector, f.sector)) &&
    (skip === 'block' || matchesAny(r.blockName, f.block)) &&
    (skip === 'org' || overlaps(r.parties.map((p) => p.orgId), f.org)) &&
    (skip === 'schedule' || matchesAny(r.reportingSchedule, f.schedule));
  const rows = all.filter((r) => pass(r));
  const fc = (k: keyof typeof f, pick: (r: (typeof all)[number]) => string | string[] | null) =>
    facetCounts(
      all.filter((r) => pass(r, k)),
      pick,
    );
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
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Partnerships"
        description="Agreements recorded between CSR funders, implementing agencies and the district. These are records of arrangements made outside the portal — no funds move through it."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Partnerships'}]}
        actions={
          can(actor.role, 'partnership.manage') ? (
            <div className="flex max-w-full flex-wrap gap-2">
              <ButtonLink variant="primary" href="/admin/partnerships/new">
                Record partnership
              </ButtonLink>
            </div>
          ) : undefined
        }
      />

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Partnership records" value={rows.length} definition="Matching the current filters." />
        <KpiTile label="Active" value={active} definition="Agreement signed and in force." />
        <KpiTile label="CSR funders" value={funders} definition="Distinct companies party to a matching partnership." />
        <KpiTile
          label="Documented CSR commitment"
          value={formatINRCompact(documented)}
          definition="Highest CSR commitment stated in each project's financial reports. Not verified expenditure."
        />
      </div>

      <FilterBar
        resultCount={rows.length}
        searchLabel="Search agreement, project or party"
        facets={[
          {
            key: 'status',
            label: 'Record status',
            options: Object.keys(TONE).map((s) => ({value: s, label: s.charAt(0) + s.slice(1).toLowerCase(), count: stC[s] ?? 0})),
          },
          {key: 'sector', label: 'Sector', options: Object.entries(SECTOR_META).map(([v, m]) => ({value: v, label: m.label, count: secC[v] ?? 0}))},
          {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b, label: b, count: bC[b] ?? 0}))},
          {key: 'org', label: 'Party', options: orgs.map(([id, n]) => ({value: id, label: n, count: oC[id] ?? 0}))},
          {key: 'schedule', label: 'Reporting', options: Object.entries(SCHEDULE).map(([v, l]) => ({value: v, label: l, count: schC[v] ?? 0}))},
        ]}
      />

      <SurfaceCard padding="none" className="min-w-0">
        {items.length === 0 ? (
          <div className="p-4">
            <EmptyStateCard title="No partnership records match" description="Partnerships are recorded from a converted expression of interest or directly." />
          </div>
        ) : (
          <div className="w-full min-w-0 overflow-x-auto">
          <SimpleTable headers={['Agreement', 'Project', 'Parties', 'Period', 'Status']}>
            {items.map((r) => (
              <SimpleRow key={r.id}>
                <SimpleCell>
                  <div className="flex flex-col gap-0.5">
                    <Link href={`${base}/${r.id}`} className="text-body-medium text-text-brand hover:underline">
                      {r.agreementReference}
                    </Link>
                    <span className="text-caption-1-regular text-text-secondary">Reports {SCHEDULE[r.reportingSchedule ?? ''] ?? '—'}</span>
                    {r.isDemo ? <DemoTag compact /> : null}
                  </div>
                </SimpleCell>
                <SimpleCell>
                  <div className="flex flex-col gap-1">
                    <Link href={`/admin/projects/${r.projectId}`} className="text-body-2-medium text-text-brand hover:underline">
                      {r.projectRef}
                    </Link>
                    <span className="text-body-2-regular text-text-primary">{r.projectTitle}</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ProjectStatusBadge status={r.projectStatus} />
                      <Link href={withParams(base, sp, {block: r.blockName})} className="text-caption-1-medium text-text-brand hover:underline">
                        {r.blockName}
                      </Link>
                    </div>
                  </div>
                </SimpleCell>
                <SimpleCell>
                  <div className="flex flex-col gap-0.5 text-caption-1-regular text-text-secondary">
                    {r.parties.map((p) => (
                      <span key={p.orgId + p.partyRole}>
                        <Link href={`/admin/organizations/${p.orgId}`} className="text-text-brand hover:underline">
                          {p.orgName}
                        </Link>{' '}
                        · {p.partyRole === 'CSR_FUNDER' ? 'Funder' : 'Agency'}
                      </span>
                    ))}
                  </div>
                </SimpleCell>
                <SimpleCell className="tabular-nums text-body-2-regular">
                  {formatDate(r.effectiveDate)} – {r.endDate ? formatDate(r.endDate) : 'open'}
                </SimpleCell>
                <SimpleCell>
                  <ToneChip tone={TONE[r.status]} label={r.status.toLowerCase()} />
                </SimpleCell>
              </SimpleRow>
            ))}
          </SimpleTable>
          </div>
        )}
      </SurfaceCard>

      <Paginator page={page} totalItems={totalItems} pageSize={PAGE_SIZE} />

      <SurfaceCard className="min-w-0" title="Partnerships by sector" subtitle="Click a bar to filter.">
        <RankedBars data={bySector} />
      </SurfaceCard>
    </div>
  );
}
