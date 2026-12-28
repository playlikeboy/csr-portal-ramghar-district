import Link from 'next/link';
import {ButtonLink} from '@/components/base/buttons/button';
import {AlertBanner, DemoTag, EmptyStateCard, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {PagedTable} from '@/components/ui/list-pagination';
import {SECTOR_META, formatDate, formatINRCompact} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {deptReviewQueue} from '@/server/services/department';

export const metadata = {title: 'Review queue'};

const daysSince = (d: Date) => Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000));

export default async function DepartmentReviewsPage() {
  const actor = await requirePageActor({workspace: 'department', permission: 'project.review_department'});
  const rows = await deptReviewQueue(actor);
  const mine = rows.filter((r) => r.reviewerUserId === actor.id).length;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title="Review queue"
        description="Proposals from your department waiting for verification. Assigned-to-you items come first, then the longest waiting."
        breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Reviews'}]}
      />

      <AlertBanner
        tone="info"
        title="How department review works"
        description="1. Start review on a submitted proposal. 2. Check site, need, cost and O&M, then record your verification to recommend it to the District CSR Cell — or return it with clear reasons. Only the competent authority can approve a project for listing."
      />

      <div className="flex flex-wrap gap-2">
        <ToneChip tone="info" label={`${rows.length} waiting`} />
        <ToneChip tone={mine ? 'warning' : 'neutral'} label={`${mine} assigned to you`} />
      </div>

      <SurfaceCard padding="none">
        {rows.length === 0 ? (
          <div className="p-4">
            <EmptyStateCard
              title="Nothing to review"
              description="New submissions from your department will appear here, and you will be notified."
            />
          </div>
        ) : (
          <PagedTable headers={['Proposal', 'Sector', 'Block', 'Est. cost', 'Status', 'Waiting', 'Action']} pageSize={15}>
            {rows.map((r) => (
              <SimpleRow key={r.id}>
                <SimpleCell>
                  <div className="flex flex-col gap-0.5">
                    <Link href={`/department/projects/${r.id}?view=review`} className="text-body-medium text-text-brand hover:underline">
                      {r.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-1.5 text-caption-1-regular text-text-secondary">
                      <span>{r.referenceNumber}</span>
                      {r.reviewerUserId === actor.id ? <ToneChip tone="warning" label="Assigned to you" /> : null}
                      <DemoTag isDemo={r.isDemo} compact />
                    </div>
                  </div>
                </SimpleCell>
                <SimpleCell>{SECTOR_META[r.sector].label}</SimpleCell>
                <SimpleCell>{r.blockName}</SimpleCell>
                <SimpleCell className="tabular-nums">{formatINRCompact(r.estimatedBudget)}</SimpleCell>
                <SimpleCell>
                  <ProjectStatusBadge status={r.status} />
                </SimpleCell>
                <SimpleCell>
                  <div className="flex flex-col">
                    <span className="text-body-2-medium tabular-nums">{daysSince(r.updatedAt) === 1 ? '1 day' : `${daysSince(r.updatedAt)} days`}</span>
                    <span className="text-caption-1-regular text-text-secondary">since {formatDate(r.updatedAt)}</span>
                  </div>
                </SimpleCell>
                <SimpleCell>
                  <ButtonLink
                    size="small"
                    variant={r.status === 'SUBMITTED' ? 'primary' : 'secondary'}
                    href={`/department/projects/${r.id}?view=review`}
                  >
                    {r.status === 'SUBMITTED' ? 'Start review' : 'Continue'}
                  </ButtonLink>
                </SimpleCell>
              </SimpleRow>
            ))}
          </PagedTable>
        )}
      </SurfaceCard>
    </div>
  );
}
