import type {Metadata} from 'next';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {List, ListItem} from '@astryxdesign/core/List';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Breadcrumbs, BreadcrumbItem} from '@astryxdesign/core/Breadcrumbs';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {Link} from '@astryxdesign/core/Link';
import {ProgressBar} from '@/components/ui/progress';
import {InfoTip} from '@astryxdesign/core/InfoTip';
import {requirePageActor} from '@/server/authz';
import {isDemoMode} from '@/server/env';
import {STATUS_META} from '@/server/workflow';
import type {ProjectStatus} from '@/server/db/schema';
import {FINANCIAL_CATEGORIES, formatDate, formatINRCompact, formatNumber, MILESTONE_LABEL, SECTOR_META} from '@/lib/format';
import {DemoTag, PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {DrillBarChart, DrillDonut} from '@/components/admin/charts';
import {DateRangeFilter} from '@/components/admin/date-range-filter';
import {getDashboardData} from './data';

export const metadata: Metadata = {title: 'Command centre'};

const q = (params: Record<string, string | string[] | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') p.set(k, Array.isArray(v) ? v.join(',') : v);
  const s = p.toString();
  return s ? `?${s}` : '';
};

function KpiLink({label, value, definition, href, tone}: {label: string; value: number; definition: string; href: string; tone?: 'warning' | 'danger'}) {
  return (
    <ClickableCard label={`${label}: ${value}. Open filtered list`} href={href} variant={tone === 'danger' && value > 0 ? 'red' : tone === 'warning' && value > 0 ? 'orange' : 'default'}>
      <VStack gap={1}>
        <Text type="supporting" size="sm">
          {label}
        </Text>
        <Text size="3xl" weight="semibold" hasTabularNumbers>
          {formatNumber(value)}
        </Text>
        <Text type="supporting" size="xsm">
          {definition}
        </Text>
      </VStack>
    </ClickableCard>
  );
}

export default async function CommandCentre({searchParams}: {searchParams: Promise<Record<string, string | undefined>>}) {
  const actor = await requirePageActor({workspace: 'admin'});
  const sp = await searchParams;
  const range = {from: sp.from, to: sp.to};
  const d = await getDashboardData(range, {block: sp.dBlock, panchayat: sp.dPanchayat});
  const rangeQ = {from: range.from, to: range.to};
  const list = (extra: Record<string, string | undefined>) => `/admin/projects${q({...rangeQ, ...extra})}`;
  const k = d.kpis;
  const money = d.money;
  const moneyValue: Record<string, number> = {
    estimatedBudget: money.estimated,
    approvedBudget: money.approved,
    csrCommitment: money.commitment,
    fundsReleased: money.released,
    expenditureReported: money.reported,
    expenditureVerified: money.verified,
    otherSchemeFunding: money.other,
  };
  const attentionCount = d.attention.delayedProjects.length + d.attention.overdue.length + d.attention.pendingProgress.length + d.attention.staleInterests.length + d.attention.awaitingDecision.length;
  const dashQ = (extra: Record<string, string | undefined>) => `/admin/dashboard${q({...rangeQ, ...extra})}#geography`;

  return (
    <VStack gap={6} padding={6}>
      <PageHeader
        title={`Command centre`}
        description={`Welcome, ${actor.name}. A live view of Ramgarh's CSR project bank — click any number, bar or slice to drill into the records behind it.`}
        eyebrow={isDemoMode() ? <DemoTag compact /> : undefined}
      />
      <Card variant="muted">
        <DateRangeFilter />
      </Card>

      {/* Pipeline KPIs */}
      <VStack gap={2}>
        <Heading level={2}>Pipeline</Heading>
        <Grid columns={{minWidth: 150, max: 5, repeat: 'fill'}} gap={3}>
          <KpiLink label="Total proposals" value={k.total} definition="All projects except archived." href={list({})} />
          <KpiLink label="Awaiting review" value={k.awaitingReview} definition="Submitted, under review or returned." href={list({status: 'SUBMITTED,UNDER_REVIEW,CHANGES_REQUESTED'})} tone="warning" />
          <KpiLink label="Awaiting decision" value={k.awaitingDecision} definition="Recommended to the competent authority." href={list({status: 'RECOMMENDED'})} tone="warning" />
          <KpiLink label="Approved for listing" value={k.approvedForListing} definition="Decision recorded, not yet published." href={list({status: 'APPROVED_FOR_LISTING'})} />
          <KpiLink label="Open for partnership" value={k.published} definition="Published, with or without interest." href={list({status: 'PUBLISHED,INTEREST_RECEIVED,PARTNERSHIP_IN_PROGRESS'})} />
          <KpiLink label="Active partnerships" value={k.activePartnerships} definition="Partnership records with status Active." href="/admin/partnerships" />
          <KpiLink label="Under implementation" value={k.implementation} definition="Implementation started, on track." href={list({status: 'IMPLEMENTATION'})} />
          <KpiLink label="Delayed" value={k.delayed} definition="Flagged delayed by the district team." href={list({status: 'DELAYED'})} tone="danger" />
          <KpiLink label="Completed" value={k.completed} definition="Completed or closed." href={list({status: 'COMPLETED,CLOSED'})} />
          <KpiLink label="Partner enquiries" value={k.interestsTotal} definition={`${k.interestsOpen} open. An enquiry is not a commitment.`} href="/admin/partner-interests" />
        </Grid>
      </VStack>

      {/* Financial categories — never summed */}
      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          <Heading level={2}>Financial picture</Heading>
          <InfoTip content="Each category is a different stage of money and is shown separately. They are never added together. The portal does not receive or transfer funds." />
        </HStack>
        <Grid columns={{minWidth: 150, max: 4, repeat: 'fill'}} gap={3}>
          {FINANCIAL_CATEGORIES.map((c) => (
            <Card key={c.key}>
              <VStack gap={1}>
                <Text type="supporting" size="sm">
                  {c.label}
                </Text>
                <Text size="2xl" weight="semibold" hasTabularNumbers>
                  {formatINRCompact(moneyValue[c.key])}
                </Text>
                <Text type="supporting" size="xsm">
                  {c.help}
                </Text>
              </VStack>
            </Card>
          ))}
        </Grid>
        {money.reported > 0 ? (
          <Card variant="muted">
            <VStack gap={1}>
              <Text size="sm" weight="semibold">
                Verification coverage
              </Text>
              <ProgressBar label="Share of reported expenditure verified" value={Math.round((money.verified / money.reported) * 100)} hasValueLabel variant={money.verified / money.reported < 0.8 ? 'warning' : 'success'} />
              <Text type="supporting" size="xsm">
                Verified ÷ reported expenditure across all financial reports in this period.
              </Text>
            </VStack>
          </Card>
        ) : null}
      </VStack>

      {/* Distribution charts */}
      <Grid columns={{minWidth: 380, repeat: 'fit'}} gap={4}>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>Projects by block</Heading>
            <Text type="supporting" size="sm">
              Click a bar to open that block&apos;s projects.
            </Text>
            <DrillBarChart
              label="Projects"
              data={d.byBlock.map((b) => ({label: b.block, value: b.n, href: list({block: b.block}), secondary: formatINRCompact(b.cost)}))}
              color="teal"
            />
          </VStack>
        </Card>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>Estimated cost by block</Heading>
            <Text type="supporting" size="sm">
              Department estimates at proposal stage.
            </Text>
            <DrillBarChart label="Estimated cost" unit="inr" data={d.byBlock.map((b) => ({label: b.block, value: b.cost, href: list({block: b.block}), secondary: `${b.n} projects`}))} color="indigo" />
          </VStack>
        </Card>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>Projects by sector</Heading>
            <DrillBarChart
              label="Projects"
              layout="horizontal"
              multicolor
              height={300}
              data={d.bySector.map((s) => ({label: SECTOR_META[s.sector].label, value: s.n, href: list({sector: s.sector}), secondary: formatINRCompact(s.cost)}))}
            />
          </VStack>
        </Card>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>Department portfolio</Heading>
            <DrillBarChart label="Projects" layout="horizontal" color="blue" height={300} data={d.byDept.map((x) => ({label: x.name, value: x.n, href: list({department: x.id}), secondary: formatINRCompact(x.cost)}))} />
          </VStack>
        </Card>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>Lifecycle status mix</Heading>
            <DrillDonut
              label="Projects by status"
              data={d.byStatus
                .filter((s) => s.status !== 'ARCHIVED')
                .sort((a, b) => b.n - a.n)
                .map((s) => ({label: STATUS_META[s.status as ProjectStatus].label, value: s.n, href: list({status: s.status})}))}
            />
          </VStack>
        </Card>
      </Grid>

      {/* Geography drill-down */}
      <Card>
        <VStack gap={3}>
          <HStack gap={2} hAlign="between" wrap="wrap" vAlign="center">
            <VStack gap={1}>
              <Heading level={2} id="geography">
                Geography drill-down
              </Heading>
              <Breadcrumbs>
                <BreadcrumbItem href={dashQ({})}>Ramgarh district</BreadcrumbItem>
                {sp.dBlock ? <BreadcrumbItem href={dashQ({dBlock: sp.dBlock})}>{`${sp.dBlock} block`}</BreadcrumbItem> : null}
                {sp.dPanchayat ? <BreadcrumbItem>{`${sp.dPanchayat} panchayat`}</BreadcrumbItem> : null}
              </Breadcrumbs>
            </VStack>
            <Link href={list({block: sp.dBlock, panchayat: sp.dPanchayat})}>Open these projects in the project bank →</Link>
          </HStack>
          {d.drill.level !== 'panchayat' ? (
            d.drill.rows.length === 0 ? (
              <EmptyState isCompact title="No projects in this area for the selected period" />
            ) : (
              <Table density="compact" hasHover>
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>{d.drill.level === 'district' ? 'Block' : 'Panchayat'}</TableHeaderCell>
                    <TableHeaderCell>Projects</TableHeaderCell>
                    <TableHeaderCell>Estimated cost</TableHeaderCell>
                    <TableHeaderCell>Target beneficiaries</TableHeaderCell>
                    <TableHeaderCell>Share of projects</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {d.drill.rows.map((r) => {
                    const total = d.drill.rows.reduce((a, x) => a + x.n, 0) || 1;
                    return (
                      <TableRow key={r.label}>
                        <TableCell>
                          <Link href={d.drill.level === 'district' ? dashQ({dBlock: r.label}) : dashQ({dBlock: sp.dBlock, dPanchayat: r.label})}>{r.label}</Link>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{r.n}</Text>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{formatINRCompact(r.cost)}</Text>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{formatNumber(r.ben)}</Text>
                        </TableCell>
                        <TableCell>
                          <ProgressBar label={`${r.label} share`} isLabelHidden value={Math.round((r.n / total) * 100)} hasValueLabel />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )
          ) : d.drill.projects.length === 0 ? (
            <EmptyState isCompact title="No projects in this panchayat" />
          ) : (
            <List hasDividers>
              {d.drill.projects.map((p) => (
                <ListItem
                  key={p.id}
                  href={`/admin/projects/${p.id}`}
                  label={p.title}
                  description={`${p.ref} · ${SECTOR_META[p.sector].label} · ${p.village ?? '—'} · ${formatINRCompact(p.cost)}`}
                  endContent={<ProjectStatusBadge status={p.status} />}
                />
              ))}
            </List>
          )}
        </VStack>
      </Card>

      {/* Attention + milestones */}
      <Grid columns={{minWidth: 380, repeat: 'fit'}} gap={4}>
        <Card>
          <VStack gap={3}>
            <HStack gap={2} vAlign="center">
              <Heading level={2}>Needs attention</Heading>
              <Badge variant={attentionCount > 0 ? 'warning' : 'success'} label={String(attentionCount + d.attention.pendingFinancials)} />
            </HStack>
            {attentionCount === 0 && d.attention.pendingFinancials === 0 ? (
              <EmptyState isCompact title="Nothing needs attention right now" />
            ) : (
              <List hasDividers density="compact">
                {d.attention.awaitingDecision.map((p) => (
                  <ListItem key={`dec-${p.id}`} href={`/admin/projects/${p.id}`} label={p.title} description={`${p.ref} · awaiting competent-authority decision`} endContent={<Badge variant="warning" label="Decision" />} />
                ))}
                {d.attention.delayedProjects.map((p) => (
                  <ListItem key={`del-${p.id}`} href={`/admin/projects/${p.id}`} label={p.title} description={`${p.ref} · flagged delayed`} endContent={<Badge variant="error" label="Delayed" />} />
                ))}
                {d.attention.overdue.map((m) => (
                  <ListItem key={`od-${m.id}`} href={`/admin/projects/${m.projectId}?tab=milestones`} label={m.title} description={`${m.ref} · due ${formatDate(m.dueDate)}`} endContent={<Badge variant="error" label="Overdue" />} />
                ))}
                {d.attention.pendingProgress.map((u) => (
                  <ListItem key={`pu-${u.id}`} href="/admin/monitoring" label={`Progress report: ${u.projectTitle}`} description={`${u.ref} · submitted ${formatDate(u.createdAt)}`} endContent={<Badge variant="info" label="Review" />} />
                ))}
                {d.attention.staleInterests.map((i) => (
                  <ListItem key={`si-${i.id}`} href="/admin/partner-interests" label={`${i.org ?? 'Partner'} → ${i.projectTitle}`} description={`${i.ref} · follow-up ${i.due ? `due ${formatDate(i.due)}` : 'not acknowledged for 7+ days'}`} endContent={<Badge variant="warning" label="Follow up" />} />
                ))}
                {d.attention.pendingFinancials > 0 ? (
                  <ListItem href="/admin/financials" label={`${d.attention.pendingFinancials} financial report(s) awaiting verification`} endContent={<Badge variant="info" label="Verify" />} />
                ) : null}
              </List>
            )}
          </VStack>
        </Card>
        <Card>
          <VStack gap={3}>
            <Heading level={2}>Milestones due in 30 days</Heading>
            {d.upcoming.length === 0 ? (
              <EmptyState isCompact title="No milestones due in the next 30 days" />
            ) : (
              <List hasDividers density="compact">
                {d.upcoming.map((m) => (
                  <ListItem
                    key={m.id}
                    href={`/admin/projects/${m.projectId}?tab=milestones`}
                    label={m.title}
                    description={`${m.ref} · ${m.projectTitle} · due ${formatDate(m.dueDate)} · ${m.progress}%`}
                    endContent={<Badge variant={MILESTONE_LABEL[m.status].tone === 'error' ? 'error' : MILESTONE_LABEL[m.status].tone === 'warning' ? 'warning' : 'neutral'} label={MILESTONE_LABEL[m.status].label} />}
                  />
                ))}
              </List>
            )}
          </VStack>
        </Card>
      </Grid>
    </VStack>
  );
}
