import 'server-only';
import {notFound} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Section} from '@astryxdesign/core/Section';
import {ProgressBar} from '@/components/ui/progress';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {List, ListItem} from '@astryxdesign/core/List';
import {Button} from '@astryxdesign/core/Button';
import type {Actor} from '@/server/authz';
import {getPartnerProject, listOrgMembers} from '@/server/services/partner';
import {PageHeader, ProjectStatusBadge, DemoTag} from '@/components/ui/common';
import {LifecycleStepper} from '@/components/workflow/history';
import {DocumentList} from '@/components/documents/document-list';
import {ExpressInterest} from './express-interest';
import {BookmarkButton} from './bookmark-button';
import {SECTOR_META, READINESS_LABEL, INTEREST_LABEL, MILESTONE_LABEL, formatDate, formatINR, formatNumber} from '@/lib/format';

const OPEN = ['PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS'];

/** Partner-facing project detail (corporate and agency). Restricted fields and sensitive coordinates are never shown. */
export async function PartnerProjectView({actor, projectId, basePath, listLabel}: {actor: Actor; projectId: string; basePath: string; listLabel: string}) {
  const data = await getPartnerProject(actor, projectId);
  if (!data) notFound();
  const {project: p, org} = data;
  const members = await listOrgMembers(actor);
  const contacts = members.filter((m) => m.isActive && (m.isAuthorizedContact || m.userId === actor.id));
  const openInterest = data.ownInterests.find((i) => ['NEW', 'ACKNOWLEDGED', 'MEETING_SCHEDULED', 'DUE_DILIGENCE'].includes(i.status));
  const blockedReason =
    org.verificationStatus !== 'VERIFIED'
      ? 'Your organization must be verified by the District CSR Cell before expressing interest.'
      : !OPEN.includes(p.status)
        ? 'This project is not currently seeking partners.'
        : openInterest
          ? 'You already have an open expression of interest for this project.'
          : null;
  const isAgency = actor.role === 'IMPLEMENTING_AGENCY_USER';
  const avgProgress = data.milestones.length ? Math.round(data.milestones.reduce((s, m) => s + m.progressPercent, 0) / data.milestones.length) : null;

  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader
          breadcrumbs={[{label: listLabel, href: basePath}, {label: p.referenceNumber}]}
          title={p.title}
          eyebrow={
            <HStack gap={1} wrap="wrap">
              <Badge variant={SECTOR_META[p.sector].color} label={SECTOR_META[p.sector].label} />
              <ProjectStatusBadge status={p.status} />
              <Badge label={READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus} />
              {data.isPartner ? <Badge variant="teal" label="Your organization is a partner" /> : null}
              <DemoTag isDemo={p.isDemo} />
            </HStack>
          }
          description={`${p.referenceNumber} · ${p.village ? `${p.village}, ` : ''}${p.panchayat ? `${p.panchayat} panchayat, ` : ''}${data.blockName} block · ${data.departmentName}`}
          actions={
            <>
              <BookmarkButton projectId={p.id} isSaved={data.isBookmarked} size="md" />
              <ExpressInterest
                projectId={p.id}
                projectTitle={p.title}
                contacts={contacts.map((c) => ({id: c.userId, name: c.name, designation: c.designation}))}
                defaultContactId={actor.id}
                blockedReason={blockedReason}
                isPartnerAgency={isAgency}
              />
            </>
          }
        />
        <LifecycleStepper status={p.status} />
        {data.ownInterests.length > 0 ? (
          <Banner
            status="info"
            title={`Your organization’s interest: ${INTEREST_LABEL[data.ownInterests[0].status] ?? data.ownInterests[0].status}`}
            description={data.ownInterests[0].nextAction ? `Next step: ${data.ownInterests[0].nextAction}${data.ownInterests[0].nextActionDue ? ` (by ${formatDate(data.ownInterests[0].nextActionDue)})` : ''}` : 'Track follow-ups under “Our interests”.'}
            endContent={<Button size="sm" label="Open" href={isAgency ? '/agency/discover' : '/corporate/interests'} />}
          />
        ) : null}
        <Grid columns={{minWidth: 340, repeat: 'fit'}} gap={4} align="start">
          <VStack gap={4}>
            <Card>
              <VStack gap={3}>
                <Heading level={2}>The need</Heading>
                <Text as="p">{p.needStatement}</Text>
                {p.objectives ? (
                  <>
                    <Heading level={3}>Objectives</Heading>
                    <Text as="p">{p.objectives}</Text>
                  </>
                ) : null}
                {p.proposedIntervention ? (
                  <>
                    <Heading level={3}>Proposed intervention</Heading>
                    <Text as="p">{p.proposedIntervention}</Text>
                  </>
                ) : null}
                {p.description ? <Text as="p" type="supporting">{p.description}</Text> : null}
              </VStack>
            </Card>
            <Card>
              <VStack gap={3}>
                <Heading level={2}>Outputs, outcomes and sustainability</Heading>
                <MetadataList>
                  <MetadataListItem label="Expected outputs">{p.expectedOutputs ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Expected outcomes">{p.expectedOutcomes ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Operation & maintenance">{p.operationMaintenancePlan ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Environmental considerations">{p.environmentalConsiderations ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Scheme convergence">{p.schemeConvergence ?? '—'}</MetadataListItem>
                </MetadataList>
              </VStack>
            </Card>
            {data.milestones.length > 0 ? (
              <Card>
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="center">
                    <Heading level={2}>Milestones</Heading>
                    {avgProgress !== null ? <Text type="supporting">Average completion {avgProgress}%</Text> : null}
                  </HStack>
                  <List hasDividers>
                    {data.milestones.map((m) => (
                      <ListItem
                        key={m.id}
                        label={m.title}
                        description={`Due ${formatDate(m.dueDate)}${m.deliverable ? ` · ${m.deliverable}` : ''}`}
                        endContent={
                          <HStack gap={2} vAlign="center">
                            <Text hasTabularNumbers>{m.progressPercent}%</Text>
                            <Badge variant={MILESTONE_LABEL[m.status].tone === 'error' ? 'error' : MILESTONE_LABEL[m.status].tone} label={MILESTONE_LABEL[m.status].label} />
                          </HStack>
                        }
                      />
                    ))}
                  </List>
                </VStack>
              </Card>
            ) : null}
            <Card>
              <VStack gap={3}>
                <Heading level={2}>Documents</Heading>
                <Text type="supporting">Public documents and, for partners, internal project documents. Downloads are logged.</Text>
                <DocumentList
                  documents={data.documents.map((d) => ({id: d.id, title: d.title, documentType: d.documentType, classification: d.classification, fileName: d.fileName, sizeBytes: d.sizeBytes, version: d.version, createdAt: d.createdAt, isDemo: d.isDemo}))}
                  emptyText="No documents are available to your organization yet. Ask the District CSR Cell for the DPR during follow-up."
                />
              </VStack>
            </Card>
          </VStack>
          <VStack gap={4}>
            <Card>
              <VStack gap={3}>
                <Heading level={2}>At a glance</Heading>
                <MetadataList>
                  <MetadataListItem label="Estimated cost">{formatINR(p.estimatedBudget)}</MetadataListItem>
                  <MetadataListItem label="Approved cost">{p.approvedBudget ? formatINR(p.approvedBudget) : 'Not yet recorded'}</MetadataListItem>
                  <MetadataListItem label="Target beneficiaries">{formatNumber(p.targetBeneficiaries)}</MetadataListItem>
                  <MetadataListItem label="Who counts">{p.beneficiaryDefinition ?? '—'}</MetadataListItem>
                  <MetadataListItem label="How estimated">{p.beneficiaryMethodology ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Duration">{p.durationMonths ? `${p.durationMonths} months` : '—'}</MetadataListItem>
                  <MetadataListItem label="Approval reference">{p.approvalReference ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Listed on">{formatDate(p.publishedAt)}</MetadataListItem>
                  <MetadataListItem label="Location">{p.isLocationSensitive ? 'Exact location withheld (sensitive site)' : (p.locationDescription ?? '—')}</MetadataListItem>
                </MetadataList>
              </VStack>
            </Card>
            <Card variant="muted">
              <VStack gap={2}>
                <Heading level={2}>Why this matches you</Heading>
                <ProgressBar label={`Match score ${data.match.score} of 100`} value={data.match.score} hasValueLabel variant={data.match.score >= 70 ? 'success' : 'accent'} />
                {data.match.reasons.length ? (
                  <List density="compact">
                    {data.match.reasons.map((r) => (
                      <ListItem key={r} label={r} />
                    ))}
                  </List>
                ) : (
                  <Text type="supporting">Update your sectors and preferred blocks in your profile for a personalised score.</Text>
                )}
                <Text type="supporting" size="sm">
                  Score = sector fit (40) + block preference (25) + readiness (20) + fit with your typical contribution (15).
                </Text>
              </VStack>
            </Card>
            {data.indicators.length > 0 ? (
              <Card>
                <VStack gap={2}>
                  <Heading level={2}>Impact indicators</Heading>
                  <List hasDividers>
                    {data.indicators.map((i) => (
                      <ListItem key={i.id} label={i.name} description={`Baseline ${formatNumber(i.baseline)} → target ${formatNumber(i.target)} ${i.unit}`} />
                    ))}
                  </List>
                </VStack>
              </Card>
            ) : null}
            <Banner
              status="info"
              title="Your responsibilities"
              description="CSR eligibility, board approval and statutory compliance remain with your organization. The district facilitates coordination and does not receive or disburse CSR funds."
            />
          </VStack>
        </Grid>
      </VStack>
    </Section>
  );
}
