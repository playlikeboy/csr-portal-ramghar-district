import type {Metadata} from 'next';
import Link from 'next/link';
import {DrillBarChart, DrillDonut} from '@/components/admin/charts';
import {DateRangeFilter} from '@/components/admin/date-range-filter';
import {Breadcrumb, BreadcrumbItem} from '@/components/base/breadcrumb/breadcrumb';
import {HelpTip} from '@/components/guide/help-tip';
import {EmptyStateCard, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ProgressBar} from '@/components/ui/progress';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {FINANCIAL_CATEGORIES, MILESTONE_LABEL, SECTOR_META, formatDate, formatINRCompact, formatNumber} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import type {ProjectStatus} from '@/server/db/schema';
import {can} from '@/server/rbac';
import {STATUS_META} from '@/server/workflow';
import {cx} from '@/utils/cx';
import {getFundDashboard} from '@/server/services/funds';
import {ButtonLink} from '@/components/base/buttons/button';
import {getDashboardData} from './data';

export const metadata: Metadata = {title: 'Command centre'};

const q = (params: Record<string, string | string[] | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') p.set(k, Array.isArray(v) ? v.join(',') : v);
  const s = p.toString();
  return s ? `?${s}` : '';
};

function KpiLink({
  label,
  value,
  definition,
  href,
  tone,
}: {
  label: string;
  value: number;
  definition: string;
  href: string;
  tone?: 'warning' | 'danger';
}) {
  return (
    <Link
      href={href}
      title={definition}
      className={cx(
        'flex flex-col gap-1 rounded-3xl border p-4 shadow-2xs transition-colors hover:bg-background-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
        tone === 'danger' && value > 0
          ? 'border-border-error-default/40 bg-background-tertiary-error'
          : tone === 'warning' && value > 0
            ? 'border-border-button-default bg-status-orange-background/30'
            : 'border-border-button-default bg-background-primary-default',
      )}
    >
      <span className="text-body-2-medium text-text-secondary">{label}</span>
      <span className="text-title-1-semibold text-text-primary tabular-nums">{formatNumber(value)}</span>
      <span className="truncate text-caption-1-regular text-text-tertiary">{definition}</span>
    </Link>
  );
}

export default async function CommandCentre({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const actor = await requirePageActor({workspace: 'admin'});
  const sp = await searchParams;
  const range = {from: sp.from, to: sp.to};
  const d = await getDashboardData(range, {block: sp.dBlock, panchayat: sp.dPanchayat});
  const fund = await getFundDashboard();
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
  const attentionCount =
    d.attention.delayedProjects.length +
    d.attention.overdue.length +
    d.attention.pendingProgress.length +
    d.attention.staleInterests.length +
    d.attention.awaitingDecision.length;
  const dashQ = (extra: Record<string, string | undefined>) => `/admin/dashboard${q({...rangeQ, ...extra})}#geography`;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="District overview"
        description="Projects, partners, and progress across Ramgarh."
      />

      {can(actor.role, 'content.manage') ? (
        <SurfaceCard
          title="Portal Content & IT Administration"
          subtitle="Manage public photo slides, district CSR awards, news announcements, user accounts, and system configuration."
        >
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/admin/gallery" size="small" variant="primary">
              Manage Gallery &amp; Slides
            </ButtonLink>
            <ButtonLink href="/admin/awards" size="small" variant="secondary">
              District Awards
            </ButtonLink>
            <ButtonLink href="/admin/news" size="small" variant="secondary">
              News &amp; Updates
            </ButtonLink>
            {can(actor.role, 'user.manage') ? (
              <ButtonLink href="/admin/users" size="small" variant="secondary">
                Users &amp; Roles
              </ButtonLink>
            ) : null}
            {can(actor.role, 'settings.manage') ? (
              <ButtonLink href="/admin/settings" size="small" variant="secondary">
                System Settings
              </ButtonLink>
            ) : null}
          </div>
        </SurfaceCard>
      ) : null}

      <SurfaceCard tone="muted" padding="sm">
        <DateRangeFilter />
      </SurfaceCard>

      <SurfaceCard
        title="District CSR Fund Balance"
        subtitle="Cumulative direct receipts, monthly bank interest, administrative sanctions, and remaining funds."
        action={
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/dc/funds" size="small" variant="primary">
              Manage funds &amp; interest
            </ButtonLink>
            <ButtonLink href="/dc" size="small" variant="secondary">
              DC executive view
            </ButtonLink>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-separator-border bg-background-secondary-default px-3.5 py-2.5">
            <div className="text-caption-1-medium text-text-tertiary">Total Fund Remaining</div>
            <div className="text-title-2-semibold text-text-primary tabular-nums">
              {fund.position ? formatINRCompact(fund.position.availableForAllocation) : '₹0'}
            </div>
          </div>
          <div className="rounded-2xl border border-separator-border bg-background-secondary-default px-3.5 py-2.5">
            <div className="text-caption-1-medium text-text-tertiary">Cumulative Received</div>
            <div className="text-title-2-semibold text-text-primary tabular-nums">
              {fund.position ? formatINRCompact(fund.position.cumulativeReceived) : '₹0'}
            </div>
          </div>
          <div className="rounded-2xl border border-separator-border bg-background-secondary-default px-3.5 py-2.5">
            <div className="text-caption-1-medium text-text-tertiary">Monthly Bank Interest</div>
            <div className="text-title-2-semibold text-text-primary tabular-nums">
              {fund.position ? formatINRCompact(fund.position.interestCredits) : '₹0'}
            </div>
          </div>
          <div className="rounded-2xl border border-separator-border bg-background-secondary-default px-3.5 py-2.5">
            <div className="text-caption-1-medium text-text-tertiary">Allocated Sanctions</div>
            <div className="text-title-2-semibold text-text-primary tabular-nums">
              {fund.position ? formatINRCompact(fund.position.totalAllocated) : '₹0'}
            </div>
          </div>
        </div>
      </SurfaceCard>

      <section className="flex flex-col gap-2">
        <h2 className="text-title-3-semibold text-text-primary">Pipeline</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <KpiLink label="Total proposals" value={k.total} definition="All projects except archived." href={list({})} />
          <KpiLink
            label="Awaiting review"
            value={k.awaitingReview}
            definition="Submitted, under review or returned."
            href={list({status: 'SUBMITTED,UNDER_REVIEW,CHANGES_REQUESTED'})}
            tone="warning"
          />
          <KpiLink
            label="Awaiting decision"
            value={k.awaitingDecision}
            definition="Recommended to the competent authority."
            href={list({status: 'RECOMMENDED'})}
            tone="warning"
          />
          <KpiLink
            label="Approved for listing"
            value={k.approvedForListing}
            definition="Decision recorded, not yet published."
            href={list({status: 'APPROVED_FOR_LISTING'})}
          />
          <KpiLink
            label="Open for partnership"
            value={k.published}
            definition="Published, with or without interest."
            href={list({status: 'PUBLISHED,INTEREST_RECEIVED,PARTNERSHIP_IN_PROGRESS'})}
          />
          <KpiLink label="Active partnerships" value={k.activePartnerships} definition="Partnership records with status Active." href="/admin/partnerships" />
          <KpiLink label="Under implementation" value={k.implementation} definition="Implementation started, on track." href={list({status: 'IMPLEMENTATION'})} />
          <KpiLink label="Delayed" value={k.delayed} definition="Flagged delayed by the district team." href={list({status: 'DELAYED'})} tone="danger" />
          <KpiLink label="Completed" value={k.completed} definition="Completed or closed." href={list({status: 'COMPLETED,CLOSED'})} />
          <KpiLink
            label="Partner enquiries"
            value={k.interestsTotal}
            definition={`${k.interestsOpen} open. An enquiry is not a commitment.`}
            href="/admin/partner-interests"
          />
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-title-3-semibold text-text-primary">Financial picture</h2>
          <HelpTip text="Each category is a different stage of money and is shown separately. They are never added together. The portal does not receive or transfer funds." />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FINANCIAL_CATEGORIES.map((c) => (
            <SurfaceCard key={c.key} padding="sm">
              <div className="flex flex-col gap-1">
                <span className="text-body-2-medium text-text-secondary">{c.label}</span>
                <span className="text-title-2-semibold text-text-primary tabular-nums">{formatINRCompact(moneyValue[c.key])}</span>
                <span className="text-caption-1-regular text-text-tertiary">{c.help}</span>
              </div>
            </SurfaceCard>
          ))}
        </div>
        {money.reported > 0 ? (
          <SurfaceCard tone="muted" padding="sm">
            <ProgressBar
              label="Share of reported expenditure verified"
              value={Math.round((money.verified / money.reported) * 100)}
              showValue
              tone={money.verified / money.reported < 0.8 ? 'warning' : 'success'}
            />
          </SurfaceCard>
        ) : null}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SurfaceCard title="Projects by block">
          <DrillBarChart
            label="Projects"
            data={d.byBlock.map((b) => ({label: b.block, value: b.n, href: list({block: b.block}), secondary: formatINRCompact(b.cost)}))}
            color="teal"
          />
        </SurfaceCard>
        <SurfaceCard title="Estimated cost by block">
          <DrillBarChart
            label="Estimated cost"
            unit="inr"
            data={d.byBlock.map((b) => ({label: b.block, value: b.cost, href: list({block: b.block}), secondary: `${b.n} projects`}))}
            color="indigo"
          />
        </SurfaceCard>
        <SurfaceCard title="Projects by sector">
          <DrillBarChart
            label="Projects"
            layout="horizontal"
            multicolor
            height={300}
            data={d.bySector.map((s) => ({
              label: SECTOR_META[s.sector].label,
              value: s.n,
              href: list({sector: s.sector}),
              secondary: formatINRCompact(s.cost),
            }))}
          />
        </SurfaceCard>
        <SurfaceCard title="Department portfolio">
          <DrillBarChart
            label="Projects"
            layout="horizontal"
            color="blue"
            height={300}
            data={d.byDept.map((x) => ({
              label: x.name,
              value: x.n,
              href: list({department: x.id}),
              secondary: formatINRCompact(x.cost),
            }))}
          />
        </SurfaceCard>
        <SurfaceCard title="Lifecycle status mix" className="lg:col-span-2">
          <DrillDonut
            label="Projects by status"
            data={d.byStatus
              .filter((s) => s.status !== 'ARCHIVED')
              .sort((a, b) => b.n - a.n)
              .map((s) => ({label: STATUS_META[s.status as ProjectStatus].label, value: s.n, href: list({status: s.status})}))}
          />
        </SurfaceCard>
      </div>

      <SurfaceCard>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col gap-1">
              <h2 id="geography" className="text-title-3-semibold text-text-primary">
                Geography drill-down
              </h2>
              <Breadcrumb>
                <BreadcrumbItem href={dashQ({})} current={!sp.dBlock && !sp.dPanchayat}>
                  Ramgarh district
                </BreadcrumbItem>
                {sp.dBlock ? (
                  <BreadcrumbItem href={dashQ({dBlock: sp.dBlock})} current={!sp.dPanchayat}>
                    {`${sp.dBlock} block`}
                  </BreadcrumbItem>
                ) : null}
                {sp.dPanchayat ? <BreadcrumbItem current>{`${sp.dPanchayat} panchayat`}</BreadcrumbItem> : null}
              </Breadcrumb>
            </div>
            <Link href={list({block: sp.dBlock, panchayat: sp.dPanchayat})} className="text-body-2-medium text-text-brand hover:underline">
              Open these projects in the project bank →
            </Link>
          </div>

          {d.drill.level !== 'panchayat' ? (
            d.drill.rows.length === 0 ? (
              <EmptyStateCard title="No projects in this area for the selected period" />
            ) : (
              <SimpleTable headers={[d.drill.level === 'district' ? 'Block' : 'Panchayat', 'Projects', 'Estimated cost', 'Target beneficiaries', 'Share of projects']}>
                {d.drill.rows.map((r) => {
                  const total = d.drill.rows.reduce((a, x) => a + x.n, 0) || 1;
                  return (
                    <SimpleRow key={r.label}>
                      <SimpleCell>
                        <Link
                          href={d.drill.level === 'district' ? dashQ({dBlock: r.label}) : dashQ({dBlock: sp.dBlock, dPanchayat: r.label})}
                          className="text-body-medium text-text-brand hover:underline"
                        >
                          {r.label}
                        </Link>
                      </SimpleCell>
                      <SimpleCell className="tabular-nums">{r.n}</SimpleCell>
                      <SimpleCell className="tabular-nums">{formatINRCompact(r.cost)}</SimpleCell>
                      <SimpleCell className="tabular-nums">{formatNumber(r.ben)}</SimpleCell>
                      <SimpleCell>
                        <div className="min-w-28">
                          <ProgressBar label={`${r.label} share`} value={Math.round((r.n / total) * 100)} showValue />
                        </div>
                      </SimpleCell>
                    </SimpleRow>
                  );
                })}
              </SimpleTable>
            )
          ) : d.drill.projects.length === 0 ? (
            <EmptyStateCard title="No projects in this panchayat" />
          ) : (
            <div className="flex flex-col divide-y divide-separator-border">
              {d.drill.projects.map((p) => (
                <Link
                  key={p.id}
                  href={`/admin/projects/${p.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 hover:opacity-90"
                >
                  <div>
                    <p className="text-body-medium text-text-primary">{p.title}</p>
                    <p className="text-caption-1-regular text-text-secondary">
                      {p.ref} · {SECTOR_META[p.sector].label} · {p.village ?? '—'} · {formatINRCompact(p.cost)}
                    </p>
                  </div>
                  <ProjectStatusBadge status={p.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </SurfaceCard>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SurfaceCard
          title="Needs attention"
          action={
            <ToneChip
              tone={attentionCount > 0 ? 'warning' : 'success'}
              label={String(attentionCount + d.attention.pendingFinancials)}
            />
          }
        >
          {attentionCount === 0 && d.attention.pendingFinancials === 0 ? (
            <EmptyStateCard title="Nothing needs attention right now" />
          ) : (
            <div className="flex flex-col divide-y divide-separator-border">
              {d.attention.awaitingDecision.map((p) => (
                <Link key={`dec-${p.id}`} href={`/admin/projects/${p.id}`} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 hover:opacity-90">
                  <div>
                    <p className="text-body-2-medium text-text-primary">{p.title}</p>
                    <p className="text-caption-1-regular text-text-secondary">{p.ref} · awaiting competent-authority decision</p>
                  </div>
                  <ToneChip tone="warning" label="Decision" />
                </Link>
              ))}
              {d.attention.delayedProjects.map((p) => (
                <Link key={`del-${p.id}`} href={`/admin/projects/${p.id}`} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 hover:opacity-90">
                  <div>
                    <p className="text-body-2-medium text-text-primary">{p.title}</p>
                    <p className="text-caption-1-regular text-text-secondary">{p.ref} · flagged delayed</p>
                  </div>
                  <ToneChip tone="danger" label="Delayed" />
                </Link>
              ))}
              {d.attention.overdue.map((m) => (
                <Link key={`od-${m.id}`} href={`/admin/projects/${m.projectId}?tab=milestones`} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 hover:opacity-90">
                  <div>
                    <p className="text-body-2-medium text-text-primary">{m.title}</p>
                    <p className="text-caption-1-regular text-text-secondary">
                      {m.ref} · due {formatDate(m.dueDate)}
                    </p>
                  </div>
                  <ToneChip tone="danger" label="Overdue" />
                </Link>
              ))}
              {d.attention.pendingProgress.map((u) => (
                <Link key={`pu-${u.id}`} href="/admin/monitoring" className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 hover:opacity-90">
                  <div>
                    <p className="text-body-2-medium text-text-primary">Progress report: {u.projectTitle}</p>
                    <p className="text-caption-1-regular text-text-secondary">
                      {u.ref} · submitted {formatDate(u.createdAt)}
                    </p>
                  </div>
                  <ToneChip tone="info" label="Review" />
                </Link>
              ))}
              {d.attention.staleInterests.map((i) => (
                <Link key={`si-${i.id}`} href="/admin/partner-interests" className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 hover:opacity-90">
                  <div>
                    <p className="text-body-2-medium text-text-primary">
                      {i.org ?? 'Partner'} → {i.projectTitle}
                    </p>
                    <p className="text-caption-1-regular text-text-secondary">
                      {i.ref} · follow-up {i.due ? `due ${formatDate(i.due)}` : 'not acknowledged for 7+ days'}
                    </p>
                  </div>
                  <ToneChip tone="warning" label="Follow up" />
                </Link>
              ))}
              {d.attention.pendingFinancials > 0 ? (
                <Link href="/admin/financials" className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="text-body-2-medium text-text-primary">{d.attention.pendingFinancials} financial report(s) awaiting verification</span>
                  <ToneChip tone="info" label="Verify" />
                </Link>
              ) : null}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard title="Milestones due in 30 days">
          {d.upcoming.length === 0 ? (
            <EmptyStateCard title="No milestones due in the next 30 days" />
          ) : (
            <div className="flex flex-col divide-y divide-separator-border">
              {d.upcoming.map((m) => (
                <Link key={m.id} href={`/admin/projects/${m.projectId}?tab=milestones`} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 hover:opacity-90">
                  <div>
                    <p className="text-body-2-medium text-text-primary">{m.title}</p>
                    <p className="text-caption-1-regular text-text-secondary">
                      {m.ref} · {m.projectTitle} · due {formatDate(m.dueDate)} · {m.progress}%
                    </p>
                  </div>
                  <ToneChip tone={MILESTONE_LABEL[m.status].tone} label={MILESTONE_LABEL[m.status].label} />
                </Link>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
