/**
 * Read-only workflow views: lifecycle stepper, status timeline, review thread. Server-component safe.
 */
import {Stepper, Step} from '@astryxdesign/core/Stepper';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import type {ProjectStatus} from '@/server/db/schema';
import {LIFECYCLE_STAGES, STATUS_META} from '@/server/workflow';
import {formatDateTime} from '@/lib/format';
import {ProjectStatusBadge} from '@/components/ui/common';

export function LifecycleStepper({status}: {status: ProjectStatus}) {
  const stage = STATUS_META[status].stage;
  const idx = Math.max(0, LIFECYCLE_STAGES.indexOf(stage as (typeof LIFECYCLE_STAGES)[number]));
  const halted = status === 'REJECTED' || status === 'ARCHIVED';
  return (
    <Stepper activeStep={halted ? 2 : idx} label="Project lifecycle" density="compact" horizontalOptions={{minimumStepWidth: 96, collapsedVariant: 'withLabel'}}>
      {LIFECYCLE_STAGES.map((s, i) => (
        <Step
          key={s}
          step={i}
          label={s}
          status={i < idx || (status === 'COMPLETED' || status === 'CLOSED') ? 'success' : i === idx ? (status === 'DELAYED' || halted ? 'error' : 'accent') : undefined}
        />
      ))}
    </Stepper>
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
  if (rows.length === 0) return <EmptyState isCompact title="No status changes yet" />;
  return (
    <List hasDividers density="compact">
      {rows.map((r) => (
        <ListItem
          key={r.id}
          align="start"
          label={
            <HStack gap={2} vAlign="center" wrap="wrap">
              {r.fromStatus ? (
                <>
                  <Text type="supporting">{STATUS_META[r.fromStatus].label}</Text>
                  <Text type="supporting">→</Text>
                </>
              ) : null}
              <ProjectStatusBadge status={r.toStatus} />
            </HStack>
          }
          description={
            <VStack gap={0.5}>
              <Text type="supporting" size="sm">
                {formatDateTime(r.createdAt)} · {r.actorName ?? 'System'}
                {r.actorRole ? ` (${r.actorRole.replaceAll('_', ' ').toLowerCase()})` : ''}
              </Text>
              {r.reason ? <Text size="sm">{r.reason}</Text> : null}
              {r.reference ? <Text size="sm" weight="semibold">Reference: {r.reference}</Text> : null}
            </VStack>
          }
        />
      ))}
    </List>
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

const DECISION_BADGE: Record<string, {label: string; variant: 'neutral' | 'success' | 'warning' | 'error' | 'info'}> = {
  RECOMMEND: {label: 'Recommended', variant: 'success'},
  RETURN: {label: 'Returned', variant: 'warning'},
  APPROVE: {label: 'Approved for listing', variant: 'success'},
  REJECT: {label: 'Rejected', variant: 'error'},
  COMMENT: {label: 'Comment', variant: 'neutral'},
  PENDING: {label: 'Pending', variant: 'info'},
};
const LEVEL_LABEL: Record<string, string> = {DEPARTMENT: 'Department', NODAL: 'District nodal', COMPETENT_AUTHORITY: 'Competent authority'};

export function ReviewThread({rows}: {rows: ReviewRow[]}) {
  if (rows.length === 0) return <EmptyState isCompact title="No reviews or comments yet" />;
  return (
    <List hasDividers density="compact">
      {rows.map((r) => {
        const d = DECISION_BADGE[r.decision] ?? DECISION_BADGE.COMMENT;
        return (
          <ListItem
            key={r.id}
            align="start"
            label={
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Text weight="semibold">{r.reviewerName ?? 'Reviewer'}</Text>
                <Badge variant="neutral" label={LEVEL_LABEL[r.reviewLevel] ?? r.reviewLevel} />
                <Badge variant={d.variant} label={d.label} />
                {r.isInternal ? <Badge variant="purple" label="Internal" /> : null}
              </HStack>
            }
            description={
              <VStack gap={0.5}>
                <Text type="supporting" size="sm">
                  {formatDateTime(r.decidedAt)}
                </Text>
                {r.comments ? <Text size="sm">{r.comments}</Text> : null}
                {r.decisionReference ? <Text size="sm" weight="semibold">Reference: {r.decisionReference}</Text> : null}
              </VStack>
            }
          />
        );
      })}
    </List>
  );
}
