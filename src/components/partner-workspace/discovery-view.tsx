import 'server-only';
import Link from 'next/link';
import {ButtonLink} from '@/components/base/buttons/button';
import {FilterBar} from '@/components/partners/filter-bar';
import {Paginator} from '@/components/partners/paginator';
import {AlertBanner, DemoTag, EmptyStateCard, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ProgressBar} from '@/components/ui/progress';
import {INTEREST_LABEL, READINESS_LABEL, SECTOR_META, formatINRCompact, formatNumber} from '@/lib/format';
import type {Actor} from '@/server/authz';
import {discoverProjects, parseDiscoveryFilters, type DiscoveryRow} from '@/server/services/partner';
import {STATUS_META} from '@/server/workflow';
import {BookmarkButton} from './bookmark-button';
import {DiscoveryControls} from './discovery-controls';

function ProjectCard({row, basePath, canBookmark}: {row: DiscoveryRow; basePath: string; canBookmark: boolean}) {
  const cpb = row.targetBeneficiaries ? Number(row.estimatedBudget) / row.targetBeneficiaries : null;
  return (
    <SurfaceCard>
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <ToneChip tone={SECTOR_META[row.sector].color} label={SECTOR_META[row.sector].label} />
            <ProjectStatusBadge status={row.status} />
          </div>
          {canBookmark ? <BookmarkButton projectId={row.id} isSaved={row.isBookmarked} /> : null}
        </div>

        <div className="flex flex-col gap-1">
          <Link href={`${basePath}/${row.id}`} className="text-headline-medium text-text-primary hover:text-text-brand hover:underline">
            {row.title}
          </Link>
          <span className="text-caption-1-regular text-text-secondary">
            {row.referenceNumber} · {row.village ? `${row.village}, ` : ''}
            {row.blockName} block · {row.departmentName}
          </span>
        </div>

        <p className="line-clamp-3 text-body-2-regular text-text-secondary">{row.needStatement}</p>

        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col">
            <span className="text-caption-1-regular text-text-tertiary">Estimated cost</span>
            <span className="text-body-medium text-text-primary tabular-nums">{formatINRCompact(row.estimatedBudget)}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-caption-1-regular text-text-tertiary">Beneficiaries</span>
            <span className="text-body-medium text-text-primary tabular-nums">{formatNumber(row.targetBeneficiaries)}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-caption-1-regular text-text-tertiary">Cost / beneficiary</span>
            <span className="text-body-medium text-text-primary tabular-nums">{cpb ? formatINRCompact(cpb) : '—'}</span>
          </div>
        </div>

        <ProgressBar
          label={`Match score: ${row.match.score} of 100`}
          value={row.match.score}
          showValue
          tone={row.match.score >= 70 ? 'success' : row.match.score >= 50 ? 'accent' : 'neutral'}
        />

        {row.match.reasons.length ? (
          <p className="text-caption-1-regular text-text-secondary">{row.match.reasons.join(' · ')}</p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <ToneChip tone="neutral" label={READINESS_LABEL[row.readinessStatus] ?? row.readinessStatus} />
            {row.ownInterestStatus ? (
              <ToneChip tone="cyan" label={`Your interest: ${INTEREST_LABEL[row.ownInterestStatus] ?? row.ownInterestStatus}`} />
            ) : null}
            <DemoTag isDemo={row.isDemo} compact />
          </div>
          <ButtonLink size="small" variant="secondary" href={`${basePath}/${row.id}`}>
            View details
          </ButtonLink>
        </div>
      </div>
    </SurfaceCard>
  );
}

/** Shared project discovery for corporate users and implementing agencies. */
export async function DiscoveryView({
  actor,
  searchParams,
  basePath,
  title,
  description,
  forceSaved,
}: {
  actor: Actor;
  searchParams: Record<string, string | string[] | undefined>;
  basePath: string;
  title: string;
  description: string;
  forceSaved?: boolean;
}) {
  const f = parseDiscoveryFilters(searchParams);
  if (forceSaved) f.savedOnly = true;
  const res = await discoverProjects(actor, f);
  const canBookmark = actor.role === 'CORPORATE_USER' || actor.role === 'IMPLEMENTING_AGENCY_USER';
  const prefsSet = res.org.sectorsOfInterest.length > 0 || res.org.blockPreferences.length > 0;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader title={title} description={description} />

      {!prefsSet ? (
        <AlertBanner
          tone="info"
          title="Set your sectors and blocks to get better matches"
          description="Match scores use your sectors of interest, preferred blocks, project readiness and your typical contribution size."
          action={
            <ButtonLink size="small" variant="secondary" href={basePath.startsWith('/agency') ? '/agency/profile' : '/corporate/profile'}>
              Update preferences
            </ButtonLink>
          }
        />
      ) : null}

      <SurfaceCard tone="muted">
        <div className="flex flex-col gap-4">
          <FilterBar
            searchLabel="Search projects"
            resultCount={res.total}
            facets={[
              {
                key: 'sector',
                label: 'Sector',
                options: res.facets.sector.map((x) => ({
                  value: x.value,
                  label: SECTOR_META[x.value as keyof typeof SECTOR_META]?.label ?? x.value,
                  count: x.count,
                })),
              },
              {
                key: 'block',
                label: 'Block',
                options: res.facets.block.map((x) => ({value: x.value, label: x.value, count: x.count})),
              },
              {
                key: 'readiness',
                label: 'Readiness',
                options: res.facets.readiness.map((x) => ({
                  value: x.value,
                  label: READINESS_LABEL[x.value] ?? x.value,
                  count: x.count,
                })),
              },
              {
                key: 'status',
                label: 'Stage',
                options: res.facets.status.map((x) => ({
                  value: x.value,
                  label: STATUS_META[x.value as keyof typeof STATUS_META]?.label ?? x.value,
                  count: x.count,
                })),
              },
            ]}
          />
          <DiscoveryControls showSaved={!forceSaved} />
        </div>
      </SurfaceCard>

      <div className="flex flex-wrap items-center gap-6 text-body-2-regular text-text-secondary">
        <span>
          Showing <strong className="font-semibold text-text-primary">{res.total}</strong> of {res.totalAll} listed projects
        </span>
        <span>
          Combined estimated cost <strong className="font-semibold text-text-primary">{formatINRCompact(res.totals.estimatedBudget)}</strong>
        </span>
        <span>
          Target beneficiaries <strong className="font-semibold text-text-primary">{formatNumber(res.totals.beneficiaries)}</strong>
        </span>
      </div>

      {res.rows.length === 0 ? (
        <EmptyStateCard
          title={forceSaved ? 'No saved projects yet' : 'No projects match these filters'}
          description={
            forceSaved
              ? 'Use “Save” on any project to build a shortlist for your CSR committee.'
              : 'Try removing a filter or widening the cost range.'
          }
          action={
            <ButtonLink href={basePath} variant="primary">
              {forceSaved ? 'Discover projects' : 'Clear all filters'}
            </ButtonLink>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {res.rows.map((r) => (
            <ProjectCard key={r.id} row={r} basePath={basePath} canBookmark={canBookmark} />
          ))}
        </div>
      )}

      <Paginator page={res.page} totalItems={res.total} pageSize={f.pageSize} />

      <p className="text-caption-1-regular text-text-secondary">
        Listings are approved for discovery by the competent authority. A listing is not a confirmed partnership.
      </p>
    </div>
  );
}
