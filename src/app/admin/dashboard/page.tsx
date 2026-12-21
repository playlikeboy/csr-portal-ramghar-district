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
  RiLineChartLine,
  RiMapPinLine,
  RiNewspaperLine,
  RiPercentLine,
  RiSettings3Line,
  RiShieldUserLine,
  RiUserSettingsLine,
} from '@remixicon/react';
import {ExecutiveCsrWorkbench} from '@/components/analytics/executive-csr-workbench';
import {ButtonLink} from '@/components/base/buttons/button';
import {EmptyStateCard, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {MILESTONE_LABEL, formatDate} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {getDcExecutiveData} from '@/server/services/dc-dashboard';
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
      <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-6">
        <PageHeader
          title="IT Administrator Panel"
          description="Manage website gallery slides, awards, news, portal login accounts, departments, blocks, and system configuration."
        />

        <SurfaceCard title="Website Content Management">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/admin/gallery"
              className="flex flex-col gap-1.5 border border-border-button-default bg-background-secondary-default p-4 transition-colors hover:border-portal-active"
            >
              <div className="flex items-center gap-2 text-body-semibold text-text-primary">
                <RiGalleryLine className="size-4.5 text-portal-active" aria-hidden="true" />
                <span>Gallery &amp; Photo Slides</span>
              </div>
              <span className="text-caption-1-regular text-text-secondary">Upload multi-photo slides, edit captions, set Hero banner.</span>
            </Link>
            <Link
              href="/admin/success-stories"
              className="flex flex-col gap-1.5 border border-border-button-default bg-background-secondary-default p-4 transition-colors hover:border-portal-active"
            >
              <div className="flex items-center gap-2 text-body-semibold text-text-primary">
                <RiAwardLine className="size-4.5 text-portal-active" aria-hidden="true" />
                <span>Success Stories</span>
              </div>
              <span className="text-caption-1-regular text-text-secondary">Add stories with multiple photos and toggle homepage section.</span>
            </Link>
            <Link
              href="/admin/awards"
              className="flex flex-col gap-1.5 border border-border-button-default bg-background-secondary-default p-4 transition-colors hover:border-portal-active"
            >
              <div className="flex items-center gap-2 text-body-semibold text-text-primary">
                <RiAwardLine className="size-4.5 text-portal-active" aria-hidden="true" />
                <span>District CSR Awards</span>
              </div>
              <span className="text-caption-1-regular text-text-secondary">Add or edit awards displayed on /awards.</span>
            </Link>
            <Link
              href="/admin/news"
              className="flex flex-col gap-1.5 border border-border-button-default bg-background-secondary-default p-4 transition-colors hover:border-portal-active"
            >
              <div className="flex items-center gap-2 text-body-semibold text-text-primary">
                <RiNewspaperLine className="size-4.5 text-portal-active" aria-hidden="true" />
                <span>News &amp; Updates</span>
              </div>
              <span className="text-caption-1-regular text-text-secondary">Publish announcements with photos &amp; PDFs on /news.</span>
            </Link>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Users, Master Data & Settings">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Link
              href="/admin/users"
              className="flex items-center justify-between border border-border-button-default bg-background-primary-default p-4 transition-colors hover:border-portal-active"
            >
              <div className="flex items-center gap-2.5">
                <RiUserSettingsLine className="size-4.5 text-portal-active" aria-hidden="true" />
                <span className="text-body-medium font-medium text-text-primary">Users &amp; Portal Logins</span>
              </div>
              <ToneChip tone="info" label="Manage" />
            </Link>
            <Link
              href="/admin/departments"
              className="flex items-center justify-between border border-border-button-default bg-background-primary-default p-4 transition-colors hover:border-portal-active"
            >
              <div className="flex items-center gap-2.5">
                <RiGovernmentLine className="size-4.5 text-portal-active" aria-hidden="true" />
                <span className="text-body-medium font-medium text-text-primary">Departments</span>
              </div>
              <ToneChip tone="neutral" label="Master" />
            </Link>
            <Link
              href="/admin/blocks"
              className="flex items-center justify-between border border-border-button-default bg-background-primary-default p-4 transition-colors hover:border-portal-active"
            >
              <div className="flex items-center gap-2.5">
                <RiMapPinLine className="size-4.5 text-portal-active" aria-hidden="true" />
                <span className="text-body-medium font-medium text-text-primary">Blocks &amp; Geography</span>
              </div>
              <ToneChip tone="neutral" label="6 Blocks" />
            </Link>
            <Link
              href="/admin/inbox"
              className="flex items-center justify-between border border-border-button-default bg-background-primary-default p-4 transition-colors hover:border-portal-active"
            >
              <div className="flex items-center gap-2.5">
                <RiInboxLine className="size-4.5 text-portal-active" aria-hidden="true" />
                <span className="text-body-medium font-medium text-text-primary">Contact Inbox</span>
              </div>
              <ToneChip tone="neutral" label="Messages" />
            </Link>
            <Link
              href="/admin/settings"
              className="flex items-center justify-between border border-border-button-default bg-background-primary-default p-4 transition-colors hover:border-portal-active"
            >
              <div className="flex items-center gap-2.5">
                <RiSettings3Line className="size-4.5 text-portal-active" aria-hidden="true" />
                <span className="text-body-medium font-medium text-text-primary">System Settings</span>
              </div>
              <ToneChip tone="neutral" label="Config" />
            </Link>
            <Link
              href="/admin/audit-logs"
              className="flex items-center justify-between border border-border-button-default bg-background-primary-default p-4 transition-colors hover:border-portal-active"
            >
              <div className="flex items-center gap-2.5">
                <RiShieldUserLine className="size-4.5 text-portal-active" aria-hidden="true" />
                <span className="text-body-medium font-medium text-text-primary">Audit Trail</span>
              </div>
              <ToneChip tone="neutral" label="Logs" />
            </Link>
          </div>
        </SurfaceCard>
      </div>
    );
  }

  // Unified Superuser Panel for District CSR Nodal Officer (and executive views)
  const [dcData, d] = await Promise.all([
    getDcExecutiveData(),
    getDashboardData({from: sp.from, to: sp.to}, {block: sp.dBlock, panchayat: sp.dPanchayat}),
  ]);

  const attentionCount =
    d.attention.delayedProjects.length +
    d.attention.overdue.length +
    d.attention.pendingProgress.length +
    d.attention.staleInterests.length +
    d.attention.awaitingDecision.length;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title="District CSR Nodal Control Panel"
        description="Unified management for CSR funds, companies, projects, sanctions, monitoring, gallery & reports."
        actions={
          <div className="flex flex-wrap gap-2">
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

      {/* Quick 1-Click All-Powers Module Grid */}
      <SurfaceCard title="All Operations — Quick Access" padding="sm">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
          {[
            {href: '/admin/projects', label: 'All Projects', icon: RiFolderAddLine},
            {href: '/admin/projects/review', label: 'Approve / Review', icon: RiShieldUserLine},
            {href: '/dc/funds', label: dcData.fundDashboard.pendingPartnerSubmissionsCount > 0 ? `Funds (${dcData.fundDashboard.pendingPartnerSubmissionsCount} Pending)` : 'Funds & Sanctions', icon: RiBankLine},
            {href: '/admin/corporates', label: 'CSR Companies', icon: RiBuilding2Line},
            {href: '/admin/monitoring', label: 'Progress', icon: RiLineChartLine},
            {href: '/admin/gallery', label: 'Gallery Slides', icon: RiGalleryLine},
            {href: '/admin/success-stories', label: 'Success Stories', icon: RiAwardLine},
            {href: '/admin/news', label: 'News & PDFs', icon: RiNewspaperLine},
            {href: '/admin/users', label: 'Users (3 Roles)', icon: RiUserSettingsLine},
            {href: '/admin/settings', label: 'Settings', icon: RiSettings3Line},
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.href}
                href={tile.href}
                className="flex flex-col items-center justify-center gap-1.5 border border-border-button-default bg-background-secondary-default p-3 text-center transition-colors hover:border-portal-active hover:bg-background-primary-default"
              >
                <Icon className="size-4.5 text-portal-active" aria-hidden="true" />
                <span className="text-caption-1-semibold text-text-primary">{tile.label}</span>
              </Link>
            );
          })}
        </div>
      </SurfaceCard>

      {/* Compact Pipeline Status Tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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
            <span className="truncate text-body-2-medium text-text-secondary">{kpi.label}</span>
            <span className="break-words font-mono text-title-3-semibold text-portal-kpi-accent tabular-nums sm:text-title-2-semibold xl:text-title-1-semibold">{kpi.value}</span>
          </Link>
        ))}
      </div>

      {/* Shared Excel-Like Filter, Charts, Company Fund Ledger & Remaining Balance */}
      <ExecutiveCsrWorkbench data={dcData} />

      {/* Compact Attention & Milestones */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SurfaceCard
          title="Action Queue"
          action={<ToneChip tone={attentionCount + d.attention.pendingFinancials + dcData.fundDashboard.pendingPartnerSubmissionsCount > 0 ? 'warning' : 'success'} label={String(attentionCount + d.attention.pendingFinancials + dcData.fundDashboard.pendingPartnerSubmissionsCount)} />}
        >
          {attentionCount === 0 && d.attention.pendingFinancials === 0 && dcData.fundDashboard.pendingPartnerSubmissionsCount === 0 ? (
            <EmptyStateCard title="No pending alerts" />
          ) : (
            <div className="flex flex-col divide-y divide-separator-border">
              {dcData.fundDashboard.pendingPartnerSubmissionsCount > 0 ? (
                <Link href="/dc/funds?tab=submissions" className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="truncate text-body-2-medium text-text-primary">
                    {dcData.fundDashboard.pendingPartnerSubmissionsCount} CSR partner fund remittance(s) awaiting Nodal approval
                  </span>
                  <ToneChip tone="warning" label="Approve Funds" />
                </Link>
              ) : null}
              {d.attention.awaitingDecision.map((p) => (
                <Link key={`dec-${p.id}`} href={`/admin/projects/${p.id}`} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="truncate text-body-2-medium text-text-primary">{p.ref} · {p.title}</span>
                  <ToneChip tone="warning" label="Approve" />
                </Link>
              ))}
              {d.attention.delayedProjects.map((p) => (
                <Link key={`del-${p.id}`} href={`/admin/projects/${p.id}`} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="truncate text-body-2-medium text-text-primary">{p.ref} · {p.title}</span>
                  <ToneChip tone="danger" label="Delayed" />
                </Link>
              ))}
              {d.attention.overdue.map((m) => (
                <Link key={`od-${m.id}`} href={`/admin/projects/${m.projectId}?tab=milestones`} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="truncate text-body-2-medium text-text-primary">{m.ref} · {m.title} (due {formatDate(m.dueDate)})</span>
                  <ToneChip tone="danger" label="Overdue" />
                </Link>
              ))}
              {d.attention.pendingFinancials > 0 ? (
                <Link href="/admin/financials" className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="text-body-2-medium text-text-primary">{d.attention.pendingFinancials} financial report(s) pending</span>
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
                <Link key={m.id} href={`/admin/projects/${m.projectId}?tab=milestones`} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-90">
                  <span className="truncate text-body-2-medium text-text-primary">
                    {m.ref} · {m.title} · {formatDate(m.dueDate)}
                  </span>
                  <ToneChip tone={MILESTONE_LABEL[m.status].tone} label={`${m.progress}%`} />
                </Link>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
