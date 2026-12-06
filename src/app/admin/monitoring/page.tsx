import type {Metadata} from 'next';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {ProgressBar} from '@/components/ui/progress';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Divider} from '@astryxdesign/core/Divider';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {eq} from 'drizzle-orm';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {can} from '@/server/rbac';
import {listAllMilestones, listEvidenceByProject, listProgressUpdates, milestoneTiming, projectHealth} from '@/server/services/monitoring-review';
import {MILESTONE_LABEL, SECTOR_META, formatDate, formatNumber} from '@/lib/format';
import {DemoTag, KpiTile, PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {ViewTabs} from '@/components/admin/view-tabs';
import {FilterBar, type FacetDef} from '@/components/partners/filter-bar';
import {Paginator} from '@/components/partners/paginator';
import {facetCounts, getMany, getOne, getPage, matchesAny, paginate, PAGE_SIZE, textMatch, withParams, type SearchParams} from '@/components/partners/params';
import {ProgressReviewButtons} from '@/components/monitoring/review-actions';
import {RankedBars} from '@/components/monitoring/charts';

export const metadata: Metadata = {title: 'Monitoring'};

const TIMING_LABEL_BASE = {OVERDUE: 'Overdue', DUE_SOON: 'Due in 14 days', UPCOMING: 'Upcoming', DONE: 'Completed'} as const;
const TIMING_TONE = {OVERDUE: 'error', DUE_SOON: 'warning', UPCOMING: 'neutral', DONE: 'success'} as const;
const UPDATE_TONE = {SUBMITTED: 'info', ACCEPTED: 'success', RETURNED: 'warning', FLAGGED: 'error'} as const;
const UPDATE_LABEL = {SUBMITTED: 'Awaiting review', ACCEPTED: 'Accepted', RETURNED: 'Returned', FLAGGED: 'Discrepancy flagged'} as const;
const HEALTH = {ON_TRACK: {label: 'On track', dot: 'success'}, WATCH: {label: 'Watch', dot: 'warning'}, CRITICAL: {label: 'Critical', dot: 'error'}} as const;
const BADGE = {neutral: 'neutral', info: 'info', success: 'success', warning: 'warning', error: 'error'} as const;

const sectorOptions = (counts: Record<string, number>) => Object.entries(SECTOR_META).map(([v, m]) => ({value: v, label: m.label, count: counts[v] ?? 0}));
const monthKey = (d: string) => d.slice(0, 7);
const monthLabel = (k: string) => new Date(`${k}-01T00:00:00`).toLocaleDateString('en-IN', {month: 'long', year: 'numeric'});

export default async function MonitoringPage({searchParams}: {searchParams: Promise<SearchParams>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'project.view_internal'});
  const sp = await searchParams;
  const base = '/admin/monitoring';
  const view = (['milestones', 'timeline', 'updates', 'health'] as const).find((v) => v === getOne(sp, 'view')) ?? 'health';
  const [milestones, updates, health] = await Promise.all([listAllMilestones(), listProgressUpdates(), projectHealth()]);
  const today = new Date().toISOString().slice(0, 10);
  // "Due soon" window from System settings (milestone_due_soon_days); 14 days when not set.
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
    <VStack gap={5} padding={6}>
      <PageHeader
        title="Monitoring"
        description="Implementation health across all partnered projects: milestones, progress reports awaiting review, and projects that need attention."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Monitoring'}]}
      />
      <Grid columns={{minWidth: 180, repeat: 'fit'}} gap={3}>
        <KpiTile label="Projects monitored" value={health.length} definition="Partnership formalized, under implementation or delayed." />
        <KpiTile label="Critical" value={critical} definition="Flagged delayed, or more than one overdue milestone." />
        <KpiTile label="Overdue milestones" value={overdue} definition="Past due date and not completed." />
        <KpiTile label={`Due in ${soonDays} days`} value={dueSoon} definition={`Not completed, due within the next ${soonDays} days (set in System settings).`} />
        <KpiTile label="Reports awaiting review" value={pending} definition="Progress updates submitted by agencies and not yet reviewed." />
      </Grid>
      <ViewTabs current={view} views={tabs} />
      {view === 'health' ? <HealthView rows={health} sp={sp} /> : null}
      {view === 'milestones' || view === 'timeline' ? <MilestonesView rows={milestones} sp={sp} today={today} soonDays={soonDays} timeline={view === 'timeline'} /> : null}
      {view === 'updates' ? <UpdatesView rows={updates} sp={sp} canReview={can(actor.role, 'progress.review')} /> : null}
    </VStack>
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
  const rows = all.filter((r) => pass(r)).sort((a, b) => ['CRITICAL', 'WATCH', 'ON_TRACK'].indexOf(a.health) - ['CRITICAL', 'WATCH', 'ON_TRACK'].indexOf(b.health));
  const fc = (k: keyof typeof f, pick: (r: (typeof all)[number]) => string) => facetCounts(all.filter((r) => pass(r, k)), pick);
  const hC = fc('health', (r) => r.health);
  const sC = fc('sector', (r) => r.sector);
  const bC = fc('block', (r) => r.blockName);
  const dC = fc('dept', (r) => r.departmentId);
  const depts = [...new Map(all.map((r) => [r.departmentId, r.departmentName])).entries()];
  const blocks = [...new Set(all.map((r) => r.blockName))].sort();
  const evidence = await listEvidenceByProject(rows.map((r) => r.projectId));
  const byBlock = Object.entries(facetCounts(rows.filter((r) => r.health !== 'ON_TRACK'), (r) => r.blockName))
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => ({label: k, value: v, href: withParams('/admin/monitoring', sp, {block: k})}));
  const facets: FacetDef[] = [
    {key: 'health', label: 'Health', options: (['CRITICAL', 'WATCH', 'ON_TRACK'] as const).map((h) => ({value: h, label: HEALTH[h].label, count: hC[h] ?? 0}))},
    {key: 'sector', label: 'Sector', options: sectorOptions(sC)},
    {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b, label: b, count: bC[b] ?? 0}))},
    {key: 'dept', label: 'Department', options: depts.map(([id, n]) => ({value: id, label: n, count: dC[id] ?? 0}))},
  ];

  return (
    <VStack gap={4}>
      <FilterBar facets={facets} resultCount={rows.length} searchLabel="Search project" />
      {rows.length === 0 ? (
        <EmptyState title="No projects under implementation match" description="Projects appear here once a partnership is formalized." />
      ) : (
        <Grid columns={{minWidth: 340, repeat: 'fit'}} gap={3}>
          {rows.map((r) => {
            const ev = evidence.filter((e) => e.projectId === r.projectId);
            return (
              <Card key={r.projectId}>
                <VStack gap={2}>
                  <HStack gap={2} vAlign="center" hAlign="between">
                    <StatusDot variant={HEALTH[r.health].dot} label={HEALTH[r.health].label} />
                    <ProjectStatusBadge status={r.projectStatus} />
                  </HStack>
                  <VStack gap={0.5}>
                    <Link href={`/admin/projects/${r.projectId}`}>{r.projectTitle}</Link>
                    <Text type="supporting" size="sm">
                      {r.projectRef} · {r.blockName} · {r.departmentName}
                    </Text>
                  </VStack>
                  <ProgressBar label="Average milestone progress" value={r.avgProgress} hasValueLabel variant={r.health === 'CRITICAL' ? 'error' : r.health === 'WATCH' ? 'warning' : 'success'} />
                  <HStack gap={3} wrap="wrap">
                    <Text size="sm">{r.milestoneCount} milestones</Text>
                    <Text size="sm">{r.overdue} overdue</Text>
                    <Text size="sm">Last report: {r.daysSinceUpdate === null ? 'never' : `${r.daysSinceUpdate} days ago`}</Text>
                    <Text size="sm">{ev.length} evidence files</Text>
                  </HStack>
                  {r.flags.length ? (
                    <HStack gap={1} wrap="wrap">
                      {r.flags.map((fl) => (
                        <Badge key={fl} variant={r.health === 'CRITICAL' ? 'error' : 'warning'} label={fl} />
                      ))}
                    </HStack>
                  ) : (
                    <Text type="supporting" size="sm">
                      No issues detected.
                    </Text>
                  )}
                  <HStack gap={2}>
                    <Link href={`/admin/monitoring?view=milestones&project=${r.projectId}`}>Milestones</Link>
                    <Link href={`/admin/monitoring?view=updates&project=${r.projectId}`}>Reports</Link>
                    <Link href={`/admin/financials?project=${r.projectId}`}>Financials</Link>
                  </HStack>
                </VStack>
              </Card>
            );
          })}
        </Grid>
      )}
      <Card>
        <VStack gap={2}>
          <Heading level={3}>Projects needing attention, by block</Heading>
          <Text type="supporting" size="sm">
            Watch or critical projects. Click a bar to filter.
          </Text>
          <RankedBars data={byBlock} />
        </VStack>
      </Card>
    </VStack>
  );
}

/* ───────── Milestones + timeline ───────── */

function MilestonesView({rows: all, sp, today, soonDays, timeline}: {rows: Awaited<ReturnType<typeof listAllMilestones>>; sp: SearchParams; today: string; soonDays: number; timeline: boolean}) {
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
  const fc = (k: keyof typeof f, pick: (m: (typeof all)[number]) => string) => facetCounts(all.filter((m) => pass(m, k)), pick);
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

  const row = (m: (typeof all)[number]) => {
    const t = timing(m);
    const meta = MILESTONE_LABEL[m.status];
    return (
      <TableRow key={m.id}>
        <TableCell>
          <VStack gap={0.5}>
            <Text weight="medium">{m.title}</Text>
            {m.ownerName ? (
              <Text type="supporting" size="sm">
                {m.ownerName}
              </Text>
            ) : null}
          </VStack>
        </TableCell>
        <TableCell>
          <VStack gap={0.5}>
            <Link href={`/admin/projects/${m.projectId}`}>{m.projectRef}</Link>
            <Text type="supporting" size="sm">
              {m.blockName}
            </Text>
          </VStack>
        </TableCell>
        <TableCell>
          <VStack gap={0.5}>
            <Text hasTabularNumbers>{formatDate(m.dueDate)}</Text>
            <Badge variant={TIMING_TONE[t]} label={TIMING_LABEL[t]} />
          </VStack>
        </TableCell>
        <TableCell>
          <Badge variant={BADGE[meta.tone]} label={meta.label} />
        </TableCell>
        <TableCell>
          <ProgressBar label={`${m.title} progress`} isLabelHidden value={m.progressPercent} hasValueLabel variant={t === 'DONE' ? 'success' : t === 'OVERDUE' ? 'error' : 'accent'} />
        </TableCell>
      </TableRow>
    );
  };
  const header = (
    <TableHeader>
      <TableRow>
        <TableHeaderCell>Milestone</TableHeaderCell>
        <TableHeaderCell>Project</TableHeaderCell>
        <TableHeaderCell>Due</TableHeaderCell>
        <TableHeaderCell>Status</TableHeaderCell>
        <TableHeaderCell>Progress</TableHeaderCell>
      </TableRow>
    </TableHeader>
  );

  if (timeline) {
    const months = [...new Set(rows.map((m) => monthKey(m.dueDate)))].sort();
    const thisMonth = monthKey(today);
    return (
      <VStack gap={4}>
        <FilterBar facets={facets} resultCount={rows.length} searchLabel="Search milestone, project or owner" />
        {months.length === 0 ? <EmptyState title="No milestones match these filters" /> : null}
        {months.map((k) => {
          const ms = rows.filter((m) => monthKey(m.dueDate) === k);
          const late = ms.filter((m) => timing(m) === 'OVERDUE').length;
          return (
            <Card key={k} variant={k === thisMonth ? 'default' : 'muted'}>
              <VStack gap={2}>
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Heading level={3}>{monthLabel(k)}</Heading>
                  {k === thisMonth ? <Badge variant="blue" label="This month" /> : null}
                  <Text type="supporting">
                    {ms.length} due{late ? ` · ${late} overdue` : ''}
                  </Text>
                </HStack>
                <Divider />
                <Table density="compact">
                  {header}
                  <TableBody>{ms.map(row)}</TableBody>
                </Table>
              </VStack>
            </Card>
          );
        })}
      </VStack>
    );
  }

  const {items, page, totalItems} = paginate(rows, getPage(sp));
  return (
    <VStack gap={4}>
      <FilterBar facets={facets} resultCount={rows.length} searchLabel="Search milestone, project or owner" />
      <Card padding={0}>
        {items.length === 0 ? (
          <EmptyState title="No milestones match these filters" />
        ) : (
          <Table density="balanced" hasHover>
            {header}
            <TableBody>{items.map(row)}</TableBody>
          </Table>
        )}
      </Card>
      <Paginator page={page} totalItems={totalItems} pageSize={PAGE_SIZE} />
    </VStack>
  );
}

/* ───────── Progress review queue ───────── */

function UpdatesView({rows: all, sp, canReview}: {rows: Awaited<ReturnType<typeof listProgressUpdates>>; sp: SearchParams; canReview: boolean}) {
  const f = {q: getOne(sp, 'q'), status: getMany(sp, 'status'), sector: getMany(sp, 'sector'), block: getMany(sp, 'block'), org: getMany(sp, 'org'), project: getMany(sp, 'project')};
  const pass = (u: (typeof all)[number], skip?: keyof typeof f) =>
    (skip === 'q' || textMatch(f.q, u.projectTitle, u.projectRef, u.narrative, u.organizationName, u.milestoneTitle)) &&
    (skip === 'status' || matchesAny(u.status, f.status)) &&
    (skip === 'sector' || matchesAny(u.sector, f.sector)) &&
    (skip === 'block' || matchesAny(u.blockName, f.block)) &&
    (skip === 'org' || matchesAny(u.organizationName ?? '', f.org)) &&
    (skip === 'project' || matchesAny(u.projectId, f.project));
  const rows = all.filter((u) => pass(u)).sort((a, b) => (a.status === 'SUBMITTED' ? 0 : 1) - (b.status === 'SUBMITTED' ? 0 : 1));
  const fc = (k: keyof typeof f, pick: (u: (typeof all)[number]) => string | null) => facetCounts(all.filter((u) => pass(u, k)), pick);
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
    <VStack gap={4}>
      <FilterBar
        resultCount={rows.length}
        searchLabel="Search project, narrative or organization"
        facets={[
          {key: 'status', label: 'Review status', options: (['SUBMITTED', 'ACCEPTED', 'RETURNED', 'FLAGGED'] as const).map((s) => ({value: s, label: UPDATE_LABEL[s], count: stC[s] ?? 0}))},
          {key: 'sector', label: 'Sector', options: sectorOptions(sC)},
          {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b, label: b, count: bC[b] ?? 0}))},
          {key: 'org', label: 'Agency', options: orgs.map((o) => ({value: o, label: o, count: oC[o] ?? 0}))},
          {key: 'project', label: 'Project', options: projects.map(([id, l]) => ({value: id, label: l, count: pC[id] ?? 0}))},
        ]}
      />
      {items.length === 0 ? <EmptyState title="No progress reports match" description="Agencies submit progress against milestones from their workspace." /> : null}
      {items.map((u) => (
        <Card key={u.id}>
          <VStack gap={3}>
            <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
              <VStack gap={0.5}>
                <Link href={`/admin/projects/${u.projectId}`}>
                  {u.projectRef} · {u.projectTitle}
                </Link>
                <Text type="supporting" size="sm">
                  {u.organizationName ?? 'Organization'} · period {formatDate(u.periodStart)} – {formatDate(u.periodEnd)} · submitted {formatDate(u.createdAt)} by {u.submitterName ?? '—'}
                </Text>
              </VStack>
              <HStack gap={1}>
                <Badge variant={UPDATE_TONE[u.status]} label={UPDATE_LABEL[u.status]} />
                {u.isDemo ? <DemoTag compact /> : null}
              </HStack>
            </HStack>
            <Text as="p">{u.narrative}</Text>
            <HStack gap={4} wrap="wrap">
              {u.milestoneTitle ? <Text size="sm">Milestone: {u.milestoneTitle}</Text> : null}
              {u.milestoneProgressPercent !== null ? <Text size="sm">Reported milestone progress: {u.milestoneProgressPercent}%</Text> : null}
              {u.physicalProgressValue ? (
                <Text size="sm">
                  Physical progress: {formatNumber(Number(u.physicalProgressValue))} {u.physicalProgressUnit ?? ''}
                </Text>
              ) : null}
            </HStack>
            {u.reviewComment ? (
              <Text type="supporting" size="sm">
                Review ({u.reviewerName ?? 'reviewer'}, {formatDate(u.reviewedAt)}): {u.reviewComment}
              </Text>
            ) : null}
            {canReview && u.status === 'SUBMITTED' ? <ProgressReviewButtons updateId={u.id} context={`${u.projectRef} · ${formatDate(u.periodStart)} – ${formatDate(u.periodEnd)}`} /> : null}
          </VStack>
        </Card>
      ))}
      <Paginator page={page} totalItems={totalItems} pageSize={10} />
    </VStack>
  );
}
