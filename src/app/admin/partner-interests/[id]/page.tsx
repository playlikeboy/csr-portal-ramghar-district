import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getInterestDetail, listFollowUpOfficers, nextInterestStatuses} from '@/server/services/partnerships';
import {INTEREST_LABEL, SECTOR_META, VERIFICATION_LABEL, formatDate, formatINR} from '@/lib/format';
import type {Sector} from '@/server/db/schema';
import {DemoTag, PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {AssignFollowUp, InterestStatusControl, LogActivity} from '@/components/partners/interest-actions';

export const metadata: Metadata = {title: 'Partner interest'};

const ACTIVITY_LABEL: Record<string, string> = {MEETING: 'Meeting', CALL: 'Call', NOTE: 'Note', SITE_VISIT: 'Site visit', STATUS: 'Status change'};

export default async function InterestDetailPage({params}: {params: Promise<{id: string}>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'interest.view_all'});
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const i = await getInterestDetail(id);
  if (!i) notFound();
  const canManage = can(actor.role, 'interest.manage');
  const officers = canManage ? await listFollowUpOfficers() : [];
  const v = VERIFICATION_LABEL[i.organizationVerification];
  const isOpen = i.status !== 'CONVERTED' && i.status !== 'CLOSED';

  return (
    <VStack gap={5} padding={6}>
      <PageHeader
        title={`${i.organizationName} → ${i.projectRef}`}
        description={i.projectTitle}
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Partner interests', href: '/admin/partner-interests'}, {label: i.organizationName}]}
        eyebrow={
          <HStack gap={1}>
            <Badge variant={i.status === 'CONVERTED' ? 'success' : i.status === 'CLOSED' ? 'neutral' : 'info'} label={INTEREST_LABEL[i.status]} />
            {i.isDemo ? <DemoTag /> : null}
          </HStack>
        }
        actions={
          canManage && isOpen && can(actor.role, 'partnership.manage') ? (
            <Button label="Record partnership" variant="primary" href={`/admin/partnerships/new?interest=${i.id}&project=${i.projectId}&org=${i.organizationId}`} />
          ) : undefined
        }
      />
      <Grid columns={{minWidth: 360, repeat: 'fit'}} gap={4} align="start">
        <VStack gap={4}>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Interest</Heading>
              <MetadataList columns={2}>
                <MetadataListItem label="Company">
                  <VStack gap={0.5}>
                    <Link href={`/admin/corporates/${i.organizationId}`}>{i.organizationName}</Link>
                    <Badge variant={v.tone} label={v.label} />
                  </VStack>
                </MetadataListItem>
                <MetadataListItem label="Project">
                  <VStack gap={0.5}>
                    <Link href={`/admin/projects/${i.projectId}`}>{i.projectRef}</Link>
                    <ProjectStatusBadge status={i.projectStatus} />
                  </VStack>
                </MetadataListItem>
                <MetadataListItem label="Sector / block">
                  {SECTOR_META[i.sector as Sector]?.label ?? i.sector} · {i.blockName}
                </MetadataListItem>
                <MetadataListItem label="Scope">{i.interestScope === 'FULL' ? 'Full project' : i.interestScope === 'PARTIAL' ? 'Part of project' : i.interestScope}</MetadataListItem>
                <MetadataListItem label="Indicative amount">{formatINR(i.indicativeAmount)}</MetadataListItem>
                <MetadataListItem label="Received">{formatDate(i.createdAt)}</MetadataListItem>
                <MetadataListItem label="Company contact">
                  {i.contactName ? `${i.contactName}${i.contactDesignation ? `, ${i.contactDesignation}` : ''}` : '—'}
                </MetadataListItem>
                <MetadataListItem label="Contact email">{i.contactEmail ?? '—'}</MetadataListItem>
              </MetadataList>
              {i.proposedSupport ? (
                <VStack gap={1}>
                  <Text weight="medium">Proposed support</Text>
                  <Text as="p">{i.proposedSupport}</Text>
                </VStack>
              ) : null}
              <Text type="supporting" size="sm">
                An expression of interest is not a commitment. The indicative amount is shown for follow-up planning only.
              </Text>
            </VStack>
          </Card>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Follow-up log</Heading>
              {i.activities.length === 0 ? (
                <EmptyState isCompact title="No activity yet" description="Log the first call or meeting to start the follow-up trail." />
              ) : (
                i.activities.map((a) => (
                  <VStack key={a.id} gap={0.5}>
                    <HStack gap={1} vAlign="center" wrap="wrap">
                      <Badge variant="neutral" label={ACTIVITY_LABEL[a.activityType] ?? a.activityType} />
                      <Text weight="medium" size="sm">
                        {formatDate(a.occurredOn)}
                      </Text>
                      <Text type="supporting" size="sm">
                        by {a.actorName ?? 'System'}
                      </Text>
                    </HStack>
                    <Text as="p">{a.summary}</Text>
                    {a.participants ? (
                      <Text type="supporting" size="sm">
                        Participants: {a.participants}
                      </Text>
                    ) : null}
                    {a.nextAction ? (
                      <Text type="supporting" size="sm">
                        Next: {a.nextAction}
                      </Text>
                    ) : null}
                  </VStack>
                ))
              )}
            </VStack>
          </Card>
          {canManage && isOpen ? <LogActivity interestId={i.id} /> : null}
        </VStack>
        <VStack gap={4}>
          <Card>
            <VStack gap={2}>
              <Heading level={3}>Next action</Heading>
              <Text>{i.nextAction ?? 'Not set'}</Text>
              {i.nextActionDue ? <Text type="supporting">Due {formatDate(i.nextActionDue)}</Text> : null}
              <Text type="supporting" size="sm">
                Owner: {i.assignedName ?? 'Unassigned'}
              </Text>
            </VStack>
          </Card>
          {canManage && isOpen ? <AssignFollowUp interestId={i.id} officers={officers} currentId={i.assignedUserId} /> : null}
          {canManage ? (
            <Card>
              <VStack gap={3}>
                <Heading level={3}>Stage</Heading>
                <InterestStatusControl interestId={i.id} current={i.status} next={nextInterestStatuses(i.status)} />
                {isOpen ? (
                  <Text type="supporting" size="sm">
                    To mark this interest converted, record the partnership agreement. Conversion happens automatically.
                  </Text>
                ) : null}
              </VStack>
            </Card>
          ) : null}
          {i.partnerships.length ? (
            <Card>
              <VStack gap={2}>
                <Heading level={3}>Partnership records</Heading>
                {i.partnerships.map((p) => (
                  <HStack key={p.id} gap={1} vAlign="center">
                    <Link href={`/admin/partnerships/${p.id}`}>{p.agreementReference}</Link>
                    <Badge variant="neutral" label={p.status.toLowerCase()} />
                  </HStack>
                ))}
              </VStack>
            </Card>
          ) : null}
        </VStack>
      </Grid>
    </VStack>
  );
}
