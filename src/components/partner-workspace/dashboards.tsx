import 'server-only';
import Link from 'next/link';
import {ButtonLink} from '@/components/base/buttons/button';
import {AlertBanner, DemoTag, EmptyStateCard, KpiTile, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ClientPagedNodes} from '@/components/ui/list-pagination';
import {ProgressBar} from '@/components/ui/progress';
import {INTEREST_LABEL, MILESTONE_LABEL, SECTOR_META, formatDate, formatINRCompact, formatNumber, todayIST} from '@/lib/format';
import type {Actor} from '@/server/authz';
import {agencyOverview, discoverProjects, listBookmarked, listOwnInterests, listOwnPartnerships, parseDiscoveryFilters, partnerMonitoring} from '@/server/services/partner';
import {getPartnerFundWorkspace} from '@/server/services/partner-funds';
import {VerificationBanner} from './views';

const OPEN_INTEREST = ['NEW', 'ACKNOWLEDGED', 'MEETING_SCHEDULED', 'DUE_DILIGENCE'];

export async function CorporateDashboard({actor}: {actor: Actor}) {
  const [disc, interests, partnerships, saved, mon, fundData] = await Promise.all([
    discoverProjects(actor, {...parseDiscoveryFilters({}), openOnly: true}),
    listOwnInterests(actor),
    listOwnPartnerships(actor),
    listBookmarked(actor),
    partnerMonitoring(actor),
    getPartnerFundWorkspace(actor),
  ]);
  const org = disc.org;
  const open = interests.filter((r) => OPEN_INTEREST.includes(r.interest.status));
  const recommended = disc.rows.filter((r) => !r.ownInterestStatus).slice(0, 3);
  const nextSteps = open.filter((r) => r.interest.nextAction).slice(0, 5);
  const firstName = actor.name.split(' ')[0];

  return (
    <div className="mx-auto flex min-w-0 max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        dataTour="dash-header"
        title={`Welcome, ${firstName}`}
        description={`Hello, ${firstName}. Manage CSR funds sent, track approvals, and explore district projects for ${org.displayName ?? org.legalName}.`}
        actions={
          <div className="flex max-w-full flex-wrap gap-2">
            <ButtonLink variant="primary" href="/corporate/funds">
              Manage CSR Funds Sent
            </ButtonLink>
            <ButtonLink variant="secondary" href="/corporate/projects">
              Discover projects
            </ButtonLink>
          </div>
        }
      />

      <VerificationBanner org={org} profileHref="/corporate/profile" documentsHref="/corporate/documents" />

      {fundData.kpis.returnedCount > 0 ? (
        <AlertBanner
          tone="warning"
          title={`${fundData.kpis.returnedCount} CSR fund submission(s) returned by Nodal Officer`}
          description="Open CSR Funds Sent to review the Nodal Officer’s remarks and resubmit your remittance details."
          action={
            <ButtonLink href="/corporate/funds" size="small" variant="primary">
              Review Returned Entries
            </ButtonLink>
          }
        />
      ) : null}

      <div data-tour="dash-kpis" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile
          label="Approved Funds Sent"
          value={formatINRCompact(fundData.kpis.approvedTotal)}
          definition="Credited in District CSR Passbook"
        />
        <KpiTile
          label="Pending Nodal Approval"
          value={formatINRCompact(fundData.kpis.pendingTotal)}
          definition={`${fundData.kpis.pendingCount} remittance(s) awaiting verification`}
        />
        <KpiTile label="Open CSR Interests" value={open.length} definition="Active conversations with district" />
        <KpiTile
          label="Active Partnerships"
          value={partnerships.filter((p) => p.partnership.status === 'ACTIVE').length}
          definition={`${saved.length} saved · ${disc.total} open projects`}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SurfaceCard
          title="Recommended for you"
          dataTour="dash-main"
          action={
            <Link href="/corporate/projects" className="text-body-2-medium text-text-brand hover:underline">
              See all
            </Link>
          }
        >
          {recommended.length === 0 ? (
            <p className="text-body-2-regular text-text-secondary">
              No new open projects match right now. Widen your sectors or blocks in your profile.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-separator-border">
              {recommended.map((r) => (
                <Link
                  key={r.id}
                  href={`/corporate/projects/${r.id}`}
                  className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:opacity-90"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-body-medium text-text-primary">{r.title}</p>
                    <p className="text-caption-1-regular text-text-secondary">
                      {SECTOR_META[r.sector].label} · {r.blockName} · {formatINRCompact(r.estimatedBudget)} ·{' '}
                      {formatNumber(r.targetBeneficiaries)} beneficiaries
                      {r.match.reasons.length ? ` · ${r.match.reasons[0]}` : ''}
                    </p>
                  </div>
                  <ToneChip tone={r.match.score >= 70 ? 'success' : 'cyan'} label={`${r.match.score}% match`} />
                </Link>
              ))}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard
          title="Next steps with the district"
          action={
            <Link href="/corporate/interests" className="text-body-2-medium text-text-brand hover:underline">
              All interests
            </Link>
          }
        >
          {open.length === 0 ? (
            <p className="text-body-2-regular text-text-secondary">
              No open conversations. Express interest on a project page to start one.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-separator-border">
              {(nextSteps.length ? nextSteps : open.slice(0, 5)).map((r) => (
                <Link
                  key={r.interest.id}
                  href={`/corporate/projects/${r.projectId}`}
                  className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:opacity-90"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-body-medium text-text-primary">{r.projectTitle}</p>
                    <p className="text-caption-1-regular text-text-secondary">
                      {r.interest.nextAction
                        ? `${r.interest.nextAction}${r.interest.nextActionDue ? ` · by ${formatDate(r.interest.nextActionDue)}` : ''}`
                        : `Officer: ${r.officerName ?? 'being assigned'}`}
                    </p>
                  </div>
                  <ToneChip tone="cyan" label={INTEREST_LABEL[r.interest.status]} />
                </Link>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>

      <SurfaceCard
        title="Partnered projects"
        action={
          <Link href="/corporate/monitoring" className="text-body-2-medium text-text-brand hover:underline">
            Open monitoring
          </Link>
        }
      >
        {mon.projects.length === 0 ? (
          <EmptyStateCard title="No partnered projects yet" description="Projects appear here once a partnership is recorded." />
        ) : (
          <ClientPagedNodes pageSize={6} className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {mon.projects.map((p) => (
              <SurfaceCard key={p.id} tone="muted" padding="sm">
                <div className="flex flex-col gap-2">
                  <Link href={`/corporate/projects/${p.id}`} className="text-body-medium text-text-primary hover:text-text-brand hover:underline">
                    {p.title}
                  </Link>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ProjectStatusBadge status={p.status} />
                    <DemoTag isDemo={p.isDemo} compact />
                  </div>
                  <ProgressBar label="Milestone completion" value={p.progress} showValue tone={p.status === 'DELAYED' ? 'warning' : 'accent'} />
                  <p className="text-caption-1-regular text-text-secondary">
                    {p.latestFinancial
                      ? `Reported expenditure ${formatINRCompact(p.financialTotals.expenditureReported)} · verified ${formatINRCompact(p.financialTotals.expenditureVerified)}`
                      : 'No financial report yet'}
                  </p>
                </div>
              </SurfaceCard>
            ))}
          </ClientPagedNodes>
        )}
      </SurfaceCard>
    </div>
  );
}

export async function AgencyDashboard({actor}: {actor: Actor}) {
  const ov = await agencyOverview(actor);
  const org = ov.org;
  const today = todayIST();
  const firstName = actor.name.split(' ')[0];

  return (
    <div className="mx-auto flex min-w-0 max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        dataTour="dash-header"
        title={`Welcome, ${firstName}`}
        description={`Hello, ${firstName}. Send updates for your assigned projects.`}
        actions={
          <div className="flex max-w-full flex-wrap gap-2">
            <ButtonLink variant="secondary" href="/agency/impact">
              Report impact
            </ButtonLink>
            <ButtonLink variant="primary" href="/agency/progress">
              Submit progress
            </ButtonLink>
          </div>
        }
      />

      <VerificationBanner org={org} profileHref="/agency/profile" documentsHref="/agency/documents" />

      {ov.returned.length > 0 || ov.returnedFinancials.length > 0 ? (
        <AlertBanner
          tone="warning"
          title={`${ov.returned.length + ov.returnedFinancials.length} report(s) returned for correction`}
          description="The district or department returned these with comments. Submit a corrected version."
          action={
            <ButtonLink size="small" variant="secondary" href={ov.returned.length ? '/agency/progress' : '/agency/financials'}>
              Fix now
            </ButtonLink>
          }
        />
      ) : null}

      <div data-tour="dash-kpis" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Assigned projects" value={ov.projects.length} definition="Projects where you are a recorded party" />
        <KpiTile label="Milestones due (21 days)" value={ov.milestonesDue.length - ov.overdue.length} definition="Not yet completed" />
        <KpiTile label="Overdue milestones" value={ov.overdue.length} definition="Past due date, not completed" />
        <KpiTile label="Returned reports" value={ov.returned.length + ov.returnedFinancials.length} definition="Need correction" />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SurfaceCard title="Milestones needing attention" dataTour="dash-main">
          {ov.milestonesDue.length === 0 ? (
            <p className="text-body-2-regular text-text-secondary">Nothing due in the next three weeks.</p>
          ) : (
            <div className="flex flex-col divide-y divide-separator-border">
              {ov.milestonesDue.slice(0, 8).map((m) => (
                <Link
                  key={m.id}
                  href={`/agency/projects/${m.projectId}`}
                  className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:opacity-90"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-body-medium text-text-primary">{m.title}</p>
                    <p className="text-caption-1-regular text-text-secondary">
                      {m.projectTitle} · due {formatDate(m.dueDate)} · {m.progressPercent}%
                    </p>
                  </div>
                  <ToneChip
                    tone={m.dueDate < today ? 'danger' : MILESTONE_LABEL[m.status].tone}
                    label={m.dueDate < today ? 'Overdue' : MILESTONE_LABEL[m.status].label}
                  />
                </Link>
              ))}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard title="Returned for correction">
          {ov.returned.length + ov.returnedFinancials.length === 0 ? (
            <p className="text-body-2-regular text-text-secondary">No returned reports. Well done.</p>
          ) : (
            <div className="flex flex-col divide-y divide-separator-border">
              {ov.returned.map((u) => (
                <Link
                  key={u.id}
                  href={`/agency/progress?replace=${u.id}`}
                  className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:opacity-90"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-body-medium text-text-primary">Progress: {u.projectTitle}</p>
                    <p className="text-caption-1-regular text-text-secondary">{u.reviewComment ?? 'See reviewer comment'}</p>
                  </div>
                  <ToneChip tone="warning" label={u.status === 'FLAGGED' ? 'Flagged' : 'Returned'} />
                </Link>
              ))}
              {ov.returnedFinancials.map((f) => (
                <Link key={f.id} href="/agency/financials" className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:opacity-90">
                  <div className="min-w-0 flex-1">
                    <p className="text-body-medium text-text-primary">Financial: {f.projectTitle}</p>
                    <p className="text-caption-1-regular text-text-secondary">{f.reviewComment ?? 'See reviewer comment'}</p>
                  </div>
                  <ToneChip tone="warning" label="Returned" />
                </Link>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>

      <SurfaceCard title="Your projects">
        {ov.projects.length === 0 ? (
          <EmptyStateCard
            title="No assigned projects yet"
            description="Browse listed projects and offer to implement. The district records partnerships from signed agreements."
            action={
              <ButtonLink variant="primary" href="/agency/discover">
                Discover projects
              </ButtonLink>
            }
          />
        ) : (
          <ClientPagedNodes pageSize={6} className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {ov.projects.map((p) => (
              <SurfaceCard key={p.id} tone="muted" padding="sm">
                <div className="flex flex-col gap-2">
                  <Link href={`/agency/projects/${p.id}`} className="text-body-medium text-text-primary hover:text-text-brand hover:underline">
                    {p.title}
                  </Link>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ProjectStatusBadge status={p.status} />
                    <DemoTag isDemo={p.isDemo} compact />
                  </div>
                  <ProgressBar label="Milestone completion" value={p.progress} showValue tone={p.status === 'DELAYED' ? 'warning' : 'accent'} />
                  <p className="text-caption-1-regular text-text-secondary">
                    Last update {p.updates[0] ? formatDate(p.updates[0].periodEnd) : 'not yet submitted'}
                  </p>
                </div>
              </SurfaceCard>
            ))}
          </ClientPagedNodes>
        )}
      </SurfaceCard>
    </div>
  );
}
