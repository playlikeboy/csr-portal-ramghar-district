import type {Metadata} from 'next';
import Link from 'next/link';
import {eq} from 'drizzle-orm';
import {ViewTabs} from '@/components/admin/view-tabs';
import {RankedBars} from '@/components/monitoring/charts';
import {AddProgressButton, DeleteProgressButton} from '@/components/monitoring/progress-record-actions';
import {ProgressReviewButtons} from '@/components/monitoring/review-actions';
import {FilterBar, type FacetDef} from '@/components/partners/filter-bar';
import {Paginator} from '@/components/partners/paginator';
import {facetCounts, getMany, getOne, getPage, matchesAny, paginate, PAGE_SIZE, textMatch, withParams, type SearchParams} from '@/components/partners/params';
import {DemoTag, EmptyStateCard, KpiTile, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ProgressBar} from '@/components/ui/progress';
import {PagedTable} from '@/components/ui/list-pagination';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {StatusDot} from '@/components/base/badges/status-dot';
import {MILESTONE_LABEL, SECTOR_META, formatDate, formatNumber, todayIST} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {can} from '@/server/rbac';
import {listFrozenIds} from '@/server/services/freeze';
import {listAllMilestones, listEvidenceByProject, listMonitorableProjects, listProgressUpdates, milestoneTiming, projectHealth} from '@/server/services/monitoring-review';

export const metadata: Metadata = {title: 'Monitoring'};

const HEALTH_PAGE_SIZE = 12;
const TIMING_LABEL_BASE = {OVERDUE: 'Overdue', DUE_SOON: 'Due in 14 days', UPCOMING: 'Upcoming', DONE: 'Completed'} as const;
const TIMING_TONE = {OVERDUE: 'danger', DUE_SOON: 'warning', UPCOMING: 'neutral', DONE: 'success'} as const;
const UPDATE_TONE = {SUBMITTED: 'info', ACCEPTED: 'success', RETURNED: 'warning', FLAGGED: 'danger'} as const;
const UPDATE_LABEL = {SUBMITTED: 'Awaiting review', ACCEPTED: 'Accepted', RETURNED: 'Returned', FLAGGED: 'Discrepancy flagged'} as const;
const HEALTH = {
  ON_TRACK: {label: 'On track', dot: 'green' as const},
  WATCH: {label: 'Watch', dot: 'yellow' as const},
  CRITICAL: {label: 'Critical', dot: 'yellow' as const},
} as const;

const sectorOptions = (counts: Record<string, number>) => Object.entries(SECTOR_META).map(([v, m]) => ({value: v, label: m.label, count: counts[v] ?? 0}));
const monthKey = (d: string) => d.slice(0, 7);
const monthLabel = (k: string) => new Date(`${k}-01T00:00:00`).toLocaleDateString('en-IN', {month: 'long', year: 'numeric'});

export default async function MonitoringPage({searchParams}: {searchParams: Promise<SearchParams>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'project.view_internal'});
  const sp = await searchParams;
  const base = '/admin/monitoring';
  const view = (['milestones', 'timeline', 'updates', 'health'] as const).find((v) => v === getOne(sp, 'view')) ?? 'health';
  const canRecord = can(actor.role, 'project.edit_any');
  const [milestones, updates, health, projects, frozen] = await Promise.all([
    listAllMilestones(),
    listProgressUpdates(),
    projectHealth(),
    canRecord ? listMonitorableProjects() : [],
    listFrozenIds('project'),
  ]);
  const today = todayIST();
  const soonSetting = await getDb()
    .select({value: schema.systemSetting.value})
    .from(schema.systemSetting)
    .where(eq(schema.systemSetting.key, 'milestone_due_soon_days'))
    .then((r) => Number(r[0]?.value))
    .catch(() => NaN);
  const soonDays = Number.isInteger(soonSetting) && soonSetting > 0 ? soonSetting : 14;

  const overdue = milestones.filter((m) => milestoneTiming(m, today, soonDays) === 'OVERDUE').length;
  const dueSoon = milestones.filter((m) => milestoneTiming(m, today, soonDays) === 'DUE_SOON').length;
  const pending = updates.filter((u) => u.status === 'SUBMITTED').length;
  const critical = health.filter((h) => h.health === 'CRITICAL').length;

  const tabs = [
    {value: 'health', label: 'Project health', count: health.length},
    {value: 'milestones', label: 'Milestones', count: milestones.length},
    {value: 'timeline', label: 'Timeline'},
    {value: 'updates', label: 'Progress review queue', count: pending},
  ].map((t) => ({...t, href: `${base}?view=${t.value}`}));

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Monitoring"
        description="Implementation health across all partnered projects: milestones, progress reports awaiting review, and projects that need attention."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Monitoring'}]}
        actions={
          projects.length ? (
            <AddProgressButton
              projects={projects.map((p) => ({id: p.id, label: `${p.ref} · ${p.title}`}))}
              milestones={milestones.map((m) => ({id: m.id, projectId: m.projectId, title: m.title}))}
            />
          ) : undefined
        }
      />
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <KpiTile label="Projects monitored" value={health.length} definition="Partnership formalized, under implementation or delayed." />
        <KpiTile label="Critical" value={critical} definition="Flagged delayed, or more than one overdue milestone." />
        <KpiTile label="Overdue milestones" value={overdue} definition="Past due date and not completed." />
        <KpiTile
          label={`Due in ${soonDays} days`}
          value={dueSoon}
          definition={`Not completed, due within the next ${soonDays} days (set in System settings).`}
        />
        <KpiTile label="Reports awaiting review" value={pending} definition="Progress updates submitted by agencies and not yet reviewed." />
      </div>
      <ViewTabs current={view} views={tabs} />
      {view === 'health' ? <HealthView rows={health} sp={sp} /> : null}
      {view === 'milestones' || view === 'timeline' ? (
        <MilestonesView rows={milestones} sp={sp} today={today} soonDays={soonDays} timeline={view === 'timeline'} />
      ) : null}
      {view === 'updates' ? <UpdatesView rows={updates} sp={sp} canReview={can(actor.role, 'progress.review')} canRecord={canRecord} frozen={frozen} /> : null}
    </div>
  );
}

/* ───────── Health ───────── */

async function HealthView({rows: all, sp}: {rows: Awaited<ReturnType<typeof projectHealth>>; sp: SearchParams}) {
  const f = {q: getOne(sp, 'q'), health: getMany(sp, 'health'), sector: getMany(sp, 'sector'), block: getMany(sp, 'block'), dept: getMany(sp, 'dept')};
  const pass = (r: (typeof all)[number], skip?: keyof typeof f) =>
    (skip === 'q' || textMatch(f.q, r.projectTitle, r.projectRef)) &&
    (skip === 'health' || matchesAny(r.health, f.health)) &&
    (skip === 'sector' || matchesAny(r.sector, f.sector)) &&
    (skip === 'block' || matchesAny(r.blockName, f.block)) &&
    (skip === 'dept' || matchesAny(r.departmentId, f.dept));
  const rows = all
    .filter((r) => pass(r))
    .sort((a, b) => ['CRITICAL', 'WATCH', 'ON_TRACK'].indexOf(a.health) - ['CRITICAL', 'WATCH', 'ON_TRACK'].indexOf(b.health));
  const fc = (k: keyof typeof f, pick: (r: (typeof all)[number]) => string) =>
    facetCounts(
      all.filter((r) => pass(r, k)),
      pick,
    );
  const hC = fc('health', (r) => r.health);
  const sC = fc('sector', (r) => r.sector);
  const bC = fc('block', (r) => r.blockName);
  const dC = fc('dept', (r) => r.departmentId);
  const depts = [...new Map(all.map((r) => [r.departmentId, r.departmentName])).entries()];
  const blocks = [...new Set(all.map((r) => r.blockName))].sort();
  const {items, page, totalItems} = paginate(rows, getPage(sp), HEALTH_PAGE_SIZE);
  const evidence = await listEvidenceByProject(items.map((r) => r.projectId));
  const byBlock = Object.entries(
    facetCounts(
      rows.filter((r) => r.health !== 'ON_TRACK'),
      (r) => r.blockName,
    ),
  )
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => ({label: k, value: v, href: withParams('/admin/monitoring', sp, {block: k})}));
  const facets: FacetDef[] = [
    {key: 'health', label: 'Health', options: (['CRITICAL', 'WATCH', 'ON_TRACK'] as const).map((h) => ({value: h, label: HEALTH[h].label, count: hC[h] ?? 0}))},
    {key: 'sector', label: 'Sector', options: sectorOptions(sC)},
    {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b, label: b, count: bC[b] ?? 0}))},
    {key: 'dept', label: 'Department', options: depts.map(([id, n]) => ({value: id, label: n, count: dC[id] ?? 0}))},
  ];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <FilterBar facets={facets} resultCount={rows.length} searchLabel="Search project" />
      {rows.length === 0 ? (
        <EmptyStateCard title="No projects under implementation match" description="Projects appear here once a partnership is formalized." />
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((r) => {
            const ev = evidence.filter((e) => e.projectId === r.projectId);
            return (
              <SurfaceCard key={r.projectId} className="min-w-0">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-body-2-medium text-text-primary">
                      <StatusDot color={HEALTH[r.health].dot} halo={false} />
                      <span>{HEALTH[r.health].label}</span>
                    </span>
                    <ProjectStatusBadge status={r.projectStatus} />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <Link href={`/admin/projects/${r.projectId}`} className="break-words text-body-medium text-text-brand hover:underline">
                      {r.projectTitle}
                    </Link>
                    <span className="text-caption-1-regular text-text-secondary">
                      {r.projectRef} · {r.blockName} · {r.departmentName}
                    </span>
                  </div>
                  <ProgressBar
                    label="Average milestone progress"
                    value={r.avgProgress}
                    showValue
                    tone={r.health === 'CRITICAL' ? 'danger' : r.health === 'WATCH' ? 'warning' : 'success'}
                  />
                  <div className="flex flex-wrap gap-3 text-caption-1-regular text-text-secondary">
                    <span>{r.milestoneCount} milestones</span>
                    <span>{r.overdue} overdue</span>
                    <span>Last report: {r.daysSinceUpdate === null ? 'never' : `${r.daysSinceUpdate} days ago`}</span>
                    <span>{ev.length} evidence files</span>
                  </div>
                  {r.flags.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {r.flags.map((fl) => (
                        <ToneChip key={fl} tone={r.health === 'CRITICAL' ? 'danger' : 'warning'} label={fl} />
                      ))}
                    </div>
                  ) : (
                    <span className="text-caption-1-regular text-text-secondary">No issues detected.</span>
                  )}
                  <div className="flex flex-wrap gap-3 pt-1 text-caption-1-medium">
                    <Link href={`/admin/monitoring?view=milestones&project=${r.projectId}`} className="text-text-brand hover:underline">
                      Milestones
                    </Link>
                    <Link href={`/admin/monitoring?view=updates&project=${r.projectId}`} className="text-text-brand hover:underline">
                      Reports
                    </Link>
                    <Link href={`/admin/financials?project=${r.projectId}`} className="text-text-brand hover:underline">
                      Financials
                    </Link>
                  </div>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
      <Paginator page={page} totalItems={totalItems} pageSize={HEALTH_PAGE_SIZE} />
      <SurfaceCard title="Projects needing attention, by block" subtitle="Watch or critical projects. Click a bar to filter." className="min-w-0">
        <div className="w-full min-w-0 overflow-x-auto">
          <RankedBars data={byBlock} />
        </div>
      </SurfaceCard>
    </div>
  );
}

/* ───────── Milestones + timeline ───────── */

function MilestonesView({
  rows: all,
  sp,
  today,
  soonDays,
  timeline,
}: {
  rows: Awaited<ReturnType<typeof listAllMilestones>>;
  sp: SearchParams;
  today: string;
  soonDays: number;
  timeline: boolean;
}) {
  const timing = (m: (typeof all)[number]) => milestoneTiming(m, today, soonDays);
  const TIMING_LABEL = {...TIMING_LABEL_BASE, DUE_SOON: `Due in ${soonDays} days`} as const;
  const f = {q: getOne(sp, 'q'), timing: getMany(sp, 'timing'), status: getMany(sp, 'status'), sector: getMany(sp, 'sector'), block: getMany(sp, 'block'), project: getMany(sp, 'project')};
  const pass = (m: (typeof all)[number], skip?: keyof typeof f) =>
    (skip === 'q' || textMatch(f.q, m.title, m.projectTitle, m.projectRef, m.ownerName)) &&
    (skip === 'timing' || matchesAny(timing(m), f.timing)) &&
    (skip === 'status' || matchesAny(m.status, f.status)) &&
    (skip === 'sector' || matchesAny(m.sector, f.sector)) &&
    (skip === 'block' || matchesAny(m.blockName, f.block)) &&
    (skip === 'project' || matchesAny(m.projectId, f.project));
  const rows = all.filter((m) => pass(m));
  const fc = (k: keyof typeof f, pick: (m: (typeof all)[number]) => string) =>
    facetCounts(
      all.filter((m) => pass(m, k)),
      pick,
    );
  const tC = fc('timing', timing);
  const stC = fc('status', (m) => m.status);
  const sC = fc('sector', (m) => m.sector);
  const bC = fc('block', (m) => m.blockName);
  const pC = fc('project', (m) => m.projectId);
  const projects = [...new Map(all.map((m) => [m.projectId, `${m.projectRef} · ${m.projectTitle}`])).entries()];
  const blocks = [...new Set(all.map((m) => m.blockName))].sort();
  const facets: FacetDef[] = [
    {key: 'timing', label: 'Due', options: (['OVERDUE', 'DUE_SOON', 'UPCOMING', 'DONE'] as const).map((t) => ({value: t, label: TIMING_LABEL[t], count: tC[t] ?? 0}))},
    {key: 'status', label: 'Status', options: Object.entries(MILESTONE_LABEL).map(([v, m]) => ({value: v, label: m.label, count: stC[v] ?? 0}))},
    {key: 'sector', label: 'Sector', options: sectorOptions(sC)},
    {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b, label: b, count: bC[b] ?? 0}))},
    {key: 'project', label: 'Project', options: projects.map(([id, l]) => ({value: id, label: l, count: pC[id] ?? 0}))},
  ];

  const renderRows = (list: (typeof all)[number][]) => (
    <PagedTable pageSize={PAGE_SIZE} headers={['Milestone', 'Project', 'Due', 'Status', 'Progress']}>
      {list.map((m) => {
        const t = timing(m);
        const meta = MILESTONE_LABEL[m.status];
        return (
          <SimpleRow key={m.id}>
            <SimpleCell>
              <div className="flex flex-col">
                <span className="text-body-2-medium text-text-primary">{m.title}</span>
                {m.ownerName ? <span className="text-caption-1-regular text-text-secondary">{m.ownerName}</span> : null}
              </div>
            </SimpleCell>
            <SimpleCell>
              <div className="flex flex-col">
                <Link href={`/admin/projects/${m.projectId}`} className="text-body-2-medium text-text-brand hover:underline">
                  {m.projectRef}
                </Link>
                <span className="text-caption-1-regular text-text-secondary">{m.blockName}</span>
              </div>
            </SimpleCell>
            <SimpleCell>
              <div className="flex flex-col items-start gap-1">
                <span className="tabular-nums">{formatDate(m.dueDate)}</span>
                <ToneChip tone={TIMING_TONE[t]} label={TIMING_LABEL[t]} />
              </div>
            </SimpleCell>
            <SimpleCell>
              <ToneChip tone={meta.tone} label={meta.label} />
            </SimpleCell>
            <SimpleCell>
              <div className="min-w-28">
                <ProgressBar
                  label={`${m.title} progress`}
                  value={m.progressPercent}
                  showValue
                  tone={t === 'DONE' ? 'success' : t === 'OVERDUE' ? 'danger' : 'accent'}
                />
              </div>
            </SimpleCell>
          </SimpleRow>
        );
      })}
    </PagedTable>
  );

  if (timeline) {
    const months = [...new Set(rows.map((m) => monthKey(m.dueDate)))].sort();
    const thisMonth = monthKey(today);
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <FilterBar facets={facets} resultCount={rows.length} searchLabel="Search milestone, project or owner" />
        {months.length === 0 ? <EmptyStateCard title="No milestones match these filters" /> : null}
        {months.map((k) => {
          const ms = rows.filter((m) => monthKey(m.dueDate) === k);
          const late = ms.filter((m) => timing(m) === 'OVERDUE').length;
          return (
            <SurfaceCard
              key={k}
              className="min-w-0 overflow-hidden"
              tone={k === thisMonth ? 'default' : 'muted'}
              title={
                <span className="inline-flex flex-wrap items-center gap-2">
                  <span>{monthLabel(k)}</span>
                  {k === thisMonth ? <ToneChip tone="blue" label="This month" /> : null}
                  <span className="text-body-2-regular text-text-secondary">
                    {ms.length} due{late ? ` · ${late} overdue` : ''}
                  </span>
                </span>
              }
            >
              {renderRows(ms)}
            </SurfaceCard>
          );
        })}
      </div>
    );
  }

  const {items, page, totalItems} = paginate(rows, getPage(sp));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <FilterBar facets={facets} resultCount={rows.length} searchLabel="Search milestone, project or owner" />
      <SurfaceCard padding="none" className="min-w-0 overflow-hidden">
        {items.length === 0 ? (
          <div className="p-4">
            <EmptyStateCard title="No milestones match these filters" />
          </div>
        ) : (
          renderRows(items)
        )}
      </SurfaceCard>
      <Paginator page={page} totalItems={totalItems} pageSize={PAGE_SIZE} />
    </div>
  );
}

/* ───────── Progress review queue ───────── */

function UpdatesView({
  rows: all,
  sp,
  canReview,
  canRecord,
  frozen,
}: {
  rows: Awaited<ReturnType<typeof listProgressUpdates>>;
  sp: SearchParams;
  canReview: boolean;
  canRecord: boolean;
  frozen: Set<string>;
}) {
  const f = {q: getOne(sp, 'q'), status: getMany(sp, 'status'), sector: getMany(sp, 'sector'), block: getMany(sp, 'block'), org: getMany(sp, 'org'), project: getMany(sp, 'project')};
  const pass = (u: (typeof all)[number], skip?: keyof typeof f) =>
    (skip === 'q' || textMatch(f.q, u.projectTitle, u.projectRef, u.narrative, u.organizationName, u.milestoneTitle)) &&
    (skip === 'status' || matchesAny(u.status, f.status)) &&
    (skip === 'sector' || matchesAny(u.sector, f.sector)) &&
    (skip === 'block' || matchesAny(u.blockName, f.block)) &&
    (skip === 'org' || matchesAny(u.organizationName ?? '', f.org)) &&
    (skip === 'project' || matchesAny(u.projectId, f.project));
  const rows = all.filter((u) => pass(u)).sort((a, b) => (a.status === 'SUBMITTED' ? 0 : 1) - (b.status === 'SUBMITTED' ? 0 : 1));
  const fc = (k: keyof typeof f, pick: (u: (typeof all)[number]) => string | null) =>
    facetCounts(
      all.filter((u) => pass(u, k)),
      pick,
    );
  const stC = fc('status', (u) => u.status);
  const sC = fc('sector', (u) => u.sector);
  const bC = fc('block', (u) => u.blockName);
  const oC = fc('org', (u) => u.organizationName);
  const pC = fc('project', (u) => u.projectId);
  const orgs = [...new Set(all.map((u) => u.organizationName).filter(Boolean) as string[])];
  const projects = [...new Map(all.map((u) => [u.projectId, `${u.projectRef} · ${u.projectTitle}`])).entries()];
  const blocks = [...new Set(all.map((u) => u.blockName))].sort();
  const {items, page, totalItems} = paginate(rows, getPage(sp), 10);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <FilterBar
        resultCount={rows.length}
        searchLabel="Search project, narrative or organization"
        facets={[
          {
            key: 'status',
            label: 'Review status',
            options: (['SUBMITTED', 'ACCEPTED', 'RETURNED', 'FLAGGED'] as const).map((s) => ({
              value: s,
              label: UPDATE_LABEL[s],
              count: stC[s] ?? 0,
            })),
          },
          {key: 'sector', label: 'Sector', options: sectorOptions(sC)},
          {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b, label: b, count: bC[b] ?? 0}))},
          {key: 'org', label: 'Agency', options: orgs.map((o) => ({value: o, label: o, count: oC[o] ?? 0}))},
          {key: 'project', label: 'Project', options: projects.map(([id, l]) => ({value: id, label: l, count: pC[id] ?? 0}))},
        ]}
      />
      {items.length === 0 ? (
        <EmptyStateCard title="No progress reports match" description="Agencies submit progress against milestones from their workspace." />
      ) : null}
      {items.map((u) => (
        <SurfaceCard key={u.id} className="min-w-0">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 flex-col gap-0.5">
                <Link href={`/admin/projects/${u.projectId}`} className="break-words text-body-medium text-text-brand hover:underline">
                  {u.projectRef} · {u.projectTitle}
                </Link>
                <span className="text-caption-1-regular text-text-secondary">
                  {u.organizationName ?? 'District office'} · period {formatDate(u.periodStart)} – {formatDate(u.periodEnd)} · submitted{' '}
                  {formatDate(u.createdAt)} by {u.submitterName ?? '—'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <ToneChip tone={UPDATE_TONE[u.status]} label={UPDATE_LABEL[u.status]} />
                {u.isDemo ? <DemoTag compact /> : null}
                {canRecord && !frozen.has(u.projectId) ? <DeleteProgressButton id={u.id} name={`${u.projectRef}, ${formatDate(u.periodStart)} – ${formatDate(u.periodEnd)}`} /> : null}
              </div>
            </div>
            <p className="break-words text-body-2-regular text-text-primary">{u.narrative}</p>
            <div className="flex flex-wrap gap-4 text-caption-1-regular text-text-secondary">
              {u.milestoneTitle ? <span>Milestone: {u.milestoneTitle}</span> : null}
              {u.milestoneProgressPercent !== null ? <span>Reported milestone progress: {u.milestoneProgressPercent}%</span> : null}
              {u.physicalProgressValue ? (
                <span>
                  Physical progress: {formatNumber(Number(u.physicalProgressValue))} {u.physicalProgressUnit ?? ''}
                </span>
              ) : null}
            </div>
            {u.reviewComment ? (
              <p className="text-caption-1-regular text-text-secondary">
                Review ({u.reviewerName ?? 'reviewer'}, {formatDate(u.reviewedAt)}): {u.reviewComment}
              </p>
            ) : null}
            {canReview && u.status === 'SUBMITTED' ? (
              <ProgressReviewButtons updateId={u.id} context={`${u.projectRef} · ${formatDate(u.periodStart)} – ${formatDate(u.periodEnd)}`} />
            ) : null}
          </div>
        </SurfaceCard>
      ))}
      <Paginator page={page} totalItems={totalItems} pageSize={10} />
    </div>
  );
}
