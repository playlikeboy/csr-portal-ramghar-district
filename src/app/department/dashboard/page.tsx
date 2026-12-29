import {RiFileAddLine, RiFileChartLine, RiFolderChartLine, RiLineChartLine, RiListCheck3, RiUserLine} from '@remixicon/react';
import {CollapsibleSection} from '@/components/admin/collapsible-section';
import {DrillBarChart, DrillDonut} from '@/components/admin/charts';
import {ButtonLink} from '@/components/base/buttons/button';
import {CardLink, CardPair, JumpTiles, KpiLinks, LinkList, type LinkRow} from '@/components/dashboard/tiles';
import {PageHeader, SurfaceCard} from '@/components/ui/common';
import {SECTOR_META, formatDate, formatINRCompact, formatINRDifference, formatNumber} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {deptDashboard, getDepartment} from '@/server/services/department';
import {STATUS_META} from '@/server/workflow';

export const metadata = {title: 'Department dashboard'};

const PROJECTS = '/department/projects';
const RECENT_LENGTH = 6;
const STAGE_TO_TAB: Record<string, string> = {
  Proposal: 'drafts',
  Verification: 'review',
  Approval: 'review',
  Listing: 'listed',
  Partnership: 'listed',
  Implementation: 'implementation',
  Impact: 'closed',
};

export default async function DepartmentDashboard() {
  const actor = await requirePageActor({workspace: 'department'});
  const [d, dept] = await Promise.all([deptDashboard(actor), actor.departmentId ? getDepartment(actor.departmentId) : null]);
  const isReviewer = can(actor.role, 'project.review_department');
  const canCreate = can(actor.role, 'project.create');

  const queue: LinkRow[] = [
    ...d.returned.map((r): LinkRow => ({id: r.id, href: `${PROJECTS}/${r.id}`, title: r.title, note: `${r.referenceNumber} · returned ${formatDate(r.updatedAt)}`, chip: {tone: 'warning', label: 'Correct'}})),
    ...d.reviewQueue.map((r): LinkRow => ({
      id: r.id,
      href: `${PROJECTS}/${r.id}${isReviewer ? '?view=review' : ''}`,
      title: r.title,
      note: `${r.referenceNumber}${r.reviewerUserId === actor.id ? ' · assigned to you' : ''}`,
      chip: {tone: 'info', label: isReviewer ? 'Review' : STATUS_META[r.status].label},
    })),
    ...d.overdue.map((m): LinkRow => ({id: m.id, href: `${PROJECTS}/${m.projectId}?view=milestones`, title: m.title, note: `${m.referenceNumber} · due ${formatDate(m.dueDate)}`, chip: {tone: 'danger', label: 'Overdue'}})),
  ];
  const recent = d.recent.slice(0, RECENT_LENGTH).map((r): LinkRow => ({
    id: r.id,
    href: `${PROJECTS}/${r.projectId}?view=history`,
    title: r.title,
    note: `${r.referenceNumber} · ${formatDate(r.createdAt)}`,
    chip: {tone: STATUS_META[r.toStatus].tone, label: STATUS_META[r.toStatus].label},
  }));
  const stages = [
    {label: 'Drafts', value: d.kpis.drafts, href: `${PROJECTS}?status=DRAFT`},
    {label: 'In review', value: d.kpis.submitted + d.kpis.underReview, href: `${PROJECTS}?tab=review`},
    {label: 'Returned', value: d.kpis.changesRequested, href: `${PROJECTS}?status=CHANGES_REQUESTED`},
    {label: 'Approved', value: d.kpis.approvedListed, href: `${PROJECTS}?tab=listed`},
    {label: 'Implementation', value: d.kpis.implementation, href: `${PROJECTS}?tab=implementation`},
    {label: 'Completed', value: d.kpis.completed, href: `${PROJECTS}?tab=closed`},
  ].filter((stage) => stage.value > 0);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        dataTour="dash-header"
        title={dept?.name ?? 'All departments'}
        description="Your projects and proposals."
        actions={
          <div className="flex max-w-full flex-wrap gap-2">
            {canCreate ? (
              <ButtonLink href={`${PROJECTS}/new`} size="small" variant="primary" leadingIcon={RiFileAddLine}>
                New proposal
              </ButtonLink>
            ) : null}
            {isReviewer ? (
              <ButtonLink href="/department/reviews" size="small" variant={canCreate ? 'secondary' : 'primary'} leadingIcon={RiListCheck3}>
                Review queue
              </ButtonLink>
            ) : null}
            <ButtonLink href="/department/reports" size="small" variant="secondary" leadingIcon={RiFileChartLine}>
              Reports
            </ButtonLink>
          </div>
        }
      />

      <JumpTiles
        links={[
          {href: PROJECTS, label: 'Projects', icon: RiFolderChartLine},
          ...(canCreate ? [{href: `${PROJECTS}/new`, label: 'New proposal', icon: RiFileAddLine}] : []),
          ...(isReviewer ? [{href: '/department/reviews', label: d.reviewQueue.length > 0 ? `Reviews (${d.reviewQueue.length})` : 'Reviews', icon: RiListCheck3}] : []),
          {href: '/department/monitoring', label: 'Monitoring', icon: RiLineChartLine},
          {href: '/department/reports', label: 'Reports', icon: RiFileChartLine},
          {href: '/department/profile', label: 'Profile', icon: RiUserLine},
        ]}
      />

      <KpiLinks
        dataTour="dash-kpis"
        tiles={[
          {label: 'Sanctioned', value: formatINRCompact(d.money.sanctioned), href: '/department/reports', note: `${d.money.projects} project${d.money.projects === 1 ? '' : 's'}`},
          {label: 'Released', value: formatINRCompact(d.money.released), href: '/department/reports', note: 'To agencies / works'},
          {label: 'Yet to release', value: formatINRDifference(d.money.sanctioned, d.money.released), href: '/department/reports', note: 'Sanctioned − Released'},
          {label: 'Beneficiaries', value: formatNumber(d.money.beneficiaries), href: '/department/reports', note: 'Of sanctioned projects'},
        ]}
      />
      {stages.length > 0 ? <KpiLinks dataTour="dash-pipeline" tiles={stages} /> : null}

      <CardPair>
        <LinkList title="Action queue" dataTour="dash-queue" rows={queue} showCount />
        <LinkList title="Recent decisions" rows={recent} action={<CardLink href={PROJECTS}>All projects</CardLink>} />
      </CardPair>

      {d.kpis.total > 0 ? (
        <CollapsibleSection title="Charts" description="Projects by stage and cost by sector.">
          <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-2">
            <SurfaceCard title="Projects by stage">
              <DrillBarChart
                label="Department projects by stage"
                layout="horizontal"
                data={d.stageFunnel.map((s) => ({label: s.stage, value: s.n, href: `${PROJECTS}?tab=${STAGE_TO_TAB[s.stage]}`}))}
                color="teal"
              />
            </SurfaceCard>
            {d.budgetBySector.length > 0 ? (
              <SurfaceCard title="Cost by sector">
                <DrillDonut
                  label="Cost by sector"
                  data={d.budgetBySector.map((s) => ({
                    label: SECTOR_META[s.sector].label,
                    value: Number(s.budget),
                    href: `${PROJECTS}?sector=${s.sector}`,
                    secondary: `${s.n} project${s.n === 1 ? '' : 's'}`,
                  }))}
                />
              </SurfaceCard>
            ) : null}
          </div>
        </CollapsibleSection>
      ) : null}
    </div>
  );
}
