import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getPartnershipDetail} from '@/server/services/partnerships';
import {listProjectDocuments} from '@/server/services/documents';
import {formatDate, formatINR} from '@/lib/format';
import {DemoTag, PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {DocumentList} from '@/components/documents/document-list';
import {MilestoneManager} from '@/components/monitoring/milestone-manager';
import {PartnershipStatusControl} from '@/components/partners/partnership-form';

export const metadata: Metadata = {title: 'Partnership'};

const TONE = {DRAFT: 'neutral', ACTIVE: 'success', COMPLETED: 'info', TERMINATED: 'error'} as const;
const SCHEDULE: Record<string, string> = {MONTHLY: 'Monthly', QUARTERLY: 'Quarterly', HALF_YEARLY: 'Half-yearly', ANNUAL: 'Annual'};

export default async function PartnershipDetailPage({params}: {params: Promise<{id: string}>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'partnership.view_all'});
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const p = await getPartnershipDetail(id);
  if (!p) notFound();
  const docs = (await listProjectDocuments(actor, p.projectId)).filter((d) => d.documentType === 'MOU' || d.documentType === 'APPROVAL_ORDER');
  const agencies = p.parties.filter((x) => x.partyRole === 'IMPLEMENTING_AGENCY').map((x) => ({id: x.orgId, name: x.orgName}));

  return (
    <VStack gap={5} padding={6}>
      <PageHeader
        title={p.agreementReference}
        description={`${p.projectRef} · ${p.projectTitle}`}
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Partnerships', href: '/admin/partnerships'}, {label: p.agreementReference}]}
        eyebrow={
          <HStack gap={1}>
            <Badge variant={TONE[p.status]} label={p.status.toLowerCase()} />
            {p.isDemo ? <DemoTag /> : null}
          </HStack>
        }
      />
      <Banner status="info" title="Record of an agreement, not a transaction" description="The portal does not receive, hold or disburse CSR funds. Companies remain responsible for their own statutory CSR compliance." />
      <Grid columns={{minWidth: 360, repeat: 'fit'}} gap={4} align="start">
        <VStack gap={4}>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Agreement</Heading>
              <MetadataList columns={2}>
                <MetadataListItem label="Project">
                  <VStack gap={0.5}>
                    <Link href={`/admin/projects/${p.projectId}`}>{p.projectRef}</Link>
                    <ProjectStatusBadge status={p.projectStatus} />
                  </VStack>
                </MetadataListItem>
                <MetadataListItem label="Block">{p.blockName}</MetadataListItem>
                <MetadataListItem label="Effective">{formatDate(p.effectiveDate)}</MetadataListItem>
                <MetadataListItem label="Ends">{p.endDate ? formatDate(p.endDate) : 'Open-ended'}</MetadataListItem>
                <MetadataListItem label="Reporting">{SCHEDULE[p.reportingSchedule ?? ''] ?? '—'}</MetadataListItem>
                <MetadataListItem label="Documented CSR commitment">{p.documentedCommitment ? formatINR(p.documentedCommitment) : '—'}</MetadataListItem>
                <MetadataListItem label="Recorded by">{p.recordedByName ?? '—'}</MetadataListItem>
                <MetadataListItem label="Originating interest">{p.interestId ? <Link href={`/admin/partner-interests/${p.interestId}`}>View interest</Link> : 'Direct record'}</MetadataListItem>
              </MetadataList>
              {p.responsibilities ? (
                <VStack gap={1}>
                  <Text weight="medium">Responsibilities</Text>
                  <Text as="p" style={{whiteSpace: 'pre-line'}}>
                    {p.responsibilities}
                  </Text>
                </VStack>
              ) : null}
            </VStack>
          </Card>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Milestones</Heading>
              <MilestoneManager
                projectId={p.projectId}
                canManage={can(actor.role, 'milestone.manage')}
                organizations={agencies}
                milestones={p.milestones.map((m) => ({id: m.id, title: m.title, deliverable: m.deliverable, dueDate: m.dueDate, status: m.status, progressPercent: m.progressPercent, ownerOrganizationId: m.ownerOrganizationId}))}
              />
            </VStack>
          </Card>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Agreement documents</Heading>
              <DocumentList documents={docs} emptyText="No MoU or approval order uploaded on the project" />
              <Text type="supporting" size="sm">
                Upload the signed MoU from the <Link href={`/admin/projects/${p.projectId}`}>project page</Link>.
              </Text>
            </VStack>
          </Card>
        </VStack>
        <VStack gap={4}>
          <Card>
            <VStack gap={2}>
              <Heading level={3}>Parties</Heading>
              {p.parties.map((x) => (
                <VStack key={x.orgId + x.partyRole} gap={0}>
                  <Link href={`/admin/organizations/${x.orgId}`}>{x.orgName}</Link>
                  <Text type="supporting" size="sm">
                    {x.partyRole === 'CSR_FUNDER' ? 'CSR funder' : 'Implementing agency'}
                  </Text>
                </VStack>
              ))}
              <Text type="supporting" size="sm">
                District CSR Cell, Ramgarh — coordination and monitoring
              </Text>
            </VStack>
          </Card>
          {can(actor.role, 'partnership.manage') ? (
            <Card>
              <VStack gap={3}>
                <Heading level={3}>Record status</Heading>
                <PartnershipStatusControl partnershipId={p.id} current={p.status} />
              </VStack>
            </Card>
          ) : null}
        </VStack>
      </Grid>
    </VStack>
  );
}
