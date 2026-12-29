import type {Metadata} from 'next';
import Link from 'next/link';
import {
  RiAddCircleLine,
  RiAwardLine,
  RiBankLine,
  RiBuilding2Line,
  RiFileChartLine,
  RiFolderAddLine,
  RiGalleryLine,
  RiGovernmentLine,
  RiInboxLine,
  RiMapPinLine,
  RiNewspaperLine,
  RiPercentLine,
  RiShoppingBag3Line,
  RiStore2Line,
  RiSettings3Line,
  RiShieldUserLine,
  RiUserSettingsLine,
} from '@remixicon/react';
import {ExecutiveCsrWorkbench} from '@/components/analytics/executive-csr-workbench';
import {CollapsibleSection} from '@/components/admin/collapsible-section';
import {ManageFunds, ManageProjects} from '@/components/admin/manage-records';
import {ButtonLink} from '@/components/base/buttons/button';
import {EmptyStateCard, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {MILESTONE_LABEL, formatDate} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {can, projectPowers} from '@/server/rbac';
import {getDcExecutiveData} from '@/server/services/dc-dashboard';
import {listRecentProjects} from '@/server/services/project-admin';
import {getDashboardData} from './data';

export const metadata: Metadata = {title: 'Control Panel'};

export default async function CommandCentre({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const actor = await requirePageActor({workspace: 'admin'});
  const sp = await searchParams;

  // Dedicated clean hub for IT Administrator (website content, users, settings)
  if (actor.role === 'SYSTEM_ADMIN') {
    return (
      <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-6">
        <PageHeader
          dataTour="dash-header"
          title="Website and access"
          description="Start with the public website content, then manage logins, geography and settings."
          actions={
            <div className="flex max-w-full flex-wrap gap-2">
              <ButtonLink href="/" target="_blank" size="small" variant="secondary">
                Open public portal
              </ButtonLink>
            </div>
          }
        />

        <SurfaceCard dataTour="dash-website" title="Public website" subtitle="Each page opens with the current list. Use Add only when you need to create something new.">
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {href: '/admin/gallery', title: 'Gallery and hero slides', body: 'Review photos, then upload or reorder slides.', icon: RiGalleryLine},
              {href: '/admin/success-stories', title: 'Success stories', body: 'Find a story, edit it, or add photos.', icon: RiAwardLine},
              {href: '/admin/awards', title: 'District CSR awards', body: 'Keep the annual award list up to date.', icon: RiAwardLine},
              {href: '/admin/news', title: 'News and updates', body: 'Publish notices, circulars and PDFs.', icon: RiNewspaperLine},
              {href: '/admin/partner-portals', title: 'CSR Partners, PSUs & Institutional Portals', body: 'Add, edit or reorder landing-page partner logos.', icon: RiStore2Line},
              {href: '/admin/tokrie', title: 'Ramgarh की Tokrie landing section', body: 'Edit the District Marketplace heading, copy, links and images.', icon: RiShoppingBag3Line},
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex min-h-20 min-w-0 flex-col gap-1.5 border border-border-button-default bg-background-secondary-default p-4 transition-colors hover:border-portal-active hover:bg-background-primary-default"
                >
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2 text-body-semibold text-text-primary">
                      <Icon className="size-4.5 shrink-0 text-portal-active" aria-hidden="true" />
                      <span className="min-w-0 break-words">{item.title}</span>
                    </div>
                    <span className="shrink-0 text-caption-1-semibold text-portal-active">Open</span>
                  </div>
                  <span className="text-caption-1-regular text-text-secondary">{item.body}</span>
                </Link>
              );
            })}
          </div>
        </SurfaceCard>

        <SurfaceCard dataTour="dash-access" title="People, places and settings">
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {href: '/admin/users', title: 'Users and logins', icon: RiUserSettingsLine},
              {href: '/admin/departments', title: 'Departments', icon: RiGovernmentLine},
              {href: '/admin/blocks', title: 'Blocks and geography', icon: RiMapPinLine},
              {href: '/admin/inbox', title: 'Contact inbox', icon: RiInboxLine},
              {href: '/admin/settings', title: 'System settings', icon: RiSettings3Line},
              {href: '/admin/audit-logs', title: 'Audit trail', icon: RiShieldUserLine},
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex min-h-14 min-w-0 items-center justify-between gap-3 border border-border-button-default bg-background-primary-default px-4 py-3 transition-colors hover:border-portal-active"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Icon className="size-4.5 shrink-0 text-portal-active" aria-hidden="true" />
                    <span className="min-w-0 break-words text-body-medium font-medium text-text-primary">{item.title}</span>
                  </div>
                  <span className="shrink-0 text-caption-1-semibold text-portal-active">Open</span>
                </Link>
              );
            })}
          </div>
        </SurfaceCard>
      </div>
    );
  }

  // Unified Superuser Panel for District CSR Nodal Officer (and executive views)
  const powers = projectPowers(actor.role);
  const [dcData, recentProjects, d] = await Promise.all([
    getDcExecutiveData(),
    powers ? listRecentProjects(6) : Promise.resolve([]),
    getDashboardData({from: sp.from, to: sp.to}, {block: sp.dBlock, panchayat: sp.dPanchayat}),
  ]);

  const attentionCount =
    d.attention.delayedProjects.length +
    d.attention.overdue.length +
    d.attention.pendingProgress.length +
    d.attention.staleInterests.length +
    d.attention.awaitingDecision.length;

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        dataTour="dash-header"
        title="District CSR Nodal Control Panel"
        description="Unified management for CSR funds, companies, projects, sanctions, monitoring, gallery & reports."
        actions={
          <div className="flex max-w-full flex-wrap gap-2">
            <ButtonLink href="/admin/projects/new" size="small" variant="primary" leadingIcon={RiFolderAddLine}>
              New Project
            </ButtonLink>
            <ButtonLink href="/dc/funds?tab=receipts#direct-deposit" size="small" variant="secondary" leadingIcon={RiAddCircleLine}>
              Add Company Fund
            </ButtonLink>
            <ButtonLink href="/dc/funds?tab=receipts#bank-interest" size="small" variant="secondary" leadingIcon={RiPercentLine}>
              Add Interest
            </ButtonLink>
            <ButtonLink href="/admin/reports" size="small" variant="secondary" leadingIcon={RiFileChartLine}>
              Reports &amp; Exports
            </ButtonLink>
          </div>
        }
      />

      <SurfaceCard dataTour="dash-jumps" title="Jump to work" padding="sm">
        <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {href: '/admin/projects', label: 'Projects', icon: RiFolderAddLine},
            {href: '/admin/projects/review', label: 'Review queue', icon: RiShieldUserLine},
            {href: '/dc/funds', label: dcData.fundDashboard.pendingPartnerSubmissionsCount > 0 ? `Funds (${dcData.fundDashboard.pendingPartnerSubmissionsCount})` : 'Funds', icon: RiBankLine},
            {href: '/admin/corporates', label: 'Companies', icon: RiBuilding2Line},
            {href: '/admin/success-stories', label: 'Success stories', icon: RiAwardLine},
            {href: '/admin/users', label: 'Users', icon: RiUserSettingsLine},
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.href}
                href={tile.href}
                className="flex min-h-16 min-w-0 flex-col items-start justify-center gap-1.5 border border-border-button-default bg-background-secondary-default px-3 py-3 transition-colors hover:border-portal-active hover:bg-background-primary-default"
              >
                <Icon className="size-4.5 shrink-0 text-portal-active" aria-hidden="true" />
                <span className="break-words text-caption-1-semibold text-text-primary">{tile.label}</span>
              </Link>
            );
          })}
        </div>
      </SurfaceCard>

      {/* Compact Pipeline Status Tiles */}
      <div data-tour="dash-kpis" className="grid min-w-0 grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        {[
          {label: 'Total Projects', value: String(d.kpis.total), href: '/admin/projects'},
          {label: 'Awaiting Decision', value: String(d.kpis.awaitingDecision), href: '/admin/projects/review'},
          {label: 'Implementation', value: String(d.kpis.implementation), href: '/admin/projects?status=IMPLEMENTATION'},
          {label: 'Delayed', value: String(d.kpis.delayed), href: '/admin/projects?status=DELAYED'},
          {label: 'Completed', value: String(d.kpis.completed), href: '/admin/projects?status=COMPLETED,CLOSED'},
        ].map((kpi) => (
          <Link
            key={kpi.label}
            href={kpi.href}
            className="flex min-w-0 flex-col justify-between gap-1 overflow-hidden border border-border-button-default border-t-2 border-t-portal-panel-header bg-background-primary-default p-3.5 shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-portal-active hover:border-t-portal-active hover:shadow-sm sm:p-4"
          >
            <span className="break-words text-body-2-medium text-text-secondary">{kpi.label}</span>
            <span className="break-words font-mono text-title-3-semibold text-portal-kpi-accent tabular-nums sm:text-title-2-semibold xl:text-title-1-semibold">{kpi.value}</span>
          </Link>
        ))}
      </div>

      {powers ? <ManageProjects projects={recentProjects} powers={powers} /> : null}
      {can(actor.role, 'fund.manage') ? <ManageFunds funds={dcData.fundDashboard} /> : null}

      {/* Compact Attention & Milestones */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SurfaceCard
          dataTour="dash-queue"
          title="Action Queue"
          action={<ToneChip tone={attentionCount + d.attention.pendingFinancials + dcData.fundDashboard.pendingPartnerSubmissionsCount > 0 ? 'warning' : 'success'} label={String(attentionCount + d.attention.pendingFinancials + dcData.fundDashboard.pendingPartnerSubmissionsCount)} />}
        >
          {attentionCount === 0 && d.attention.pendingFinancials === 0 && dcData.fundDashboard.pendingPartnerSubmissionsCount === 0 ? (
            <EmptyStateCard title="No pending alerts" />
          ) : (
            <div className="flex flex-col divide-y divide-separator-border">
              {dcData.fundDashboard.pendingPartnerSubmissionsCount > 0 ? (
                <Link href="/dc/funds?tab=submissions" className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="min-w-0 break-words text-body-2-medium text-text-primary">
                    {dcData.fundDashboard.pendingPartnerSubmissionsCount} CSR partner fund remittance(s) awaiting Nodal approval
                  </span>
                  <ToneChip tone="warning" label="Approve Funds" />
                </Link>
              ) : null}
              {d.attention.awaitingDecision.map((p) => (
                <Link key={`dec-${p.id}`} href={`/admin/projects/${p.id}`} className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="min-w-0 break-words text-body-2-medium text-text-primary">{p.ref} · {p.title}</span>
                  <ToneChip tone="warning" label="Approve" />
                </Link>
              ))}
              {d.attention.delayedProjects.map((p) => (
                <Link key={`del-${p.id}`} href={`/admin/projects/${p.id}`} className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="min-w-0 break-words text-body-2-medium text-text-primary">{p.ref} · {p.title}</span>
                  <ToneChip tone="danger" label="Delayed" />
                </Link>
              ))}
              {d.attention.overdue.map((m) => (
                <Link key={`od-${m.id}`} href={`/admin/projects/${m.projectId}?tab=milestones`} className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="min-w-0 break-words text-body-2-medium text-text-primary">{m.ref} · {m.title} (due {formatDate(m.dueDate)})</span>
                  <ToneChip tone="danger" label="Overdue" />
                </Link>
              ))}
              {d.attention.pendingFinancials > 0 ? (
                <Link href="/admin/financials" className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="min-w-0 break-words text-body-2-medium text-text-primary">{d.attention.pendingFinancials} financial report(s) pending</span>
                  <ToneChip tone="info" label="Verify" />
                </Link>
              ) : null}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard title="Milestones Due (Next 30 Days)">
          {d.upcoming.length === 0 ? (
            <EmptyStateCard title="No upcoming milestones in next 30 days" />
          ) : (
            <div className="flex flex-col divide-y divide-separator-border">
              {d.upcoming.map((m) => (
                <Link key={m.id} href={`/admin/projects/${m.projectId}?tab=milestones`} className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="min-w-0 break-words text-body-2-medium text-text-primary">
                    {m.ref} · {m.title} · {formatDate(m.dueDate)}
                  </span>
                  <ToneChip tone={MILESTONE_LABEL[m.status].tone} label={`${m.progress}%`} />
                </Link>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>

      <CollapsibleSection
        title="District fund workbook"
        description="Charts, company deposits, sanctions and remaining balances. Open this when you need the full CSR workbook."
      >
        <ExecutiveCsrWorkbench data={dcData} />
      </CollapsibleSection>
    </div>
  );
}
