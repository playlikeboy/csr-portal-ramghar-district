import {Chip, type ChipColor} from '@/components/base/badges/chip';
import {StatusDot} from '@/components/base/badges/status-dot';
import {EmptyStateCard, ProjectStatusBadge} from '@/components/ui/common';
import {ClientPagedNodes} from '@/components/ui/list-pagination';
import type {ProjectStatus} from '@/server/db/schema';
import {LIFECYCLE_STAGES, STATUS_META} from '@/server/workflow';
import {formatDateTime} from '@/lib/format';
import {cx} from '@/utils/cx';

export function LifecycleStepper({status}: {status: ProjectStatus}) {
  const stage = STATUS_META[status].stage;
  const idx = Math.max(0, LIFECYCLE_STAGES.indexOf(stage as (typeof LIFECYCLE_STAGES)[number]));
  const halted = status === 'REJECTED' || status === 'ARCHIVED';

  return (
    <ol aria-label="Project lifecycle" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      {LIFECYCLE_STAGES.map((s, i) => {
        const done = i < idx || status === 'COMPLETED' || status === 'CLOSED';
        const current = !done && i === idx;
        const err = current && (status === 'DELAYED' || halted);
        return (
          <li
            key={s}
            className={cx(
              'flex flex-col gap-1 rounded-2xl border p-3',
              err
                ? 'border-border-error-default bg-background-tertiary-error'
                : current
                  ? 'border-accent-500 bg-accent-50/50 dark:bg-accent-950/30'
                  : done
                    ? 'border-border-button-default bg-background-primary-default'
                    : 'border-separator-border bg-background-secondary-default',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-caption-1-semibold text-text-tertiary">0{i + 1}</span>
              <StatusDot color={done ? 'green' : err ? 'yellow' : 'indigo'} halo={current} />
            </div>
            <span className="text-body-2-medium font-semibold text-text-primary">{s}</span>
          </li>
        );
      })}
    </ol>
  );
}

export interface HistoryRow {
  id: string;
  fromStatus: ProjectStatus | null;
  toStatus: ProjectStatus;
  actorName: string | null;
  actorRole: string | null;
  reason: string | null;
  reference: string | null;
  createdAt: Date;
}

export function StatusTimeline({rows}: {rows: HistoryRow[]}) {
  if (rows.length === 0) return <EmptyStateCard title="No status changes yet" />;
  return (
    <ClientPagedNodes as="ul" pageSize={10} className="divide-y divide-separator-border">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-col gap-1.5 py-3 first:pt-1 last:pb-1">
          <div className="flex flex-wrap items-center gap-2">
            {r.fromStatus ? (
              <>
                <span className="text-body-2-regular text-text-secondary">{STATUS_META[r.fromStatus].label}</span>
                <span className="text-text-tertiary">→</span>
              </>
            ) : null}
            <ProjectStatusBadge status={r.toStatus} />
          </div>
          <div className="text-caption-1-regular text-text-tertiary">
            {formatDateTime(r.createdAt)} · {r.actorName ?? 'System'}
            {r.actorRole ? ` (${r.actorRole.replaceAll('_', ' ').toLowerCase()})` : ''}
          </div>
          {r.reason ? <p className="text-body-2-regular text-text-primary">{r.reason}</p> : null}
          {r.reference ? <p className="font-mono text-caption-1-semibold text-text-secondary">Reference: {r.reference}</p> : null}
        </li>
      ))}
    </ClientPagedNodes>
  );
}

export interface ReviewRow {
  id: string;
  reviewLevel: string;
  decision: string;
  comments: string | null;
  isInternal: boolean;
  decisionReference: string | null;
  decidedAt: Date;
  reviewerName: string | null;
}

const DECISION_CHIP: Record<string, {label: string; color: ChipColor}> = {
  RECOMMEND: {label: 'Recommended', color: 'lime'},
  RETURN: {label: 'Returned', color: 'orange'},
  APPROVE: {label: 'Approved for listing', color: 'lime'},
  REJECT: {label: 'Rejected', color: 'rose'},
  COMMENT: {label: 'Comment', color: 'neutral'},
  PENDING: {label: 'Pending', color: 'blue'},
};
const LEVEL_LABEL: Record<string, string> = {DEPARTMENT: 'Department', NODAL: 'District nodal', COMPETENT_AUTHORITY: 'Competent authority'};

export function ReviewThread({rows}: {rows: ReviewRow[]}) {
  if (rows.length === 0) return <EmptyStateCard title="No reviews or comments yet" />;
  return (
    <ClientPagedNodes as="ul" pageSize={10} className="divide-y divide-separator-border">
      {rows.map((r) => {
        const d = DECISION_CHIP[r.decision] ?? DECISION_CHIP.COMMENT;
        return (
          <li key={r.id} className="flex flex-col gap-1 py-3 first:pt-1 last:pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-body-medium font-semibold text-text-primary">{r.reviewerName ?? 'Reviewer'}</span>
              <Chip variant="caption" color="neutral">
                {LEVEL_LABEL[r.reviewLevel] ?? r.reviewLevel}
              </Chip>
              <Chip variant="caption" color={d.color}>
                {d.label}
              </Chip>
              {r.isInternal ? (
                <Chip variant="caption" color="purple">
                  Internal
                </Chip>
              ) : null}
            </div>
            <div className="text-caption-1-regular text-text-tertiary">{formatDateTime(r.decidedAt)}</div>
            {r.comments ? <p className="text-body-2-regular text-text-primary">{r.comments}</p> : null}
            {r.decisionReference ? (
              <p className="font-mono text-caption-1-semibold text-text-secondary">Reference: {r.decisionReference}</p>
            ) : null}
          </li>
        );
      })}
    </ClientPagedNodes>
  );
}
