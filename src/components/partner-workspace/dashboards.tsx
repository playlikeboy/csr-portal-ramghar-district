import 'server-only';
import Link from 'next/link';
import {
  RiAddCircleLine,
  RiAwardLine,
  RiBankLine,
  RiFileChartLine,
  RiFileList3Line,
  RiFolderChartLine,
  RiHandHeartLine,
  RiLineChartLine,
  RiSearchLine,
  RiShakeHandsLine,
} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {CardLink, CardPair, JumpTiles, KpiLinks, LinkList, type KpiLink, type LinkRow} from '@/components/dashboard/tiles';
import {DemoTag, PageHeader, ProjectStatusBadge, SurfaceCard} from '@/components/ui/common';
import {ClientPagedNodes} from '@/components/ui/list-pagination';
import {ProgressBar} from '@/components/ui/progress';
import {INTEREST_LABEL, MILESTONE_LABEL, SECTOR_META, formatDate, formatINRCompact, formatINRDifference, todayIST} from '@/lib/format';
import type {Actor} from '@/server/authz';
import {agencyOverview, discoverProjects, listOwnInterests, parseDiscoveryFilters, partnerMonitoring, type Organization} from '@/server/services/partner';
import {getPartnerFundWorkspace} from '@/server/services/partner-funds';
import {NO_MONEY, addMoney} from '@/server/services/project-money';
import {VerificationBanner} from './views';

const OPEN_INTEREST = ['NEW', 'ACKNOWLEDGED', 'MEETING_SCHEDULED', 'DUE_DILIGENCE'];
const LIST_LENGTH = 6;

type OwnProject = Awaited<ReturnType<typeof partnerMonitoring>>['projects'][number];

const nameOf = (org: Organization) => org.displayName ?? org.legalName;
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Sanctioned, released and what is left, with the same meaning as on the DC page. */
function moneyTiles(projects: OwnProject[], href: string): KpiLink[] {
  const total = projects.map((p) => p.money).reduce(addMoney, NO_MONEY);
  return [
    {label: 'Sanctioned', value: formatINRCompact(total.sanctioned), href, note: plural(projects.length, 'project')},
    {label: 'Released', value: formatINRCompact(total.released), href, note: 'To agencies / works'},
    {label: 'Yet to release', value: formatINRDifference(total.sanctioned, total.released), href, note: 'Sanctioned − Released'},
  ];
}

function OwnProjects({projects, base, action}: {projects: OwnProject[]; base: string; action: {href: string; label: string}}) {
  if (projects.length === 0) return null;
  return (
    <SurfaceCard title="Your projects" action={<CardLink href={action.href}>{action.label}</CardLink>}>
      <ClientPagedNodes pageSize={LIST_LENGTH} className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <SurfaceCard key={p.id} tone="muted" padding="sm" className="h-full">
            <div className="flex h-full flex-col gap-2">
              <Link href={`${base}/${p.id}`} className="text-body-medium text-text-primary hover:text-text-brand hover:underline">
                {p.title}
              </Link>
              <div className="flex flex-wrap items-center gap-1.5">
                <ProjectStatusBadge status={p.status} />
                <DemoTag isDemo={p.isDemo} compact />
              </div>
              <ProgressBar label="Work done" value={p.progress} showValue tone={p.status === 'DELAYED' ? 'warning' : 'accent'} />
              <dl className="mt-auto grid grid-cols-2 gap-2 pt-1">
                {[
                  {label: 'Sanctioned', value: formatINRCompact(p.money.sanctioned)},
                  {label: 'Released', value: formatINRCompact(p.money.released)},
                ].map((item) => (
                  <div key={item.label} className="flex min-w-0 flex-col">
                    <dt className="text-caption-1-regular text-text-secondary">{item.label}</dt>
                    <dd className="break-words font-mono text-body-2-semibold text-text-primary tabular-nums">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </SurfaceCard>
        ))}
      </ClientPagedNodes>
    </SurfaceCard>
  );
}

export async function CorporateDashboard({actor}: {actor: Actor}) {
  const [disc, interests, mon, funds] = await Promise.all([
    discoverProjects(actor, {...parseDiscoveryFilters({}), openOnly: true}),
    listOwnInterests(actor),
    partnerMonitoring(actor),
    getPartnerFundWorkspace(actor),
  ]);
  const {kpis} = funds;

  const queue: LinkRow[] = [
    ...funds.submissions
      .filter((s) => s.status === 'RETURNED')
      .map((s): LinkRow => ({
        id: s.id,
        href: '/corporate/funds',
        title: `Deposit of ${formatINRCompact(s.amount)} was returned`,
        note: s.reviewComment ?? formatDate(s.transactionDate),
        chip: {tone: 'warning', label: 'Correct'},
      })),
    ...mon.projects
      .filter((p) => p.status === 'DELAYED')
      .map((p): LinkRow => ({id: p.id, href: `/corporate/projects/${p.id}`, title: p.title, chip: {tone: 'danger', label: 'Delayed'}})),
    ...interests
      .filter((r) => OPEN_INTEREST.includes(r.interest.status))
      .map((r): LinkRow => ({
        id: r.interest.id,
        href: `/corporate/projects/${r.projectId}`,
        title: r.projectTitle,
        note: r.interest.nextAction ? `${r.interest.nextAction}${r.interest.nextActionDue ? ` · by ${formatDate(r.interest.nextActionDue)}` : ''}` : undefined,
        chip: {tone: 'cyan', label: INTEREST_LABEL[r.interest.status]},
      })),
  ];
  const suggestions = disc.rows
    .filter((r) => !r.ownInterestStatus)
    .slice(0, LIST_LENGTH)
    .map((r): LinkRow => ({
      id: r.id,
      href: `/corporate/projects/${r.id}`,
      title: r.title,
      note: `${SECTOR_META[r.sector].label} · ${r.blockName} · ${formatINRCompact(r.estimatedBudget)}`,
      chip: {tone: r.match.score >= 70 ? 'success' : 'cyan', label: `${r.match.score}% match`},
    }));

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        dataTour="dash-header"
        title={nameOf(disc.org)}
        description="Your CSR funds and projects in Ramgarh."
        actions={
          <div className="flex max-w-full flex-wrap gap-2">
            <ButtonLink href="/corporate/funds#add-deposit" size="small" variant="primary" leadingIcon={RiAddCircleLine}>
              Add deposit
            </ButtonLink>
            <ButtonLink href="/corporate/projects" size="small" variant="secondary" leadingIcon={RiSearchLine}>
              Find projects
            </ButtonLink>
          </div>
        }
      />
      <VerificationBanner org={disc.org} profileHref="/corporate/profile" documentsHref="/corporate/documents" />

      <JumpTiles
        links={[
          {href: '/corporate/funds', label: 'Funds', icon: RiBankLine},
          {href: '/corporate/monitoring', label: 'Projects', icon: RiFolderChartLine},
          {href: '/corporate/projects', label: 'Find projects', icon: RiSearchLine},
          {href: '/corporate/interests', label: 'Our interests', icon: RiHandHeartLine},
          {href: '/corporate/partnerships', label: 'Partnerships', icon: RiShakeHandsLine},
          {href: '/corporate/documents', label: 'Documents', icon: RiFileList3Line},
        ]}
      />

      <KpiLinks
        dataTour="dash-kpis"
        tiles={[
          {label: 'Total CSR Fund Till Date', value: formatINRCompact(kpis.approvedTotal), href: '/corporate/funds', note: 'All your deposits'},
          ...(kpis.pendingCount > 0 ? [{label: 'Waiting for approval', value: formatINRCompact(kpis.pendingTotal), href: '/corporate/funds', note: plural(kpis.pendingCount, 'deposit')}] : []),
          ...moneyTiles(mon.projects, '/corporate/monitoring'),
        ]}
      />

      <OwnProjects projects={mon.projects} base="/corporate/projects" action={{href: '/corporate/monitoring', label: 'See all'}} />

      <CardPair>
        <LinkList title="Action queue" dataTour="dash-queue" rows={queue.slice(0, LIST_LENGTH)} showCount />
        <LinkList title="Projects you can support" dataTour="dash-main" rows={suggestions} action={<CardLink href="/corporate/projects">See all</CardLink>} />
      </CardPair>
    </div>
  );
}

export async function AgencyDashboard({actor}: {actor: Actor}) {
  const ov = await agencyOverview(actor);
  const today = todayIST();
  const returnedCount = ov.returned.length + ov.returnedFinancials.length;
  const dueSoon = ov.milestonesDue.length - ov.overdue.length;

  const returned: LinkRow[] = [
    ...ov.returned.map((u): LinkRow => ({
      id: u.id,
      href: `/agency/progress?replace=${u.id}`,
      title: `Progress: ${u.projectTitle}`,
      note: u.reviewComment ?? undefined,
      chip: {tone: 'warning', label: u.status === 'FLAGGED' ? 'Flagged' : 'Correct'},
    })),
    ...ov.returnedFinancials.map((f): LinkRow => ({
      id: f.id,
      href: '/agency/financials',
      title: `Financial: ${f.projectTitle}`,
      note: f.reviewComment ?? undefined,
      chip: {tone: 'warning', label: 'Correct'},
    })),
  ];
  const milestones = ov.milestonesDue.slice(0, LIST_LENGTH).map((m): LinkRow => ({
    id: m.id,
    href: `/agency/projects/${m.projectId}`,
    title: m.title,
    note: `${m.projectTitle} · due ${formatDate(m.dueDate)} · ${m.progressPercent}%`,
    chip: m.dueDate < today ? {tone: 'danger', label: 'Overdue'} : MILESTONE_LABEL[m.status],
  }));

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        dataTour="dash-header"
        title={nameOf(ov.org)}
        description="Your projects and reports."
        actions={
          <div className="flex max-w-full flex-wrap gap-2">
            <ButtonLink href="/agency/progress" size="small" variant="primary" leadingIcon={RiLineChartLine}>
              Add progress
            </ButtonLink>
            <ButtonLink href="/agency/impact" size="small" variant="secondary" leadingIcon={RiAwardLine}>
              Add impact
            </ButtonLink>
            <ButtonLink href="/agency/financials" size="small" variant="secondary" leadingIcon={RiFileChartLine}>
              Add expenditure
            </ButtonLink>
          </div>
        }
      />
      <VerificationBanner org={ov.org} profileHref="/agency/profile" documentsHref="/agency/documents" />

      <JumpTiles
        links={[
          {href: '/agency/projects', label: 'Projects', icon: RiFolderChartLine},
          {href: '/agency/progress', label: 'Progress reports', icon: RiLineChartLine},
          {href: '/agency/impact', label: 'Impact reports', icon: RiAwardLine},
          {href: '/agency/financials', label: 'Financial reports', icon: RiFileChartLine},
          {href: '/agency/discover', label: 'Find projects', icon: RiSearchLine},
          {href: '/agency/documents', label: 'Documents', icon: RiFileList3Line},
        ]}
      />

      <KpiLinks
        dataTour="dash-kpis"
        tiles={[
          ...moneyTiles(ov.projects, '/agency/projects'),
          ...(dueSoon > 0 ? [{label: 'Due in 21 days', value: dueSoon, href: '/agency/projects', note: 'Milestones'}] : []),
          ...(ov.overdue.length > 0 ? [{label: 'Overdue', value: ov.overdue.length, href: '/agency/projects', note: 'Milestones'}] : []),
          ...(returnedCount > 0 ? [{label: 'To correct', value: returnedCount, href: ov.returned.length ? '/agency/progress' : '/agency/financials', note: 'Reports'}] : []),
        ]}
      />

      <CardPair>
        <LinkList title="Reports to correct" dataTour="dash-queue" rows={returned} showCount />
        <LinkList title="Milestones due" dataTour="dash-main" rows={milestones} action={<CardLink href="/agency/projects">See all</CardLink>} />
      </CardPair>

      <OwnProjects projects={ov.projects} base="/agency/projects" action={{href: '/agency/projects', label: 'See all'}} />
    </div>
  );
}
