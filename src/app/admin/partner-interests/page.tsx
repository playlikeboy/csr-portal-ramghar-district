import type {Metadata} from 'next';
import Link from 'next/link';
import {ViewTabs} from '@/components/admin/view-tabs';
import {FilterBar} from '@/components/partners/filter-bar';
import {AddInterestButton, InterestRecordActions} from '@/components/partners/interest-record-form';
import {Paginator} from '@/components/partners/paginator';
import {facetCounts, getMany, getOne, getPage, matchesAny, paginate, PAGE_SIZE, textMatch, withParams, type SearchParams} from '@/components/partners/params';
import {AlertBanner, DemoTag, EmptyStateCard, KpiTile, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {INTEREST_LABEL, SECTOR_META, formatDate, formatINR, formatINRCompact, todayIST} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import type {Sector} from '@/server/db/schema';
import {can} from '@/server/rbac';
import {listFrozenIds} from '@/server/services/freeze';
import {listActiveOrganizations, listInterests, listPartnershipEligibleProjects, toEditableInterest} from '@/server/services/partnerships';

export const metadata: Metadata = {title: 'Partner interests'};

const STAGES = ['NEW', 'ACKNOWLEDGED', 'MEETING_SCHEDULED', 'DUE_DILIGENCE', 'CONVERTED', 'CLOSED'] as const;
const CARDS_PER_STAGE = 5;
const STAGE_TONE = {NEW: 'blue', ACKNOWLEDGED: 'cyan', MEETING_SCHEDULED: 'purple', DUE_DILIGENCE: 'orange', CONVERTED: 'success', CLOSED: 'neutral'} as const;
const today = () => todayIST();

export default async function PartnerInterestsPage({searchParams}: {searchParams: Promise<SearchParams>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'interest.view_all'});
  const canManage = can(actor.role, 'interest.manage');
  const sp = await searchParams;
  const base = '/admin/partner-interests';
  const view = getOne(sp, 'view') === 'board' ? 'board' : 'table';
  const [all, companies, projects, frozen] = await Promise.all([listInterests(), canManage ? listActiveOrganizations() : [], canManage ? listPartnershipEligibleProjects() : [], listFrozenIds('project')]);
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
  const fc = (key: keyof typeof f, pick: (r: (typeof all)[number]) => string | null) =>
    facetCounts(
      all.filter((r) => pass(r, key)),
      pick,
    );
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
  const filtersActive = Boolean(f.q || f.status.length || f.sector.length || f.block.length || f.org.length || f.owner.length || f.due.length);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Partner interests"
        description="Companies that want to support a project. An interest is not a commitment."
        actions={
          canManage ? (
            <AddInterestButton
              companies={companies.filter((c) => c.kind === 'CORPORATE').map((c) => ({id: c.id, label: c.name}))}
              projects={projects.map((p) => ({id: p.id, label: `${p.ref} · ${p.title}`}))}
            />
          ) : undefined
        }
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Partner interests'}]}
      />

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <KpiTile label="Open interests" value={open.length} definition="Not yet converted or closed." />
        <KpiTile label="Unassigned" value={unassigned} definition="Open interests without a district follow-up officer." />
        <KpiTile label="Follow-ups overdue" value={overdue} definition="Next action date has passed." />
        <KpiTile label="Converted" value={`${converted} (${conversionRate}%)`} definition="Interests that became partnership records, of all matching." />
        <KpiTile
          label="Indicative interest (open)"
          value={formatINRCompact(indicative)}
          definition="Sum of amounts companies indicated voluntarily. Not committed funds."
        />
      </div>

      <FilterBar
        resultCount={rows.length}
        searchLabel="Search project, reference, company or next action"
        facets={[
          {key: 'status', label: 'Stage', options: STAGES.map((s) => ({value: s, label: INTEREST_LABEL[s], count: sC[s] ?? 0}))},
          {key: 'sector', label: 'Sector', options: Object.entries(SECTOR_META).map(([v, m]) => ({value: v, label: m.label, count: secC[v] ?? 0}))},
          {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b, label: b, count: bC[b] ?? 0}))},
          {key: 'org', label: 'Company', options: orgs.map(([id, n]) => ({value: id, label: n, count: oC[id] ?? 0}))},
          {
            key: 'owner',
            label: 'Follow-up officer',
            options: [{value: 'UNASSIGNED', label: 'Unassigned', count: owC.UNASSIGNED ?? 0}, ...owners.map(([id, n]) => ({value: id, label: n, count: owC[id] ?? 0}))],
          },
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
        <div className="grid min-w-0 grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          {STAGES.map((s) => {
            const col = rows.filter((r) => r.status === s);
            return (
              <SurfaceCard key={s} tone="muted" padding="sm">
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <ToneChip tone={STAGE_TONE[s]} label={INTEREST_LABEL[s]} />
                    <span className="text-caption-1-medium text-text-secondary tabular-nums">{col.length}</span>
                  </div>
                  {col.length === 0 ? <p className="text-caption-1-regular text-text-tertiary">None</p> : null}
                  {col.slice(0, CARDS_PER_STAGE).map((r) => (
                    <SurfaceCard key={r.id} padding="sm">
                      <div className="flex flex-col gap-1">
                        <Link href={`${base}/${r.id}`} className="text-body-2-medium text-text-brand hover:underline">
                          {r.organizationName}
                        </Link>
                        <span className="text-caption-1-regular text-text-primary">{r.projectTitle}</span>
                        <span className="text-caption-1-regular text-text-secondary">
                          {r.projectRef} · {r.blockName}
                        </span>
                        {r.nextActionDue ? (
                          <span className="text-caption-1-regular text-text-secondary">
                            {dueOf(r) === 'OVERDUE' ? 'Overdue · ' : 'Next: '}
                            {formatDate(r.nextActionDue)}
                          </span>
                        ) : null}
                        {r.isDemo ? <DemoTag compact /> : null}
                      </div>
                    </SurfaceCard>
                  ))}
                  {col.length > CARDS_PER_STAGE ? (
                    <Link href={withParams(base, sp, {view: undefined, status: s})} className="text-caption-1-medium text-text-brand hover:underline">
                      See all {col.length}
                    </Link>
                  ) : null}
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      ) : (
        <SurfaceCard padding="none" className="min-w-0">
          {items.length === 0 ? (
            <div className="p-4">
              <EmptyStateCard
                title={all.length === 0 ? 'No partner interests yet' : 'No interests match these filters'}
                description={
                  all.length === 0
                    ? 'They appear here when a company shows interest or you add one.'
                    : filtersActive
                      ? 'Clear a filter to see more interests.'
                      : 'Try another page of results.'
                }
              />
            </div>
          ) : (
            <div className="w-full min-w-0 overflow-x-auto">
            <SimpleTable headers={['Company', 'Project', 'Stage', 'Follow-up', 'Next action', 'Indicative', ...(canManage ? ['Actions'] : [])]}>
              {items.map((r) => (
                <SimpleRow key={r.id}>
                  <SimpleCell>
                    <div className="flex max-w-44 flex-col gap-0.5 sm:max-w-none">
                      <Link href={`${base}/${r.id}`} className="text-body-medium text-text-brand hover:underline">
                        {r.organizationName}
                      </Link>
                      <span className="text-caption-1-regular text-text-secondary">Received {formatDate(r.createdAt)}</span>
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
                        <ToneChip
                          tone={SECTOR_META[r.sector as Sector]?.color ?? 'neutral'}
                          label={SECTOR_META[r.sector as Sector]?.label ?? r.sector}
                        />
                        <Link href={withParams(base, sp, {block: r.blockName})} className="text-caption-1-medium text-text-brand hover:underline">
                          {r.blockName}
                        </Link>
                      </div>
                    </div>
                  </SimpleCell>
                  <SimpleCell>
                    <ToneChip tone={STAGE_TONE[r.status]} label={INTEREST_LABEL[r.status]} />
                  </SimpleCell>
                  <SimpleCell>{r.assignedName ?? <ToneChip tone="warning" label="Unassigned" />}</SimpleCell>
                  <SimpleCell>
                    <div className="flex flex-col gap-1">
                      <span className="text-body-2-regular text-text-primary">{r.nextAction ?? '—'}</span>
                      {r.nextActionDue ? (
                        <div className="flex items-center gap-1.5">
                          {dueOf(r) === 'OVERDUE' ? <ToneChip tone="danger" label="Overdue" /> : null}
                          <span className="text-caption-1-regular text-text-secondary">{formatDate(r.nextActionDue)}</span>
                        </div>
                      ) : null}
                    </div>
                  </SimpleCell>
                  <SimpleCell className="tabular-nums">{formatINR(r.indicativeAmount)}</SimpleCell>
                  {canManage ? (
                    <SimpleCell>
                      {frozen.has(r.projectId) ? null : <InterestRecordActions interest={toEditableInterest(r)} isCompact />}
                    </SimpleCell>
                  ) : null}
                </SimpleRow>
              ))}
            </SimpleTable>
            </div>
          )}
        </SurfaceCard>
      )}

      {view === 'table' ? <Paginator page={page} totalItems={totalItems} pageSize={PAGE_SIZE} /> : null}

      <AlertBanner
        tone="info"
        title="Indicative amounts are not commitments"
        description="Companies decide CSR spending through their own boards. Figures here are what a company chose to indicate and are shown only for planning follow-up."
      />
    </div>
  );
}
